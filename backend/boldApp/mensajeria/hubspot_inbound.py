"""Read chat metadata and, only when enabled, selected CRM fields. No chat transcripts."""
from datetime import timedelta
import hashlib
import logging
import re
import uuid
from zoneinfo import ZoneInfo

from celery import shared_task
from django.conf import settings
from django.core.cache import caches
from django.db import transaction
from django.utils import timezone
from django.utils.dateparse import parse_datetime
import requests

from .channel_access import ChannelPolicy
from .channel_events import publish_channel
from .channel_models import ChannelMessage, DepartmentChannel
from .channel_notifications import notify_channel_message
from .inbound_details import contact_lines, read_contacts

log = logging.getLogger(__name__)
API = 'https://api.hubapi.com/conversations/v3/conversations'
WEB_CHAT = '1000'
BOT = uuid.uuid5(uuid.NAMESPACE_URL, 'bold:hubspot:inbound')
GT = ZoneInfo('America/Guatemala')


class Unavailable(Exception):
    """Only constant, non-sensitive reason codes may leave the integration."""


def numeric(value):
    return bool(re.fullmatch('[1-9][0-9]{0,19}', str(value)))


def instant(value):
    try:
        date = parse_datetime(value) if isinstance(value, str) else None
    except ValueError:
        return None
    return date if date and timezone.is_aware(date) else None


def get_metadata(token, path, **params):
    try:
        response = requests.get(f'{API}/{path}', headers={'Authorization': f'Bearer {token}'},
                                params=params, timeout=(3, 8), allow_redirects=False)
        if response.status_code != 200:
            raise Unavailable(f'http_{response.status_code}')
        data = response.json()
    except (requests.RequestException, ValueError):
        raise Unavailable('connection') from None
    if not isinstance(data, dict):
        raise Unavailable('invalid_response')
    return data


def account_info(config):
    account = config['account']
    if not numeric(account) or not config.get("token"):
        raise Unavailable('invalid_account')
    info = get_metadata(config['token'], f'channel-accounts/{account}')
    inbox = str(info.get('inboxId'))
    if (str(info.get('id')) != account or str(info.get('channelId')) != WEB_CHAT
            or not numeric(inbox) or info.get('authorized') is False):
        raise Unavailable('wrong_account')
    return inbox


def destination(config, lock=False):
    query = DepartmentChannel.objects
    if lock:
        query = query.select_for_update(of=('self',))
    channel = query.select_related('unit', 'creator__employee__user_account',
                                   'creator__position__unit', 'creator__position__job_role').filter(
        pk=config['channel'], unit_id=config['unit'], category__unit_id=config['unit'],
        category__name__iexact='hubspot agente', name__iexact='ventas', server=None,
        visibility='department', archived_at=None, deleted_at=None).first()
    if not channel or channel.access_rules.exclude(access='blocked').exists():
        raise Unavailable('channel_unavailable')
    policy = ChannelPolicy(channel.creator)
    if (channel.creator.position.unit_id != channel.unit_id
            or not all(policy.allows(code, channel.unit, channel.pk)
                       for code in ('slack.channel.read', 'slack.message.create', 'slack.automation.manage'))):
        raise Unavailable('permission_denied')
    return channel


def identity(unit):
    # System attribution only. The principal has no login and no active assignment.
    from boldApp.core.models import Employee, JobRole, Position, PositionAssignment, UserAccount
    person, _ = Employee.objects.get_or_create(pk=uuid.uuid5(BOT, 'employee'),
                                              defaults={'full_name': 'HubSpot Inbound', 'is_active': False})
    role, _ = JobRole.objects.get_or_create(pk=uuid.uuid5(BOT, 'role'), defaults={'title': 'Avisos de HubSpot'})
    position, _ = Position.objects.get_or_create(pk=uuid.uuid5(BOT, 'position'),
                                                 defaults={'unit': unit, 'job_role': role, 'is_open': False})
    bot, _ = PositionAssignment.objects.get_or_create(pk=BOT, defaults={
        'employee': person, 'position': position, 'is_active': False})
    email = 'avisos-inbound@bold.gt'
    account = getattr(person, 'user_account', None)
    if not account:
        if UserAccount.objects.filter(email__iexact=email).exists():
            raise Unavailable('identity_conflict')
        account = UserAccount.objects.create_user(employee=person, email=email, password=None, is_active=False)
    if (account.is_active or account.is_staff or account.is_superuser or account.has_usable_password()
            or account.email != email or person.is_active or bot.is_active or bot.employee_id != person.pk
            or bot.position_id != position.pk or position.unit_id != unit.pk):
        raise Unavailable('identity_changed')
    return bot


def incoming(threads, config, inbox, start, now):
    for thread in threads:
        if not isinstance(thread, dict):
            continue
        created = instant(thread.get('createdAt'))
        received = instant(thread.get('latestMessageReceivedTimestamp'))
        if (created and received and start <= created <= received <= now
                and numeric(thread.get('id')) and str(thread.get('inboxId')) == inbox
                and str(thread.get('originalChannelId')) == WEB_CHAT
                and str(thread.get('originalChannelAccountId')) == config['account']
                and not thread.get('spam') and not thread.get('archived')):
            yield created, str(thread['id']), str(thread.get('associatedContactId')), received


def receipt_id(portal, thread):
    return uuid.uuid5(BOT, f'{portal}:{thread}')


def notice_body(portal, inbox, thread, created, details=()):
    link = f'https://app.hubspot.com/live-messages/{portal}/inbox/{inbox}/thread/{thread}'
    return '\n'.join([f'Nuevo chat de ventas · {created.astimezone(GT):%d/%m/%Y %H:%M} (Guatemala)',
                     f'BOLD | Asistente de ventas · Conversación #{thread}', *details, link])


