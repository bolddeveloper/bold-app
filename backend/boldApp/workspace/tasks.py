"""Import only conferences organized by explicitly consenting corporate accounts."""
import logging
import re
from datetime import timedelta, timezone as utc
from uuid import uuid4

from celery import shared_task
from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.exceptions import APIException, NotFound, PermissionDenied

from .google_config import SCOPES, company_account, configuration
from .models import MeetRecord, MeetSync
from .service import google

log = logging.getLogger(__name__)
INTERVAL = timedelta(minutes=15)
OVERLAP = timedelta(hours=2)


def eligible():
    return MeetSync.objects.filter(
        connection__user__is_active=True, connection__user__employee__is_active=True,
        connection__email__iexact=F("connection__user__email"),
        connection__user__employee__position_assignments__is_active=True,
        connection__user__employee__position_assignments__released_at__isnull=True,
    ).distinct()


def valid_connection(conn, config):
    permitted = getattr(settings, "GOOGLE_WORKSPACE_OAUTH_ALLOWED_SERVICES", None)
    return (config["configured"] and conn.client_id in ("", config["client_id"])
            and company_account(conn.email) and SCOPES["meet_history"] <= set(conn.scopes.split())
            and (permitted is None or "meet_history" in permitted))


@shared_task
def schedule_meet_sync():
    now = timezone.now()
    for pk in eligible().filter(next_run__lte=now).order_by("next_run", "pk").values_list("pk", flat=True)[:30]:
        lease = uuid4()
        if MeetSync.objects.filter(pk=pk, next_run__lte=now).update(lease=lease, next_run=now + timedelta(minutes=5)):
            sync_meet_page.delay(pk, str(lease))


def timestamp(value):
    return value.astimezone(utc.utc).isoformat().replace("+00:00", "Z")


def had_company(user, name):
    # Request only resource names, never identities, emails or attendance durations.
    count = 0
    params = {"pageSize": 2, "fields": "participants(name),nextPageToken"}
    for _ in range(3):
        page = google(user, "GET", "/" + name + "/participants", api="meet", params=params, timeout=10)
        count += len(page.get("participants", []))
        if count >= 2:
            return True
        if not page.get("nextPageToken"):
            return False if count else None
        params["pageToken"] = page["nextPageToken"]
    return None


@shared_task
def sync_meet_page(pk, lease):
    sync = eligible().select_related("connection__user").filter(pk=pk, lease=lease).first()
    if not sync:
        return
    conn = sync.connection
    if not valid_connection(conn, configuration()):
        MeetSync.objects.filter(pk=pk, lease=lease).update(lease=None, next_run=timezone.now()+timedelta(hours=1))
        return
    now = timezone.now()
    until = sync.window_end or now
    since = max(sync.consent_at, (sync.synced_until or sync.consent_at) - OVERLAP, until - timedelta(days=30))
    params = {"pageSize": 15, "filter": f'end_time >= "{timestamp(since)}" AND end_time <= "{timestamp(until)}"',
              "fields": "conferenceRecords(name,startTime,endTime),nextPageToken"}
    if sync.page_token:
        params["pageToken"] = sync.page_token
    try:
        page = google(conn.user, "GET", "/conferenceRecords", api="meet", params=params, timeout=15)
        rows = []
        for item in page.get("conferenceRecords", []):
            if not item.get("endTime"):
                continue
            name = item["name"]
            if not re.fullmatch(r"conferenceRecords/[a-zA-Z0-9_-]{1,200}", name):
                raise ValueError("invalid conference identity")
            start, end = parse_datetime(item["startTime"]), parse_datetime(item["endTime"])
            if not start or not end or timezone.is_naive(start) or timezone.is_naive(end) or end < start:
                raise ValueError("invalid conference time")
            if start < sync.consent_at or not since <= end <= until:
                continue
            prior = MeetRecord.objects.filter(conference=name).values("multiple_participants", "organizer_id").first()
            if prior and (prior["organizer_id"] != conn.user_id or prior["multiple_participants"] is not None):
                continue
            try:
                multiple = had_company(conn.user, name)
            except (NotFound, PermissionDenied):
                multiple = None
            rows.append((name, start, end, multiple))
        # Revocation, reconnection or an expired lease supersedes in-flight work.
        with transaction.atomic():
            current = MeetSync.objects.select_for_update().filter(pk=pk, lease=lease).first()
            if not current or not eligible().filter(pk=pk).exists() or not valid_connection(current.connection, configuration()):
                return
            for name, start, end, multiple in rows:
                record, created = MeetRecord.objects.get_or_create(conference=name, defaults={
                    "organizer_id":conn.user_id, "started":start, "ended":end, "multiple_participants":multiple})
                if not created and record.organizer_id == conn.user_id and record.multiple_participants is None and multiple is not None:
                    record.multiple_participants = multiple
                    record.save(update_fields=["multiple_participants"])
            current.page_token = page.get("nextPageToken", "")
            current.window_end = until if current.page_token else None
            if not current.page_token:
                current.synced_until = until
            current.next_run = now if current.page_token else now + INTERVAL
            current.lease = None
            current.save()
    except (APIException, KeyError, TypeError, ValueError) as exc:
        status = getattr(exc, "status_code", None)
        changes = {"next_run":now + (timedelta(hours=1) if status in (403, 409) else INTERVAL), "lease":None}
        if sync.page_token and status == 400:
            changes.update(page_token="", window_end=None)
        MeetSync.objects.filter(pk=pk, lease=lease).update(**changes)
        log.warning("Meet history synchronization deferred (%s)", status or type(exc).__name__)
