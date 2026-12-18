from datetime import timedelta
from unittest.mock import patch

from django.core.cache import caches
from django.test import TestCase, override_settings
from django.utils import timezone
from boldApp.notificaciones.models import Notification
from . import test_channels as base
from .channel_models import ChannelAccessRule, ChannelCategory, ChannelMessage, ChannelSubscription, DepartmentChannel
from .hubspot_inbound import Unavailable, poll_inbound, sync


@override_settings(MESSAGING_PILOT_ENABLED=False, MESSAGING_AUTOMATIONS_ENABLED=True)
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