@transaction.atomic
def deliver(config, inbox, events):
    if not events:
        return 0
    channel = destination(config, lock=True)
    portal = config['portal']
    receipts = {receipt_id(portal, thread): (created, thread)
                for created, thread in sorted(events, key=lambda item: (item[0], int(item[1])))}
    delivered = set(channel.messages.filter(author_assignment_id=BOT, client_id__in=receipts)
                    .values_list('client_id', flat=True))
    bot = None
    for receipt, (created, thread) in receipts.items():
        if receipt in delivered:
            continue
        bot = bot or identity(channel.unit)
        body = notice_body(portal, inbox, thread, created)
        channel.activity_version += 1
        message = ChannelMessage.objects.create(
            channel=channel, author=bot.employee, author_assignment=bot, department_name='HubSpot',
            department_color='#C01C24', client_id=receipt, sequence=channel.activity_version,
            payload_digest=hashlib.sha256(body.encode()).hexdigest(), body=body, automation_kind='hubspot_inbound')
        channel.updated_at = message.created_at
        notify_channel_message(message, bot)
    if bot:
        channel.save(update_fields=['activity_version', 'updated_at'])
        publish_channel(channel, 'message.created')
    return len(receipts) - len(delivered)


@transaction.atomic
def revise_notices(config, bodies):
    # Recheck access after the HTTP round trip. No new activity, mentions or push notices.
    channel = destination(config, lock=True)
    changed = []
    for message in channel.messages.select_for_update().filter(
            author_assignment_id=BOT, automation_kind='hubspot_inbound',
            parent_id=None, client_id__in=bodies):
        body = bodies[message.client_id]
        if message.body == body:
            continue
        message.body = body
        message.payload_digest = hashlib.sha256(body.encode()).hexdigest()
        message.version += 1
        message.edited_at = timezone.now()
        changed.append(message)
    if changed:
        ChannelMessage.objects.bulk_update(changed, ['body', 'payload_digest', 'version', 'edited_at'])
        publish_channel(channel, 'message.updated')


def refresh_details(config, inbox, events, now, cache, key):
    if cache.get(key + ':crm_pause'):
        return
    # Only recent inbound activity. Never enrich old notices when replaying after a cache loss.
    active = {}
    for created, thread, contact, received in events:
        if now - received <= timedelta(minutes=2):
            active[thread] = (created, contact)
    # Contact fields are shared between threads. Skip ambiguous parallel chats.
    by_contact = {}
    for thread, (_, contact) in active.items():
        if numeric(contact):
            by_contact[contact] = None if contact in by_contact else thread
    ids = [contact for contact, thread in by_contact.items() if thread]
    if not ids:
        return
    try:
        contacts = read_contacts(config['token'], ids)
    except (requests.RequestException, ValueError):
        cache.set(key + ':crm_pause', 1, 300)
        log.warning('Detalles de Inbound en pausa. Se mantienen los avisos básicos.')
        return
    bodies = {}
    for contact, row in contacts.items():
        thread = by_contact[contact]
        created, _ = active[thread]
        lines = contact_lines(row, created, now)
        bodies[receipt_id(config['portal'], thread)] = notice_body(
            config['portal'], inbox, thread, created, lines)
    if bodies:
        revise_notices(config, bodies)


def sync(config):
    start = instant(config.get('start'))
    now = timezone.now()
    if not all(config.values()) or not start or start > now or not numeric(config['portal']) or not numeric(config['account']):
        raise Unavailable('incomplete')
    destination(config)
    cache = caches['inbound']
    key = f"v1:{config['portal']}:{config['account']}:{config['channel']}"
    inbox = cache.get(key + ':inbox')
    if not inbox:
        inbox = account_info(config)
        cache.set(key + ':inbox', inbox, 3600)
    # A small overlap handles indexing delays. A lost cache replays metadata, not messages.
    since = max(start - timedelta(seconds=1), cache.get(key + ':cursor') or start - timedelta(seconds=1))
    rows = []
    for _ in range(4):
        page = get_metadata(config['token'], 'threads', inboxId=inbox, limit=500,
                            sort='latestMessageTimestamp', latestMessageTimestampAfter=since.isoformat(timespec='milliseconds').replace('+00:00', 'Z'))
        batch = page.get('results')
        if not isinstance(batch, list):
            raise Unavailable('invalid_page')
        rows.extend(batch)
        if not (page.get('paging') or {}).get('next'):
            checkpoint = now - timedelta(minutes=2)
            break
        next_time = instant(batch[-1].get('latestMessageTimestamp')) if batch else None
        if not next_time or next_time <= since + timedelta(milliseconds=1):
            raise Unavailable('pagination_stalled')
        since = next_time - timedelta(milliseconds=1)
    else:
        checkpoint = since
    events = list(incoming(rows, config, inbox, start, now))
    count = deliver(config, inbox, [(created, thread) for created, thread, _, _ in events])
    cache.set(key + ':cursor', checkpoint, None)
    if settings.HUBSPOT_INBOUND_CONTACTS:
        refresh_details(config, inbox, events, now, cache, key)
    return count


@shared_task(ignore_result=True)
def poll_inbound():
    config = settings.HUBSPOT_INBOUND
    if not config.get('start') or not config.get('token') or not all(config.values()):
        return 0
    cache = caches['inbound']
    if not cache.add('poll', 1, 25):
        return 0
    try:
        return sync(config)
    except Unavailable as error:
        log.warning('Avisos Inbound en pausa (%s)', error)
        cache.set('poll', 1, 300 if str(error) in ('http_401', 'http_403', 'http_429') else 60)
        return 0
