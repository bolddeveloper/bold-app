from datetime import timedelta
from uuid import uuid4
from unittest.mock import patch

from cryptography.fernet import Fernet
from django.conf import settings
from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from boldApp.administrativo.models import SystemAuditEvent
from boldApp.autenticacion.models import AuthMFAMethod, AuthSession
from boldApp.autenticacion.services import encrypt_secret, generate_totp_secret, token_hash, totp_code
from boldApp.core.models import Employee, JobRole, OrganizationalUnit, Position, PositionAssignment, UserAccount
from boldApp.core.serializers import AssignmentDirectorySerializer
from boldApp.mcp.catalog import operations
from boldApp.workspace.models import MeetAccess, MeetAuthorities
from .models import Company, Credential, VaultGrant


class VaultTests(TestCase):
    base = "/api/v2/vault/"

    def member(self, name, owner=False):
        unit = OrganizationalUnit.objects.create(name=name, unit_type="department", sensitivity_level="high")
        employee = Employee.objects.create(full_name=name)
        user = UserAccount.objects.create_user(employee=employee, email=uuid4().hex + "@bold.gt",
                                               password=self.password, is_superuser=owner)
        position = Position.objects.create(unit=unit, job_role=JobRole.objects.create(title=name))
        assignment = PositionAssignment.objects.create(employee=employee, position=position)
        return user, assignment

    def browser(self, user, assignment):
        client = APIClient(enforce_csrf_checks=True)
        raw = uuid4().hex
        session = AuthSession.objects.create(user_account=user, token_hash=token_hash(raw),
                    credentials_version=user.credentials_version, expires_at=timezone.now() + timedelta(hours=1))
        client.cookies[settings.AUTH_SESSION_COOKIE_NAME] = raw
        client.cookies["csrftoken"] = "a" * 32
        client.credentials(HTTP_X_ASSIGNMENT_ID=str(assignment.pk), HTTP_X_CSRFTOKEN="a" * 32)
        return client, session

    def setUp(self):
        cache.clear()
        self.password = uuid4().hex
        self.user, self.it = self.member("IT")
        self.boss, self.outside = self.member("Dirección", owner=True)
        self.client, self.session = self.browser(self.user, self.it)
        self.boss.email = "soporte@bold.gt"
        self.boss.save(update_fields=["email"])
        unit = self.outside.position.unit
        unit.is_control_plane = True
        unit.save(update_fields=["is_control_plane"])
        self.signer, _ = self.browser(self.boss, self.outside)
        MeetAuthorities.objects.update_or_create(pk=1, defaults={"support": self.boss, "it_head": self.it.position})
        self.company = Company.objects.create(name="Empresa de prueba", normalized_name="empresa de prueba")
        self.key = Fernet.generate_key()
        config = override_settings(VAULT_IT_UNIT_ID=str(self.it.position.unit_id), MEET_HISTORY_IT_UNIT_ID=str(self.it.position.unit_id), VAULT_KEYS=[self.key],
                                   AUTH_ENCRYPTION_KEY=uuid4().hex)
        config.enable()
        self.addCleanup(config.disable)

    def call(self, path, body=None, client=None):
        response = (client or self.client).post(self.base + path, body or {}, format="json")
        self.assertIn("no-store", response["Cache-Control"])
        return response

    def unlock(self):
        ticket = self.call("access/").json()["request_id"]
        self.assertEqual(self.approve(ticket).status_code, 200)
        response = self.call("unlock/", {"request_id": ticket})
        self.assertEqual(response.status_code, 200)
        return response.json()["grant"]

    def approve(self, ticket, code=None, client=None, companies=None, new_company="", **permissions):
        if code is None:
            secret = generate_totp_secret()
            AuthMFAMethod.objects.create(user_account=self.boss, method_type="totp", is_active=True, secret_encrypted=encrypt_secret(secret))
            code = totp_code(secret)
        return self.call(f"access/{ticket}/approve/", {"can_edit":True, "can_create":True, **permissions, "code":code, "companies":[str(self.company.pk)] if companies is None else companies, "new_company":new_company}, client or self.signer)

    def entry(self, grant):
        company = str(self.company.pk)
        fields = [{"label":"Usuario", "value":"  usuario de prueba  "},
                  {"label":"Código del proveedor", "value":"Línea 1\nLínea 2"}]
        data = {"grant":grant, "company":company, "kind":"shopify", "label":"Tienda", "fields":fields}
        response = self.call("entries/", data)
        self.assertEqual(response.status_code, 201)
        return response.json()["id"], data

    def test_roundtrip_metadata_audit_and_conflicts(self):
        token = self.unlock()
        pk, data = self.entry(token)
        row = Credential.objects.get(pk=pk)
        self.assertNotIn(b"usuario de prueba", bytes(row.encrypted_fields))
        self.assertNotEqual(VaultGrant.objects.get().digest, token)
        listing = self.call("catalog/", {"grant":token}).json()
        self.assertEqual(listing["entries"][0]["company"], data["company"])
        self.assertNotIn("fields", listing["entries"][0])
        opened = self.call(f"entries/{pk}/open/", {"grant":token})
        self.assertEqual(opened.json()["fields"], data["fields"])
        updated = {**data, "revision":1, "kind":"hosting", "fields":[{"label":"Clave", "value":"otra ficticia"}]}
        self.assertEqual(self.call(f"entries/{pk}/save/", updated).json()["revision"], 2)
        self.assertEqual(self.call(f"entries/{pk}/save/", updated).status_code, 409)
        self.assertEqual(self.call(f"entries/{pk}/remove/", {**data, "revision":1}).status_code, 409)
        self.assertEqual(self.call(f"entries/{pk}/remove/", {"grant":token, "revision":2}).status_code, 204)
        self.assertEqual(self.call(f"entries/{pk}/open/", {"grant":token}).status_code, 404)
        audit = SystemAuditEvent.objects.filter(module_code="vault")
        self.assertTrue(audit.filter(event_type="vault.opened", actor_account=self.user, target_id=pk).exists())
        for record in audit:
            self.assertLessEqual(set(record.metadata), {"requester_assignment", "company_ids", "can_edit", "can_create"})
            self.assertEqual(record.changes, {})

    def test_explicit_scope_restricts_directory_and_every_credential_operation(self):
        other = Company.objects.create(name="Reservada", normalized_name="reservada")
        second = Company.objects.create(name="Segunda", normalized_name="segunda")
        # A credential that exists outside the next grant, created through its normal API.
        ticket = self.call("access/").json()["request_id"]
        self.assertEqual(self.approve(ticket, companies=[str(other.pk)]).status_code, 200)
        previous = self.call("unlock/", {"request_id":ticket}).json()["grant"]
        data = {"grant":previous, "company":str(other.pk), "kind":"domain", "label":"Sitio reservado",
                "fields":[{"label":"Clave", "value":"ficticia"}]}
        hidden = self.call("entries/", data).json()["id"]
        ticket = self.call("access/").json()["request_id"]
        # The applicant cannot add companies to their own request.
        MeetAuthorities.objects.update(it_head=None)
        self.assertTrue(all(set(row) == {"id", "name"} for row in self.client.get(self.base+"access/").json()["company_options"]))
        options = self.signer.get(self.base+"access/").json()["company_options"]
        self.assertEqual({row["name"] for row in options}, {"Reservada","Segunda","Empresa de prueba"})
        self.assertTrue(all(set(row) == {"id","name"} for row in options))
        self.assertEqual(self.approve(ticket, companies=[]).status_code, 400)
        self.assertEqual(self.approve(ticket, companies=[str(uuid4())]).status_code, 400)
        allowed = [str(self.company.pk), str(second.pk)]
        self.assertEqual(self.approve(ticket, companies=allowed).status_code, 200)
        token = self.call("unlock/", {"request_id":ticket}).json()["grant"]
        listing = self.call("catalog/", {"grant":token}).json()
        self.assertEqual({row["id"] for row in listing["companies"]}, set(allowed))
        self.assertEqual(listing["entries"], [])
        self.assertEqual(self.call("catalog/", {"grant":previous}).status_code, 403)
        data.update(grant=token, revision=1)
        self.assertEqual(self.call("entries/", data).status_code, 404)
        for op in ("open","save","remove"):
            self.assertEqual(self.call(f"entries/{hidden}/{op}/", data).status_code, 403 if op == "remove" else 404)
        visible, _ = self.entry(token)
        self.assertEqual(self.call(f"entries/{visible}/save/", data).status_code, 404)
        self.assertEqual(self.call(f"entries/{visible}/open/", {"grant":token}).json()["revision"], 1)
        data["company"] = str(second.pk)
        self.assertEqual(self.call(f"entries/{visible}/save/", data).status_code, 200)
        for name in (other.name, "Empresa nueva"):
            self.assertEqual(self.call("companies/", {"grant":token,"name":name}).status_code, 403)
        self.assertEqual({row["id"] for row in self.call("catalog/", {"grant":token}).json()["companies"]}, set(allowed))

    def test_first_company_and_grants_created_before_migration(self):
        self.company.delete()
        ticket = self.call("access/").json()["request_id"]
        self.assertEqual(self.approve(ticket, companies=[], new_company="Primera").status_code, 200)
        grant = self.call("unlock/", {"request_id":ticket}).json()["grant"]
        self.assertEqual(self.call("catalog/", {"grant":grant}).json()["companies"][0]["name"], "Primera")
        VaultGrant.objects.get().companies.clear()
        self.assertEqual(self.call("catalog/", {"grant":grant}).status_code, 403)
        self.assertNotEqual(self.call("access/").json()["request_id"], ticket)

    def test_department_revocation_csrf_session_binding_and_catalog_exclusion(self):
        self.assertTrue(AssignmentDirectorySerializer(self.it).data["vault_enabled"])
        self.assertFalse(AssignmentDirectorySerializer(self.outside).data["vault_enabled"])
        self.assertFalse(any(op.path.startswith(self.base) for op in operations().values()))
        self.assertEqual(self.call("catalog/").status_code, 403)
        self.assertEqual(self.call("unlock/", {"method":"password","proof":"incorrecta"}).status_code, 400)
        token = self.unlock()
        alternate, _ = self.browser(self.user, self.it)
        boss, _ = self.browser(self.boss, self.outside)
        self.assertEqual(self.call("catalog/", {"grant":token}, alternate).status_code, 403)
        self.assertEqual(self.call("unlock/", {"method":"password","proof":self.password}, boss).status_code, 400)
        boss.credentials(HTTP_X_ASSIGNMENT_ID=str(self.it.pk), HTTP_X_CSRFTOKEN="a"*32)
        self.assertEqual(self.call("catalog/", {"grant":token}, boss).status_code, 403)
        alternate.credentials(HTTP_X_ASSIGNMENT_ID=str(self.it.pk))
        self.assertEqual(self.call("unlock/", {"method":"password","proof":self.password}, alternate).status_code, 403)
        self.it.is_active = False
        self.it.save()
        self.assertEqual(self.call("catalog/", {"grant":token}).status_code, 403)
        self.it.is_active = True
        self.it.save()
        self.session.revoked_at = timezone.now()
        self.session.save()
        self.assertEqual(self.call("catalog/", {"grant":token}).status_code, 401)

    def test_totp_is_one_time_and_lock_and_expiry_are_enforced(self):
        ticket = self.call("access/").json()["request_id"]
        secret = generate_totp_secret()
        AuthMFAMethod.objects.create(user_account=self.user, method_type="totp", is_active=True, secret_encrypted=encrypt_secret(secret))
        code = totp_code(secret)
        self.assertEqual(self.call("unlock/", {"method":"totp", "proof":code}).status_code, 400)
        self.assertEqual(self.call("unlock/", {"request_id":ticket}).status_code, 403)
        self.assertEqual(self.approve(ticket, code, self.client).status_code, 200)
        expires = VaultGrant.objects.get().expires_at
        self.assertTrue(timezone.now()+timedelta(minutes=9) < expires <= timezone.now()+timedelta(minutes=10))
        token = self.call("unlock/", {"request_id":ticket}).json()["grant"]
        self.assertEqual(VaultGrant.objects.get().expires_at, expires)
        self.assertEqual(self.call("unlock/", {"request_id":ticket}).status_code, 403)
        self.assertEqual(self.call("lock/", {"grant":token}).status_code, 204)
        self.assertEqual(self.call("catalog/", {"grant":token}).status_code, 403)
        new_ticket = self.call("access/").json()["request_id"]
        self.assertEqual(self.approve(new_ticket, code, self.client).status_code, 400)
        token = self.unlock()
        VaultGrant.objects.update(expires_at=timezone.now()-timedelta(seconds=1))
        self.assertEqual(self.call("catalog/", {"grant":token}).status_code, 403)

    def test_support_approval_expires_at_ten_minutes_even_after_use(self):
        MeetAuthorities.objects.update(it_head=None)
        ticket = self.call("access/").json()["request_id"]
        self.assertEqual(self.call("catalog/").status_code, 403)
        start = timezone.now()
        with patch("django.utils.timezone.now", return_value=start):
            self.assertEqual(self.approve(ticket).status_code, 200)
            grant = self.call("unlock/", {"request_id": ticket}).json()["grant"]
        self.assertEqual(VaultGrant.objects.get(request_id=ticket).expires_at, start + timedelta(minutes=10))
        with patch("django.utils.timezone.now", return_value=start + timedelta(seconds=599)):
            self.assertEqual(self.call("catalog/", {"grant": grant}).status_code, 200)
        with patch("django.utils.timezone.now", return_value=start + timedelta(minutes=10)):
            self.assertEqual(self.call("catalog/", {"grant": grant}).status_code, 403)

    def test_support_can_delete_in_approved_scope_and_read_only_employee_cannot(self):
        token = self.unlock()
        pk, data = self.entry(token)
        user, ordinary = self.it_employee("Lector")
        reader, _ = self.browser(user, ordinary)
        ticket = self.call("access/", client=reader).json()["request_id"]
        self.approve(ticket, can_create=False, can_edit=False)
        limited = self.call("unlock/", {"request_id": ticket}, reader).json()["grant"]
        self.assertEqual(self.call(f"entries/{pk}/open/", {"grant":limited}, reader).status_code,200)
        self.assertEqual(self.call("entries/", {**data,"grant":limited}, reader).status_code,403)
        for action in ("save", "remove"):
            self.assertEqual(self.call(f"entries/{pk}/{action}/", {**data,"grant":limited,"revision":1},reader).status_code,403)
        ticket = self.call("access/",client=self.signer).json()["request_id"]
        self.assertEqual(self.approve(ticket, can_create=False, can_edit=False).status_code,200)
        support_token = self.call("unlock/", {"request_id": ticket},self.signer).json()["grant"]
        self.assertEqual(self.call(f"entries/{pk}/remove/", {"grant":support_token,"revision":1},self.signer).status_code,403)
        ticket = self.call("access/",client=self.signer).json()["request_id"]
        self.assertEqual(self.approve(ticket, can_create=False, can_edit=True).status_code,200)
        support_token = self.call("unlock/", {"request_id":ticket},self.signer).json()["grant"]
        self.assertEqual(self.call(f"entries/{pk}/remove/", {"grant":support_token,"revision":1},self.signer).status_code,204)

    def test_support_needs_approval_and_meet_grants_do_not_unlock_vault(self):
        self.assertTrue(AssignmentDirectorySerializer(self.outside).data["vault_approval_only"])
        self.assertTrue(self.signer.get(self.base+"access/").json()["reader"])
        self.assertEqual(self.call("access/", client=self.signer).json()["state"], "pending")
        ticket = self.call("access/").json()["request_id"]
        MeetAccess.objects.create(session=self.session, assignment=self.it, approved_by=self.outside,
                                  expires_at=timezone.now()+timedelta(minutes=9))
        self.assertEqual(self.call("unlock/", {"request_id":ticket}).status_code, 403)
        self.assertEqual(self.approve(ticket, "not-a-code").status_code, 400)
        self.assertEqual(self.approve(ticket).status_code, 200)
        token = self.call("unlock/", {"request_id":ticket}).json()["grant"]
        self.assertEqual(self.call("catalog/", {"grant":token}, self.signer).status_code, 403)
        MeetAuthorities.objects.update(support=None)
        self.assertEqual(self.call("catalog/", {"grant":token}).status_code, 403)

    def test_ordinary_it_user_and_legacy_grant_cannot_unlock(self):
        MeetAuthorities.objects.update(it_head=None)
        VaultGrant.objects.create(session=self.session,assignment=self.it,digest="legacy",expires_at=timezone.now()+timedelta(minutes=5))
        self.assertEqual(self.call("unlock/", {"method":"password","proof":self.password}).status_code, 400)
        ticket = self.call("access/").json()["request_id"]
        self.assertEqual(self.approve(ticket, "123456", self.client).status_code, 403)
        self.assertEqual(self.client.get(self.base+"access/").json()["pending"], [])
        self.assertEqual(self.client.delete(self.base+"access/").status_code, 204)
        self.assertEqual(self.approve(ticket).status_code, 404)

    def manage_trust(self, employee, client=None, user=None, **options):
        secret = generate_totp_secret()
        AuthMFAMethod.objects.create(user_account=user or self.boss, method_type="totp", is_active=True,
                                     secret_encrypted=encrypt_secret(secret))
        return self.call("access/trust/", {"employee": str(employee.pk), "code": totp_code(secret), **options},
                         client or self.signer)

    def it_employee(self, name):
        user, assignment = self.member(name)
        assignment.position.unit = self.it.position.unit
        assignment.position.save(update_fields=["unit"])
        return user, assignment

    @patch("boldApp.autenticacion.throttles.MFAEnrollmentThrottle.get_rate", return_value="100/min")
    @patch("boldApp.autenticacion.throttles.MFAThrottle.get_rate", return_value="100/min")
    def test_each_approver_has_three_slots_and_grants_do_not_combine(self, ip_rate, account_rate):
        people = [self.it_employee("Persona " + str(i))[1] for i in range(4)]
        company = [str(self.company.pk)]
        for person in people[:3]:
            self.assertEqual(self.manage_trust(person.employee, companies=company).status_code, 200)
        self.assertEqual(self.manage_trust(people[3].employee, companies=company).status_code, 400)
        self.assertEqual(self.manage_trust(self.outside.employee, companies=company).status_code, 400)
        head = self.manage_trust(people[3].employee, self.client, self.user, companies=company)
        self.assertEqual(head.status_code, 200)
        head = self.manage_trust(people[0].employee, self.client, self.user, all_companies=True, can_create=True)
        self.assertEqual(head.status_code, 200)
        reader, _ = self.browser(people[0].employee.user_account, people[0])
        grants = reader.get(self.base+"access/").json()["trusted"]
        self.assertEqual(len(grants), 2)
        selected = next(row for row in grants if not row["all_companies"])
        other = Company.objects.create(name="Futura", normalized_name="futura")
        def open_grant(policy):
            return self.call("unlock/", {"trust_id":policy["id"]}, reader).json()["grant"]
        token = open_grant(selected)
        scoped = self.call("catalog/", {"grant":token}, reader).json()
        self.assertEqual([c["id"] for c in scoped["companies"]], company)
        self.assertFalse(any(scoped["permissions"].values()))
        self.assertEqual(self.call("entries/", {"grant":token}, reader).status_code, 403)
        token = open_grant(next(row for row in grants if row["all_companies"]))
        data = {"grant":token, "company":str(other.pk), "kind":"hosting", "label":"Prueba",
                "fields":[{"label":"Nombre","value":"Ficticio"}]}
        pk = self.call("entries/", data, reader).json()["id"]
        self.assertEqual(self.call(f"entries/{pk}/save/", {**data,"revision":1}, reader).status_code, 403)
        self.assertEqual(self.call(f"entries/{pk}/remove/", {**data,"revision":1}, reader).status_code, 403)
        self.assertEqual(self.manage_trust(people[0].employee, self.client, self.user, revoke=True).status_code, 200)
        self.assertEqual(self.call("catalog/", {"grant":token}, reader).status_code, 403)
        self.assertEqual(len(reader.get(self.base+"access/").json()["trusted"]), 1)
        self.assertEqual(self.call("access/trust/", {"employee":str(people[1].employee_id)},reader).status_code,403)

    def test_request_rejection_reapply_and_approved_flags(self):
        user, ordinary = self.it_employee("Solicitante")
        reader, _ = self.browser(user, ordinary)
        response = self.call("access/", {"companies":[str(self.company.pk)],"can_edit":True,"can_create":True}, reader)
        ticket = response.json()["request_id"]
        pending = self.signer.get(self.base+"access/").json()["pending"][0]
        self.assertEqual(pending["companies"], [str(self.company.pk)])
        self.assertTrue(pending["can_edit"])
        self.assertEqual(self.call(f"access/{ticket}/reject/", client=reader).status_code,403)
        self.assertEqual(self.call(f"access/{ticket}/reject/", client=self.signer).status_code,200)
        self.assertEqual(reader.get(self.base+"access/").json()["state"],"rejected")
        self.assertEqual(self.call("unlock/", {"request_id":ticket}, reader).status_code,403)
        ticket = self.call("access/", client=reader).json()["request_id"]
        self.assertEqual(self.approve(ticket, companies=[], new_company="Acceso nuevo",can_edit=False).status_code,200)
        token = self.call("unlock/", {"request_id":ticket}, reader).json()["grant"]
        catalog = self.call("catalog/", {"grant":token}, reader).json()
        self.assertEqual(catalog["new_company"], catalog["companies"][0]["id"])
        self.assertEqual(catalog["permissions"], {"can_create":True,"can_edit":False,"can_delete":False})
        self.assertEqual(self.call("access/trust/", {"code":"000000"}, self.signer).status_code,400)

    def test_cipher_binding_wrong_key_rotation_and_disabled_default(self):
        token = self.unlock()
        pk, _ = self.entry(token)
        other, _ = self.entry(token)
        orig = Credential.objects.get(pk=pk)
        with override_settings(VAULT_KEYS=[Fernet.generate_key()]):
            self.assertEqual(self.call(f"entries/{pk}/open/", {"grant":token}).status_code, 503)
        with override_settings(VAULT_KEYS=[Fernet.generate_key(), self.key]):
            self.assertEqual(self.call(f"entries/{pk}/open/", {"grant":token}).status_code, 200)
        Credential.objects.filter(pk=other).update(encrypted_fields=orig.encrypted_fields)
        self.assertEqual(self.call(f"entries/{other}/open/", {"grant":token}).status_code, 503)
        for options in ({"VAULT_KEYS":[]}, {"VAULT_IT_UNIT_ID":""}):
            with override_settings(**options):
                self.assertEqual(self.call("catalog/", {"grant":token}).status_code, 403)
