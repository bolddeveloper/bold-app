from datetime import timedelta
from unittest.mock import patch

from django.core.cache import caches
from django.test import TestCase, override_settings
from django.utils import timezone
from boldApp.notificaciones.models import Notification
from . import test_channels as base
from .channel_models import ChannelAccessRule, ChannelCategory, ChannelMessage, ChannelSubscription, DepartmentChannel
from .hubspot_inbound import Unavailable, poll_inbound, sync
from .inbound_details import PREFERENCE, SERVICE, URL


@override_settings(MESSAGING_PILOT_ENABLED=False, MESSAGING_AUTOMATIONS_ENABLED=True, HUBSPOT_INBOUND_CONTACTS=False)
class InboundTests(TestCase):
    root = base.DepartmentChannelTests.root
    identity = base.DepartmentChannelTests.identity
    as_person = base.DepartmentChannelTests.as_person

    def setUp(self):
        base.DepartmentChannelTests.setUp(self)
        caches['inbound'].clear()
        self.channel = DepartmentChannel.objects.get(pk=self.channel_id)
        self.channel.name = 'ventas'
        self.channel.category = ChannelCategory.objects.create(name='hubspot agente', unit=self.it, creator=self.alice)
        self.channel.visibility = 'department'
        self.channel.save()
        ChannelSubscription.objects.create(channel=self.channel, employee=self.alice.employee, following=True)
        self.now = timezone.now() - timedelta(seconds=10)
        self.config = dict(portal='111', account='222', channel=self.channel_id, unit=str(self.it.pk),
                           token='test-only', start=(self.now - timedelta(hours=1)).isoformat())
        self.account = {'channelId': '1000', 'inboxId': '333', 'id': '222', 'authorized': True}

    def thread(self, n, **extra):
        when = (self.now + timedelta(seconds=n)).isoformat()
        return dict({'id': str(n), 'createdAt': when, 'latestMessageReceivedTimestamp': when,
                     'latestMessageTimestamp': when, 'inboxId': '333', 'originalChannelId': '1000',
                     'originalChannelAccountId': '222', 'text': 'PRIVATE', 'associatedContactId': '123456'}, **extra)

    @patch('boldApp.mensajeria.hubspot_inbound.requests.get')
    def test_disabled_never_connects(self, get):
        with override_settings(HUBSPOT_INBOUND={**self.config, 'start': ''}):
            self.assertEqual(poll_inbound(), 0)
        get.assert_not_called()

    @patch('boldApp.mensajeria.hubspot_inbound.requests.get')
    def test_order_retries_notification_and_access(self, get):
        get.return_value.status_code = 200
        page = {'results': [self.thread(2), self.thread(1), self.thread(1)]}
        get.return_value.json.side_effect = [self.account, page, page]
        self.assertEqual(sync(self.config), 2)
        self.assertEqual(sync(self.config), 0)
        self.assertEqual(get.call_count, 3)
        self.assertEqual(get.call_args.kwargs['params']['inboxId'], '333')
        self.assertFalse(get.call_args.kwargs['allow_redirects'])
        messages = list(ChannelMessage.objects.order_by('sequence'))
        self.assertEqual(len(messages), 2)
        self.assertTrue(messages[0].body.endswith('/inbox/333/thread/1'))
        self.assertTrue(messages[1].body.endswith('/inbox/333/thread/2'))
        self.assertFalse(messages[0].author.is_active)
        self.assertFalse(messages[0].author.user_account.is_active)
        self.assertFalse(messages[0].author.user_account.has_usable_password())
        self.assertNotIn('PRIVATE', messages[0].body)
        self.assertNotIn('123456', messages[0].body)
        self.assertEqual(Notification.objects.filter(recipient_assignment=self.alice).count(), 2)
        self.assertFalse(Notification.objects.exclude(recipient_assignment=self.alice).exists())
        self.assertEqual(self.as_person(self.bob).get(self.url + 'messages/').status_code, 404)
        response = self.client.get(self.url + 'messages/')
        self.assertEqual(response.status_code, 200)
        data = response.data
        self.assertIn('HubSpot Inbound', str(data))

    @patch('boldApp.mensajeria.hubspot_inbound.get_metadata')
    def test_fifty_conversations_new_message_in_existing_chat_and_lost_cache(self, get):
        self.now -= timedelta(minutes=2)
        page = {'results': [self.thread(n) for n in range(50, 0, -1)]}
        get.side_effect = [self.account, page, self.account, page]
        self.assertEqual(sync(self.config), 50)
        caches['inbound'].clear()
        page['results'][0]['latestMessageReceivedTimestamp'] = timezone.now().isoformat()
        self.assertEqual(sync(self.config), 0)
        self.assertEqual(ChannelMessage.objects.count(), 50)
        self.assertEqual(Notification.objects.count(), 50)
        self.assertEqual(list(ChannelMessage.objects.order_by('sequence').values_list('sequence', flat=True)), list(range(1, 51)))

    @patch('boldApp.mensajeria.hubspot_inbound.get_metadata')
    def test_gate_and_other_sources(self, get):
        get.side_effect = [self.account, {'results': [
            self.thread(1, latestMessageReceivedTimestamp=None), self.thread(2, spam=True),
            self.thread(3, originalChannelAccountId='900'), self.thread(4, archived=True),
            self.thread(5, inboxId='555'), self.thread(6, originalChannelId='1001'),
            self.thread(7, createdAt='2020-01-01T12:00:00Z'), self.thread(8, id='bad/123'),
        ]}]
        self.assertEqual(sync(self.config), 0)
        self.assertFalse(ChannelMessage.objects.exists())
        self.assertFalse(Notification.objects.exists())

    @patch('boldApp.mensajeria.hubspot_inbound.get_metadata')
    def test_deny_renamed_public_archived_or_invited(self, get):
        for values in ({'name': 'otro'}, {'visibility': 'public'}, {'archived_at': self.now}):
            with self.subTest(values=values):
                DepartmentChannel.objects.filter(pk=self.channel_id).update(**values)
                with self.assertRaises(Unavailable):
                    sync(self.config)
                self.channel.save()
        ChannelAccessRule.objects.create(channel=self.channel, employee=self.bob.employee, access='read')
        with self.assertRaises(Unavailable):
            sync(self.config)
        get.assert_not_called()

    @patch('boldApp.mensajeria.hubspot_inbound.requests.get')
    def test_rate_limit_keeps_cursor_and_pauses(self, get):
        get.return_value.status_code = 429
        with override_settings(HUBSPOT_INBOUND=self.config):
            self.assertEqual(poll_inbound(), 0)
            self.assertEqual(poll_inbound(), 0)
        get.assert_called_once()
        self.assertFalse(ChannelMessage.objects.exists())

    @patch('boldApp.mensajeria.hubspot_inbound.get_metadata')
    def test_two_pages_are_ordered_and_deduplicated(self, get):
        get.side_effect = [self.account, {'results': [self.thread(3)], 'paging': {'next': {'after': '1'}}},
                           {'results': [self.thread(3), self.thread(1)]}]
        self.assertEqual(sync(self.config), 2)
        self.assertTrue(ChannelMessage.objects.earliest('sequence').body.endswith('/thread/1'))

    def crm_row(self, fields, contact='123456'):
        return {'id': contact, 'properties': fields, 'propertiesWithHistory': {
            key: [{'value': value, 'timestamp': timezone.now().isoformat()}]
            for key, value in fields.items()}}

    @patch('boldApp.mensajeria.inbound_details.requests.post')
    @patch('boldApp.mensajeria.hubspot_inbound.get_metadata')
    def test_opt_in_required_for_contacts(self, get, post):
        get.side_effect = [self.account, {'results': [self.thread(1)]}]
        self.assertEqual(sync(self.config), 1)
        post.assert_not_called()

    @override_settings(HUBSPOT_INBOUND_CONTACTS=True)
    @patch('boldApp.mensajeria.hubspot_inbound.publish_channel')
    @patch('boldApp.mensajeria.inbound_details.requests.post')
    @patch('boldApp.mensajeria.hubspot_inbound.get_metadata')
    def test_one_notice_progresses_without_more_notifications(self, get, post, publish):
        anonymous = {'results': [self.thread(1, associatedContactId=None)]}
        identified = {'results': [self.thread(1)]}
        get.side_effect = [self.account, anonymous, identified, identified, identified, identified]
        self.assertEqual(sync(self.config), 1)
        post.assert_not_called()
        message = ChannelMessage.objects.get()
        original = message.pk, message.created_at, message.sequence
        notice = Notification.objects.get()
        notice.is_read = True
        notice.save(update_fields=['is_read'])
        fields = {'firstname': 'Ana', 'company': 'Empresa Demo'}
        project = {**fields, SERVICE: 'sistema_gtm;hubspot', PREFERENCE: 'whatsapp'}
        post.return_value.status_code = 200
        for step, data in enumerate([fields, project, project, {**project, SERVICE: 'ecommerce'}]):
            post.return_value.json.return_value = {'results': [self.crm_row(data)]}
            self.assertEqual(sync(self.config), 0)
            current = ChannelMessage.objects.get()
            self.assertEqual((current.pk, current.created_at, current.sequence), original)
            self.assertEqual(current.version, [2, 3, 3, 4][step])
            self.assertIn('Nombre · Ana\nEmpresa · Empresa Demo', current.body)
            self.assertEqual('Servicio · Sistema GTM, HubSpot' in current.body, step in (1, 2))
            self.assertTrue(current.body.endswith('/thread/1'))
            self.assertTrue(Notification.objects.get(pk=notice.pk).is_read)
            self.assertEqual(Notification.objects.count(), 1)
        self.assertIn('Servicio · E-Commerce\nCanal preferido · WhatsApp', current.body)
        self.assertEqual([call.args[1] for call in publish.call_args_list],
                         ['message.created'] + ['message.updated'] * 3)
        self.assertEqual(post.call_args.args, (URL,))
        self.assertFalse(post.call_args.kwargs['allow_redirects'])
        self.assertEqual(set(post.call_args.kwargs['json']['properties']), set(project))
        self.assertIn('Servicio · E-Commerce', str(self.client.get(self.url + 'messages/').data))
        self.assertEqual(self.as_person(self.bob).get(self.url + 'messages/').status_code, 404)

    @override_settings(HUBSPOT_INBOUND_CONTACTS=True)
    @patch('boldApp.mensajeria.inbound_details.requests.post')
    @patch('boldApp.mensajeria.hubspot_inbound.get_metadata')
    def test_no_historical_interests_untrusted_text_or_other_threads(self, get, post):
        row = self.crm_row({'firstname': 'Ana', 'company': 'Demo\n@todos', SERVICE: 'branding',
                            PREFERENCE: 'https://example.com', 'email': 'private@example.com'})
        row['propertiesWithHistory'][SERVICE][0]['timestamp'] = (self.now - timedelta(days=1)).isoformat()
        post.return_value.status_code = 200
        post.return_value.json.return_value = {'results': [row, self.crm_row({'firstname': 'Otra'}, '800')]}
        get.side_effect = [self.account, {'results': [self.thread(1), self.thread(2, associatedContactId='800', spam=True),
                          self.thread(3, associatedContactId='900'), self.thread(4, associatedContactId='900')]}]
        self.assertEqual(sync(self.config), 3)
        self.assertEqual(post.call_args.kwargs['json']['inputs'], [{'id': '123456'}])
        self.assertEqual(ChannelMessage.objects.filter(body__contains='Nombre · Ana').count(), 1)
        for message in ChannelMessage.objects.all():
            for forbidden in ('Branding', '@todos', 'example.com', 'Otra', 'PRIVATE'):
                self.assertNotIn(forbidden, message.body)

    @override_settings(HUBSPOT_INBOUND_CONTACTS=True)
    @patch('boldApp.mensajeria.inbound_details.requests.post')
    @patch('boldApp.mensajeria.hubspot_inbound.get_metadata')
    def test_crm_limit_pauses_details_only(self, get, post):
        get.side_effect = [self.account, {'results': [self.thread(1)]}, {'results': [self.thread(2)]}]
        post.return_value.status_code = 429
        self.assertEqual(sync(self.config), 1)
        self.assertEqual(sync(self.config), 1)
        self.assertEqual(Notification.objects.count(), 2)
        post.assert_called_once()

    @override_settings(HUBSPOT_INBOUND_CONTACTS=True)
    @patch('boldApp.mensajeria.inbound_details.requests.post')
    @patch('boldApp.mensajeria.hubspot_inbound.get_metadata')
    def test_fifty_visitors_one_batch_per_cycle(self, get, post):
        self.now -= timedelta(seconds=55)
        page = {'results': [self.thread(i, associatedContactId=str(i)) for i in range(1, 51)]}
        get.side_effect = [self.account, page, page]
        post.return_value.status_code = 200
        post.return_value.json.return_value = {
            'results': [self.crm_row({'company': f'Demo {i}'}, str(i)) for i in range(1, 51)]}
        self.assertEqual(sync(self.config), 50)
        self.assertEqual(sync(self.config), 0)
        self.assertEqual(post.call_count, 2)
        self.assertEqual(Notification.objects.count(), 50)
        self.assertEqual(ChannelMessage.objects.count(), 50)
        for message in ChannelMessage.objects.all():
            self.assertIn(f'Empresa · Demo {message.sequence}\n', message.body)
            self.assertEqual(message.version, 2)
