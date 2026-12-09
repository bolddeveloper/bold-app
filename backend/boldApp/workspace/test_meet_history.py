"""Meet import and departmental access using disposable accounts and a simulated Google API."""
from datetime import timedelta
from unittest.mock import Mock, patch
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4

from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied
from rest_framework.test import APIClient, APIRequestFactory

from boldApp.autenticacion.models import AuthMFAMethod
from boldApp.autenticacion.services import create_session, encrypt_secret, generate_totp_secret, totp_code
from boldApp.core.models import Employee, JobRole, OrganizationalUnit, Position, PositionAssignment, UserAccount
from boldApp.mcp.catalog import operations
from .google_config import SCOPES
from .models import GoogleConnection, MeetAccess, MeetAuthorities, MeetRecord, MeetSync
from .tasks import schedule_meet_sync, sync_meet_page


@override_settings(DEBUG=True, GOOGLE_WORKSPACE_CLIENT_ID="test.apps.googleusercontent.com",
                   GOOGLE_WORKSPACE_CLIENT_SECRET="test", GOOGLE_WORKSPACE_COMPANY_DOMAIN="bold.gt")
class MeetHistoryTests(TestCase):
    base = "/api/v2/workspace/meet-history/"

    def member(self, name, direction=False, owner=False):
        unit = OrganizationalUnit.objects.create(name=name, unit_type="department", is_control_plane=direction)
        person = Employee.objects.create(full_name=name)
        user = UserAccount.objects.create(employee=person, email=uuid4().hex + "@bold.gt", is_superuser=owner)
        position = Position.objects.create(unit=unit, job_role=JobRole.objects.create(title=name))
        assignment = PositionAssignment.objects.create(position=position, employee=person)
        _, session = create_session(user, APIRequestFactory().get("/"))
        client = APIClient()
        client.force_authenticate(user, session)
        client.credentials(HTTP_X_ASSIGNMENT_ID=str(assignment.pk))
        return user, assignment, client

    def setUp(self):
        cache.clear()
        self.head, it, self.it = self.member("IT")
        self.support, _, self.management = self.member("Dirección", direction=True)
        self.support.email = "soporte@bold.gt"
        self.support.save(update_fields=["email"])
        MeetAuthorities.objects.update_or_create(pk=1, defaults={"support":self.support, "it_head":it.position})
        self.user, self.assignment, self.employee = self.member("Otro IT", owner=True)
        config = override_settings(MEET_HISTORY_IT_UNIT_ID=str(it.position.unit_id))
        config.enable()
        self.addCleanup(config.disable)
        self.now = timezone.now()
        self.consent = self.now - timedelta(hours=1)

    def enroll(self):
        connection = GoogleConnection.objects.create(user=self.user, email=self.user.email,
            subject="test-subject", scopes=" ".join(SCOPES["meet_history"]))
        return MeetSync.objects.create(connection=connection, consent_at=self.consent, next_run=self.consent)

    def record(self):
        return MeetRecord.objects.create(organizer=self.user, conference="conferenceRecords/test",
                                         started=self.consent, ended=self.now)

    def enroll_mfa(self, user):
        secret = generate_totp_secret()
        AuthMFAMethod.objects.create(user_account=user, method_type="totp", is_active=True, secret_encrypted=encrypt_secret(secret))
        return totp_code(secret)

    def request_access(self, client):
        response = client.post(self.base + "access/", {}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["state"], "pending")
        return MeetAccess.objects.get(session__user_account=client.handler._force_user, assignment_id=client._credentials['HTTP_X_ASSIGNMENT_ID']).request_id

    def approve(self, client, ticket, code):
        return client.post(f"{self.base}access/{ticket}/approve/", {"code":code}, format="json")

    def test_only_allowed_departments_read_or_edit_even_for_a_record_owner(self):
        record = self.record()
        path = f"{self.base}{record.pk}/reference/"
        update = {"reference":"Proyecto Delta", "revision":1}
        for client, signer in ((self.it, self.support), (self.management, self.head)):
            self.assertEqual(client.get(self.base).status_code, 403)
            self.assertEqual(client.patch(path, update, format="json").status_code, 403)
            ticket = self.request_access(client)
            approver = self.management if signer == self.support else self.it
            self.assertEqual(self.approve(approver, ticket, self.enroll_mfa(signer)).status_code, 200)
            listing = client.get(self.base)
            self.assertEqual(listing.status_code, 200)
            self.assertIn("no-store", listing["Cache-Control"])
            self.assertEqual(listing.data["results"][0]["organizer"], self.user.employee.full_name)
        self.assertEqual(self.it.patch(path, update, format="json").status_code, 204)
        self.assertEqual(self.management.patch(path, update, format="json").status_code, 409)
        self.assertEqual(self.management.get(self.base, {"search":"Delta"}).data["count"], 1)
        self.assertEqual(self.employee.patch(path, update, format="json").status_code, 403)
        denied = self.employee.get(self.base)
        self.assertEqual(denied.status_code, 403)
        self.assertIn("no-store", denied["Cache-Control"])
        self.assertNotIn(b"Delta", denied.content)
        self.employee.credentials(HTTP_X_ASSIGNMENT_ID=self.it._credentials["HTTP_X_ASSIGNMENT_ID"])
        self.assertEqual(self.employee.get(self.base).status_code, 403)
        self.assertIn(APIClient().get(self.base).status_code, (401, 403))
        self.assertFalse(any("meet-history" in op.path for op in operations().values()))

    def test_approval_is_session_scoped_single_use_and_expires_without_renewal(self):
        ticket = self.request_access(self.it)
        otp = self.enroll_mfa(self.support)
        self.assertEqual(self.approve(self.management, ticket, "password").status_code, 400)
        self.assertEqual(self.approve(self.employee, ticket, otp).status_code, 403)
        self.assertEqual(self.approve(self.management, ticket, otp).status_code, 200)
        self.assertEqual(self.approve(self.management, ticket, otp).status_code, 404)
        grant = MeetAccess.objects.get(request_id=ticket)
        self.assertGreater(grant.expires_at, timezone.now() + timedelta(minutes=9))
        self.assertLessEqual(grant.expires_at, timezone.now() + timedelta(minutes=10))
        self.it.post(self.base + "access/", {}, format="json")
        grant.refresh_from_db()
        expires = grant.expires_at
        self.assertEqual(self.it.get(self.base).status_code, 200)
        grant.refresh_from_db()
        self.assertEqual(grant.expires_at, expires)
        other_session = APIClient()
        _, session = create_session(self.head, APIRequestFactory().get("/"))
        other_session.force_authenticate(self.head, session)
        other_session.credentials(**self.it._credentials)
        self.assertEqual(other_session.get(self.base).status_code, 403)
        MeetAccess.objects.update(expires_at=timezone.now())
        self.assertEqual(self.it.get(self.base).status_code, 403)
        fresh = self.request_access(self.it)
        self.assertNotEqual(fresh, ticket)
        self.assertEqual(self.approve(self.management, fresh, otp).status_code, 400)
        self.assertEqual(self.it.delete(self.base + "access/").status_code, 204)
        self.assertEqual(self.approve(self.management, fresh, otp).status_code, 404)

    def test_it_request_approved_by_support_closes_at_ten_minutes(self):
        MeetAuthorities.objects.update(it_head=None)
        ticket = self.request_access(self.it)
        start = timezone.now()
        with patch("django.utils.timezone.now", return_value=start):
            self.assertEqual(self.approve(self.management, ticket, self.enroll_mfa(self.support)).status_code, 200)
        self.assertEqual(MeetAccess.objects.get(request_id=ticket).expires_at, start + timedelta(minutes=10))
        with patch("django.utils.timezone.now", return_value=start + timedelta(seconds=599)):
            self.assertEqual(self.it.get(self.base).status_code, 200)
        with patch("django.utils.timezone.now", return_value=start + timedelta(minutes=10)):
            self.assertEqual(self.it.get(self.base).status_code, 403)

    def test_department_member_cannot_approve_and_revocation_removes_access(self):
        ticket = self.request_access(self.it)
        MeetAuthorities.objects.update(it_head=None)
        code = self.enroll_mfa(self.head)
        self.assertEqual(self.approve(self.it, ticket, code).status_code, 403)
        self.assertEqual(self.it.get(self.base + "access/").data["pending"], [])
        self.assertEqual(self.approve(self.management, ticket, self.enroll_mfa(self.support)).status_code, 200)
        self.assertEqual(self.it.get(self.base).status_code, 200)
        MeetAuthorities.objects.update(support=None)
        self.assertEqual(self.it.get(self.base).status_code, 403)

    @patch("boldApp.workspace.oauth.requests.get")
    @patch("boldApp.workspace.oauth.requests.post")
    def test_explicit_consent_correct_identity_and_revocation(self, exchange, profile):
        scope = next(iter(SCOPES["meet_history"]))
        def authorize(service, email, granted):
            start = self.employee.post("/api/v2/workspace/oauth/start/", {"service":service}, format="json")
            query = parse_qs(urlsplit(start.data["authorization_url"]).query)
            requested = set(query["scope"][0].split())
            if service == "meet_history":
                self.assertEqual(requested, {"openid", "email", scope})
            else:
                self.assertNotIn(scope, requested)
            exchange.return_value = Mock(json=lambda: {"access_token":"token", "refresh_token":"refresh", "scope":granted})
            profile.return_value = Mock(json=lambda: {"email":email, "email_verified":True, "sub":"test"})
            return self.employee.get("/api/v2/workspace/oauth/callback/", {"state":query["state"][0], "code":"test"})

        self.assertContains(authorize("all", self.user.email, scope), '"connected"')
        self.assertFalse(MeetSync.objects.exists())
        self.assertContains(authorize("meet_history", "different@bold.gt", scope), '"wrong_account"')
        self.assertContains(authorize("meet_history", self.user.email, "openid email"), '"failed"')
        self.assertFalse(MeetSync.objects.exists())
        self.assertContains(authorize("meet_history", self.user.email, scope), '"connected"')
        sync = MeetSync.objects.get()
        self.assertGreaterEqual(sync.consent_at, self.now)
        self.assertTrue(self.employee.get("/api/v2/workspace/connection/").data["meet_history_enabled"])
        self.assertEqual(self.it.delete(self.base + "consent/").status_code, 204)
        self.assertTrue(MeetSync.objects.exists())
        self.assertEqual(self.employee.delete(self.base + "consent/").status_code, 204)
        self.assertFalse(MeetSync.objects.exists())
        self.assertTrue(GoogleConnection.objects.exists())

    def google_row(self, key, minutes):
        start = self.now - timedelta(minutes=minutes)
        return {"name":"conferenceRecords/" + key, "startTime":start.isoformat(),
                "endTime":(start + timedelta(seconds=30)).isoformat()}

    def queue(self, sync):
        with patch("boldApp.workspace.tasks.sync_meet_page.delay") as enqueue:
            schedule_meet_sync()
            schedule_meet_sync()
            enqueue.assert_called_once()
            pk, lease = enqueue.call_args.args
        self.assertEqual(pk, sync.pk)
        return pk, lease

    @patch("boldApp.workspace.tasks.google")
    def test_external_meet_pagination_unknown_attendance_overlap_and_deduplication(self, google):
        sync = self.enroll()
        rows = [self.google_row("recent", 5), self.google_row("beforeConsent", 70), {"name":"ongoing"}]
        google.side_effect = [{"conferenceRecords":rows, "nextPageToken":"page2"},
                              {"participants":[{}, {}]}]
        sync_meet_page(*self.queue(sync))
        sync.refresh_from_db()
        self.assertEqual(sync.page_token, "page2")
        self.assertIsNone(sync.synced_until)
        cutoff = sync.window_end
        self.assertEqual(google.call_args_list[1].kwargs["params"]["fields"], "participants(name),nextPageToken")
        google.side_effect = [{"conferenceRecords":[self.google_row("alone", 9), self.google_row("unknown", 8)]},
                              {"participants":[{}]}, PermissionDenied()]
        sync_meet_page(*self.queue(sync))
        self.assertEqual(google.call_args_list[2].kwargs["params"]["pageToken"], "page2")
        sync.refresh_from_db()
        self.assertEqual(sync.synced_until, cutoff)
        self.assertEqual(dict(MeetRecord.objects.values_list("conference", "multiple_participants")),
                         {"conferenceRecords/recent":True,"conferenceRecords/alone":False,"conferenceRecords/unknown":None})
        MeetSync.objects.update(next_run=self.now)
        google.reset_mock()
        google.side_effect = [{"conferenceRecords":rows}]
        sync_meet_page(*self.queue(sync))
        google.assert_called_once()
        self.assertEqual(MeetRecord.objects.count(), 3)

    @patch("boldApp.workspace.tasks.google")
    def test_revocation_during_import_prevents_persistence(self, google):
        sync = self.enroll()
        def response(user, method, path, **kwargs):
            if path.endswith("/participants"):
                self.employee.delete(self.base + "consent/")
                return {"participants":[{}]}
            return {"conferenceRecords":[self.google_row("inflight", 5)]}
        google.side_effect = response
        sync_meet_page(*self.queue(sync))
        self.assertFalse(MeetRecord.objects.exists())
        self.assertFalse(MeetSync.objects.exists())

    @patch("boldApp.workspace.tasks.google")
    def test_failure_keeps_cursor_and_inactive_assignments_stop_collection(self, google):
        sync = self.enroll()
        google.side_effect = PermissionDenied()
        sync_meet_page(*self.queue(sync))
        sync.refresh_from_db()
        self.assertIsNone(sync.synced_until)
        self.assertIsNone(sync.lease)
        self.assertGreater(sync.next_run, self.now)
        self.assignment.is_active = False
        self.assignment.save(update_fields=["is_active"])
        MeetSync.objects.update(next_run=self.now)
        with patch("boldApp.workspace.tasks.sync_meet_page.delay") as enqueue:
            schedule_meet_sync()
            enqueue.assert_not_called()
