import secrets
import unicodedata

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
from .access import authority, tickets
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
            row = tickets().filter(session=request.auth, assignment=request.assignment, approved_by__isnull=False,
                                   digest=digest(token)).first() if isinstance(token, str) and len(token) == 43 else None
            if not row or not authority(row.approved_by):
                raise PermissionDenied("Desbloquea el gestor para continuar.")
            self.companies = row.companies.all()
            self.entries = Credential.objects.filter(company__in=self.companies)

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        response["Cache-Control"] = "private, no-store"
        return response


class Unlock(VaultView):
    requires_grant = False

    @transaction.atomic
    @sensitive_variables()
    def post(self, request):
        cipher()
        request_id = serializers.UUIDField().run_validation(request.data.get("request_id"))
        row = tickets().select_for_update(of=("self",)).filter(session=request.auth, assignment=request.assignment,
                      request_id=request_id, approved_by__isnull=False, digest="").first()
        if not row or not authority(row.approved_by):
            raise PermissionDenied("Se requiere la aprobación MFA de esta solicitud.")
        token = secrets.token_urlsafe(32)
        row.digest = digest(token)
        row.save(update_fields=["digest"])
        audit(request, "unlocked")
        return Response({"grant": token, "expires_at": row.expires_at, "server_time": timezone.now()})


class Lock(VaultView):
    def post(self, request):
        VaultGrant.objects.filter(session=request.auth, digest=digest(request.data["grant"])).delete()
        return Response(status=204)


class Catalog(VaultView):
    def post(self, request):
        return Response({"companies": list(self.companies.values("id", "name")),
                         "kinds": dict(Credential.Kind.choices),
                         "entries": [metadata(row) for row in self.entries.defer("encrypted_fields")]})


class Companies(VaultView):
    @transaction.atomic
    def post(self, request):
        name = serializers.CharField(max_length=140).run_validation(request.data.get("name"))
        name = " ".join(unicodedata.normalize("NFC", name).split())
        row, created = Company.objects.get_or_create(normalized_name=name.casefold(), defaults={"name": name})
        if created:
            audit(request, "company_created")
        return Response(status=204)


def apply_fields(request, row, companies):
    form = EntryInput(data=request.data)
    form.is_valid(raise_exception=True)
    values = form.validated_data
    row.company = get_object_or_404(companies, pk=values["company"])
    row.kind = values["kind"]
    row.label = values["label"]
    row.encrypted_fields = encrypt(row, values["fields"])
    row.save()


class Create(VaultView):
    @transaction.atomic
    def post(self, request):
        row = Credential()
        apply_fields(request, row, self.companies)
        audit(request, "created", row)
        return Response(metadata(row), status=201)


class Open(VaultView):
    def post(self, request, pk):
        row = get_object_or_404(self.entries, pk=pk)
        fields = decrypt(row)
        audit(request, "opened", row)
        return Response({**metadata(row), "fields": fields})


def current_revision(request, row):
    revision = serializers.IntegerField(min_value=1).run_validation(request.data.get("revision"))
    return revision == row.revision


class Update(VaultView):
    @transaction.atomic
    def post(self, request, pk):
        row = get_object_or_404(self.entries.select_for_update(), pk=pk)
        if not current_revision(request, row):
            return Response({"detail": "Otro empleado modificó la ficha. Vuelve a abrirla."}, status=409)
        row.revision += 1
        apply_fields(request, row, self.companies)
        audit(request, "updated", row)
        return Response(metadata(row))


class Remove(VaultView):
    @transaction.atomic
    def post(self, request, pk):
        row = get_object_or_404(self.entries.select_for_update(), pk=pk)
        if not current_revision(request, row):
            return Response({"detail": "La ficha cambió. Revisa la versión actual."}, status=409)
        audit(request, "removed", row)
        row.delete()
        return Response(status=204)
