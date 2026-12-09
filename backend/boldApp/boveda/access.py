"""Private approvals for the vault. Meet and vault tickets live in separate tables."""
import re
import unicodedata
from uuid import uuid4

from django.conf import settings
from django.db import transaction
from django.db.models import Exists, OuterRef, Q
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.debug import sensitive_post_parameters, sensitive_variables
from rest_framework import serializers
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.parsers import JSONParser
from rest_framework.response import Response

from boldApp.administrativo.services import record_system_event
from boldApp.autenticacion.models import AuthSession
from boldApp.autenticacion.services import consume_step_up_totp
from boldApp.autenticacion.throttles import MFAEnrollmentThrottle, MFAThrottle
from boldApp.workspace.meet_access import WINDOW, authority, current_requests
from boldApp.workspace.meet_history import PrivateView
from .models import Company, VaultGrant
from .security import enabled


def approval_only(assignment):
    return bool(settings.VAULT_KEYS and assignment and assignment.position.unit.is_control_plane
                and not enabled(assignment) and authority(assignment))


def tickets():
    scoped = VaultGrant.companies.through.objects.filter(vaultgrant_id=OuterRef("pk"))
    return current_requests(VaultGrant).filter(request_id__isnull=False).filter(Q(approved_by=None) | Exists(scoped))


def state(request):
    reader = enabled(request.assignment)
    row = tickets().filter(session=request.auth, assignment=request.assignment).first() if reader else None
    can_approve = authority(request.assignment)
    pending = []
    if can_approve and settings.VAULT_IT_UNIT_ID:
        queue = tickets().filter(approved_by=None, assignment__position__unit_id=settings.VAULT_IT_UNIT_ID)
        pending = [{"id": obj.request_id, "name": obj.assignment.employee.full_name,
                    "unit": obj.assignment.position.unit.name} for obj in queue.order_by("expires_at")[:100]]
    status = "locked"
    if row and row.approved_by_id is None:
        status = "pending"
    elif row and not row.digest and authority(row.approved_by):
        status = "approved"
    return {"state": status, "request_id": row.request_id if row else None, "reader": reader,
            "can_approve": can_approve, "pending": pending,
            "company_options": list(Company.objects.values("id", "name")) if pending else [], "expires_at": row.expires_at if row else None}


def audit_access(request, action, row, outcome="success", **metadata):
    record_system_event("vault." + action, request, module_code="vault", unit=request.assignment.position.unit,
                        target_type="vault_access", target_id=row.request_id, outcome=outcome,
                        metadata={"requester_assignment": str(row.assignment_id), **metadata})


class AccessBase(PrivateView):
    parser_classes = [JSONParser]

    def check_permissions(self, request):
        super().check_permissions(request)
        if not (enabled(request.assignment) or approval_only(request.assignment)):
            raise PermissionDenied()
        if not isinstance(request.auth, AuthSession) or (settings.AUTH_MFA_REQUIRED and not request.auth.mfa_verified_at):
            raise PermissionDenied("Completa el MFA de tu sesión.")


class RequestAccess(AccessBase):
    def get(self, request):
        return Response(state(request))

    @transaction.atomic
    def post(self, request):
        if not enabled(request.assignment):
            raise PermissionDenied()
        AuthSession.objects.select_for_update().get(pk=request.auth.pk)
        row = tickets().filter(session=request.auth, assignment=request.assignment).first()
        if row is None or row.digest or (row.approved_by_id and not authority(row.approved_by)):
            VaultGrant.objects.filter(session=request.auth).delete()
            row = VaultGrant.objects.create(session=request.auth, assignment=request.assignment, request_id=uuid4(),
                      expires_at=min(timezone.now() + WINDOW, request.auth.expires_at))
            audit_access(request, "access_requested", row)
        return Response(state(request))

    @transaction.atomic
    def delete(self, request):
        ticket = VaultGrant.objects.select_for_update().filter(session=request.auth,
                    assignment=request.assignment, digest="").first()
        if ticket:
            audit_access(request, "access_cancelled", ticket)
            ticket.delete()
        return Response(status=204)


@method_decorator(sensitive_post_parameters(), name="dispatch")
class ApproveAccess(AccessBase):
    throttle_classes = [MFAThrottle, MFAEnrollmentThrottle]

    @transaction.atomic
    @sensitive_variables()
    def post(self, request, request_id):
        if not authority(request.assignment):
            raise PermissionDenied()
        row = tickets().select_for_update(of=("self",)).filter(request_id=request_id, approved_by=None).first()
        if not row or not enabled(row.assignment):
            raise NotFound("La solicitud ya no está pendiente.")
        data = request.data if isinstance(request.data, dict) else {}
        ids = serializers.ListField(child=serializers.UUIDField()).run_validation(data.get("companies", []))
        new_name = serializers.CharField(max_length=140, allow_blank=True).run_validation(data.get("new_company", ""))
        companies = list(Company.objects.filter(pk__in=set(ids)))
        if len(companies) != len(set(ids)) or not (companies or new_name):
            raise serializers.ValidationError({"detail":"Selecciona al menos una empresa válida."})
        code = data.get("code")
        if not isinstance(code, str) or not re.fullmatch(r"[0-9]{6}", code) or not consume_step_up_totp(request.user, code)[0]:
            audit_access(request, "approval_failed", row, "denied")
            return Response({"detail":"Código inválido o ya utilizado. Prueba con el siguiente código."}, status=400)
        if new_name:
            name = " ".join(unicodedata.normalize("NFC", new_name).split())
            company, created = Company.objects.get_or_create(normalized_name=name.casefold(), defaults={"name": name})
            if not created:
                raise serializers.ValidationError({"detail":"La empresa ya existe. Actualiza las solicitudes y selecciónala en la lista."})
            companies.append(company)
        row.companies.set(companies)
        row.approved_by = request.assignment
        row.expires_at = min(timezone.now() + WINDOW, row.session.expires_at)
        row.save(update_fields=["approved_by", "expires_at"])
        audit_access(request, "access_approved", row, company_ids=[str(company.pk) for company in companies])
        return Response(state(request))
