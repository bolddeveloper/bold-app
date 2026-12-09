import re
import secrets
import unicodedata
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.debug import sensitive_post_parameters, sensitive_variables
from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import JSONParser
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.views import APIView

from boldApp.administrativo.services import record_system_event
from boldApp.autenticacion.authentication import CookieSessionAuthentication
from boldApp.autenticacion.models import AuthSession
from boldApp.autenticacion.throttles import MFAEnrollmentThrottle, MFAThrottle
from boldApp.autenticacion.services import consume_step_up_totp
from boldApp.core.permissions import HasActiveAssignment
from .models import Company, Credential, VaultGrant
from .security import cipher, decrypt, digest, enabled, encrypt


class SecretField(serializers.Serializer):
    label = serializers.CharField(max_length=80)
    value = serializers.CharField(max_length=8192, trim_whitespace=False)


class EntryInput(serializers.Serializer):
    company = serializers.UUIDField()
    kind = serializers.ChoiceField(choices=Credential.Kind.choices)
    label = serializers.CharField(max_length=120)
    fields = SecretField(many=True, allow_empty=False, max_length=24)


def metadata(row):
    return {"id": row.pk, "company": row.company_id, "kind": row.kind, "label": row.label,
            "revision": row.revision, "updated_at": row.updated_at}


def audit(request, action, row=None, outcome="success"):
    record_system_event("vault." + action, request, module_code="vault", unit=request.assignment.position.unit,
                        target_type="credential" if row else "", target_id=row.pk if row else None, outcome=outcome)


@method_decorator(sensitive_post_parameters(), name="dispatch")
class VaultView(APIView):
    authentication_classes = [CookieSessionAuthentication]
    permission_classes = [HasActiveAssignment]
    parser_classes = [JSONParser]
    renderer_classes = [JSONRenderer]
    requires_grant = True

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not enabled(request.assignment) or not isinstance(request.auth, AuthSession):
            raise PermissionDenied("Se requiere una asignación activa de IT.")
        if settings.AUTH_MFA_REQUIRED and not request.auth.mfa_verified_at:
            raise PermissionDenied("Completa el MFA de tu sesión.")
        if not isinstance(request.data, dict):
            raise serializers.ValidationError("Se esperaba un formulario.")
        if self.requires_grant:
            token = request.data.get("grant")
            if not isinstance(token, str) or len(token) != 43 or not VaultGrant.objects.filter(
                session=request.auth, assignment=request.assignment, expires_at__gt=timezone.now(),
                digest=digest(token),
            ).exists():
                raise PermissionDenied("Desbloquea el gestor para continuar.")

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        response["Cache-Control"] = "private, no-store"
        return response


class Unlock(VaultView):
    throttle_classes = [MFAThrottle, MFAEnrollmentThrottle]
    requires_grant = False

    @transaction.atomic
    @sensitive_variables()
    def post(self, request):
        cipher()  # Fail before accepting a proof if storage cannot be used.
        method, proof = request.data.get("method"), request.data.get("proof")
        valid = False
        if isinstance(proof, str) and 0 < len(proof) <= 1024:
            if method == "password":
                valid = request.user.check_password(proof)
            elif method == "totp" and re.fullmatch(r"[0-9]{6}", proof):
                valid, _ = consume_step_up_totp(request.user, proof)
        if not valid:
            audit(request, "unlock_failed", outcome="denied")
            return Response({"detail": "No se pudo verificar tu identidad."}, status=400)
        token = secrets.token_urlsafe(32)
        expires = min(timezone.now() + timedelta(minutes=5), request.auth.expires_at)
        VaultGrant.objects.update_or_create(session=request.auth, defaults={
            "assignment": request.assignment, "expires_at": expires, "digest": digest(token)})
        audit(request, "unlocked")
        return Response({"grant": token, "expires_at": expires})


class Lock(VaultView):
    def post(self, request):
        VaultGrant.objects.filter(session=request.auth, digest=digest(request.data["grant"])).delete()
        return Response(status=204)


class Catalog(VaultView):
    def post(self, request):
        return Response({"companies": list(Company.objects.values("id", "name")),
                         "kinds": dict(Credential.Kind.choices),
                         "entries": [metadata(row) for row in Credential.objects.defer("encrypted_fields")]})


class Companies(VaultView):
    @transaction.atomic
    def post(self, request):
        name = serializers.CharField(max_length=140).run_validation(request.data.get("name"))
        name = " ".join(unicodedata.normalize("NFC", name).split())
        row, created = Company.objects.get_or_create(normalized_name=name.casefold(), defaults={"name": name})
        if created:
            audit(request, "company_created")
        return Response({"id": row.pk, "name": row.name}, status=201 if created else 200)


def apply_fields(request, row):
    form = EntryInput(data=request.data)
    form.is_valid(raise_exception=True)
    values = form.validated_data
    row.company = get_object_or_404(Company, pk=values["company"])
    row.kind = values["kind"]
    row.label = values["label"]
    row.encrypted_fields = encrypt(row, values["fields"])
    row.save()


class Create(VaultView):
    @transaction.atomic
    def post(self, request):
        row = Credential()
        apply_fields(request, row)
        audit(request, "created", row)
        return Response(metadata(row), status=201)


class Open(VaultView):
    def post(self, request, pk):
        row = get_object_or_404(Credential, pk=pk)
        fields = decrypt(row)
        audit(request, "opened", row)
        return Response({**metadata(row), "fields": fields})


def current_revision(request, row):
    revision = serializers.IntegerField(min_value=1).run_validation(request.data.get("revision"))
    return revision == row.revision


class Update(VaultView):
    @transaction.atomic
    def post(self, request, pk):
        row = get_object_or_404(Credential.objects.select_for_update(), pk=pk)
        if not current_revision(request, row):
            return Response({"detail": "Otro empleado modificó la ficha. Vuelve a abrirla."}, status=409)
        row.revision += 1
        apply_fields(request, row)
        audit(request, "updated", row)
        return Response(metadata(row))


class Remove(VaultView):
    @transaction.atomic
    def post(self, request, pk):
        row = get_object_or_404(Credential.objects.select_for_update(), pk=pk)
        if not current_revision(request, row):
            return Response({"detail": "La ficha cambió. Revisa la versión actual."}, status=409)
        audit(request, "removed", row)
        row.delete()
        return Response(status=204)
