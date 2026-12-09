from datetime import timedelta
from uuid import uuid4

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
from .models import Credential, VaultGrant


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
        self.key = Fernet.generate_key()
        config = override_settings(VAULT_IT_UNIT_ID=str(self.it.position.unit_id), VAULT_KEYS=[self.key],
                                   AUTH_ENCRYPTION_KEY=uuid4().hex)
        config.enable()
        self.addCleanup(config.disable)

    def call(self, path, body=None, client=None):
        response = (client or self.client).post(self.base + path, body or {}, format="json")
        self.assertIn("no-store", response["Cache-Control"])
        return response

    def unlock(self):
        response = self.call("unlock/", {"method":"password", "proof":self.password})
        self.assertEqual(response.status_code, 200)
        return response.json()["grant"]

    def entry(self, grant):
        company = self.call("companies/", {"grant":grant, "name":"Empresa de prueba"}).json()["id"]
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
            self.assertEqual((record.metadata, record.changes), ({}, {}))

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
        self.assertEqual(self.call("unlock/", {"method":"password","proof":self.password}, boss).status_code, 403)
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
        secret = generate_totp_secret()
        AuthMFAMethod.objects.create(user_account=self.user, method_type="totp", is_active=True, secret_encrypted=encrypt_secret(secret))
        proof = {"method":"totp", "proof":totp_code(secret)}
        token = self.call("unlock/", proof).json()["grant"]
        self.assertEqual(self.call("unlock/", proof).status_code, 400)
        self.assertEqual(self.call("lock/", {"grant":token}).status_code, 204)
        self.assertEqual(self.call("catalog/", {"grant":token}).status_code, 403)
        token = self.unlock()
        VaultGrant.objects.update(expires_at=timezone.now()-timedelta(seconds=1))
        self.assertEqual(self.call("catalog/", {"grant":token}).status_code, 403)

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
