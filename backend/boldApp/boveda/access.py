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
from boldApp.core.models import Employee
from boldApp.workspace.models import MeetAuthorities
from .models import Company, VaultGrant, VaultTrust
from .security import enabled


def approval_only(assignment):
    return bool(settings.VAULT_KEYS and assignment and assignment.position.unit.is_control_plane
                and not enabled(assignment) and authority(assignment))


def can_request(assignment):
    return enabled(assignment) or approval_only(assignment)


def tickets():
    scoped = VaultGrant.companies.through.objects.filter(vaultgrant_id=OuterRef("pk"))
    return current_requests(VaultGrant).filter(request_id__isnull=False).filter(Q(approved_by=None) | Exists(scoped) | Q(trust__isnull=False))


def trusted_for(assignment):
    if not enabled(assignment):
        return []
    return [grant for grant in VaultTrust.objects.filter(employee=assignment.employee)
            .select_related("granted_by__employee__user_account", "granted_by__position__unit")
            if authority(grant.granted_by)]


def grant_policy(row):
    policy = row.trust if row.trust_id else row
    companies = Company.objects.all() if row.trust_id and policy.all_companies else policy.companies.all()
    return policy, companies


def flags(data):
    return {key: serializers.BooleanField().run_validation(data.get(key, False)) for key in ("can_edit", "can_create")}


def chosen_companies(data):
    ids = serializers.ListField(child=serializers.UUIDField()).run_validation(data.get("companies", []))
    companies = list(Company.objects.filter(pk__in=set(ids)))
    if len(companies) != len(set(ids)):
        raise serializers.ValidationError({"detail": "Una empresa seleccionada ya no está disponible."})
    return companies


def require_code(request):
    code = request.data.get("code")
    if not isinstance(code, str) or not re.fullmatch(r"[0-9]{6}", code) or not consume_step_up_totp(request.user, code)[0]:
        raise serializers.ValidationError({"detail": "Código inválido o ya utilizado. Prueba con el siguiente código."})


def trust_info(grant):
    return {"id": grant.pk, "employee": grant.employee_id, "name": grant.employee.full_name,
            "approver": grant.granted_by.employee.full_name, "all_companies": grant.all_companies,
            "companies": list(grant.companies.values_list("pk", flat=True)), **grant.permissions()}


def state(request):
    reader = can_request(request.assignment)
    row = tickets().filter(session=request.auth, assignment=request.assignment).first() if reader else None
    can_approve = authority(request.assignment)
    pending = []
    if can_approve and settings.VAULT_IT_UNIT_ID:
        queue = tickets().filter(rejected=False, approved_by=None).filter(
            Q(assignment__position__unit_id=settings.VAULT_IT_UNIT_ID) |
            Q(assignment__position__unit__is_control_plane=True)
        ).select_related("assignment__employee__user_account").prefetch_related("requested_companies")
        queue = [obj for obj in queue.order_by("expires_at")[:100] if can_request(obj.assignment)]
        pending = [{"id": obj.request_id, "name": obj.assignment.employee.full_name,
                    "unit": obj.assignment.position.unit.name, "companies": [company.pk for company in obj.requested_companies.all()],
                    **obj.requested_permissions} for obj in queue]
    status = "locked"
    if row and row.rejected:
        status = "rejected"
    elif row and row.approved_by_id is None:
        status = "pending"
    elif row and not row.digest and authority(row.approved_by):
        status = "approved"
    return {"state": status, "request_id": row.request_id if row else None, "reader": reader,
            "can_approve": can_approve, "pending": pending,
            "company_options": list(Company.objects.values("id", "name")),
            "trusted": [trust_info(g) for g in trusted_for(request.assignment)],
            "managed": [trust_info(g) for g in VaultTrust.objects.filter(granted_by__employee=request.assignment.employee)
                        .select_related("employee", "granted_by__employee")] if can_approve else [],
            "candidates": list(Employee.objects.filter(is_active=True, user_account__is_active=True,
                position_assignments__is_active=True, position_assignments__released_at__isnull=True,
                position_assignments__position__unit_id=settings.VAULT_IT_UNIT_ID).distinct().values("id","full_name")) if can_approve else [], "expires_at": row.expires_at if row else None}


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
        if not can_request(request.assignment):
            raise PermissionDenied()
        AuthSession.objects.select_for_update().get(pk=request.auth.pk)
        row = tickets().filter(session=request.auth, assignment=request.assignment).first()
        if row is None or row.digest or row.rejected or (row.approved_by_id and not authority(row.approved_by)):
            VaultGrant.objects.filter(session=request.auth).delete()
            row = VaultGrant.objects.create(session=request.auth, assignment=request.assignment, request_id=uuid4(),
                      expires_at=min(timezone.now() + WINDOW, request.auth.expires_at))
            row.requested_companies.set(chosen_companies(request.data))
            row.requested_permissions = flags(request.data)
            row.save(update_fields=["requested_permissions"])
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
class RejectAccess(AccessBase):
    @transaction.atomic
    def post(self, request, request_id):
        if not authority(request.assignment):
            raise PermissionDenied()
        row = tickets().select_for_update(of=("self",)).filter(request_id=request_id, approved_by=None, rejected=False).first()
        if not row:
            raise NotFound("La solicitud ya no está pendiente.")
        row.rejected = True
        row.save(update_fields=["rejected"])
        audit_access(request, "access_rejected", row)
        return Response(state(request))


@method_decorator(sensitive_post_parameters(), name="dispatch")
class ManageTrust(AccessBase):
    throttle_classes = [MFAThrottle, MFAEnrollmentThrottle]

    @transaction.atomic
    @sensitive_variables()
    def post(self, request):
        # Serialize both managers and all their assignments against the existing authority registry.
        if not authority(request.assignment):
            raise PermissionDenied()
        MeetAuthorities.objects.select_for_update().get(pk=1)
        if not authority(request.assignment):
            raise PermissionDenied()
        employee_id = serializers.UUIDField().run_validation(request.data.get("employee"))
        mine = VaultTrust.objects.filter(granted_by__employee=request.assignment.employee)
        existing = mine.filter(employee_id=employee_id).first()
        require_code(request)
        if request.data.get("revoke") is True:
            if not existing:
                raise NotFound()
            existing.delete()
            action = "trust_revoked"
            metadata = {}
        else:
            eligible = Employee.objects.filter(pk=employee_id, is_active=True, user_account__is_active=True,
                position_assignments__is_active=True, position_assignments__released_at__isnull=True,
                position_assignments__position__unit_id=settings.VAULT_IT_UNIT_ID).exists()
            if not eligible or (not existing and mine.count() >= 3):
                raise serializers.ValidationError({"detail": "Selecciona un empleado activo de IT. Cada aprobador dispone de tres plazas."})
            all_companies = serializers.BooleanField().run_validation(request.data.get("all_companies", False))
            companies = chosen_companies(request.data)
            if not all_companies and not companies:
                raise serializers.ValidationError({"detail": "Selecciona al menos una empresa o todas las empresas."})
            grant = existing or VaultTrust(employee_id=employee_id)
            grant.granted_by = request.assignment
            grant.all_companies = all_companies
            permissions = flags(request.data)
            for field, value in permissions.items():
                setattr(grant, field, value)
            grant.save()
            grant.companies.set([] if all_companies else companies)
            VaultGrant.objects.filter(trust=grant).delete()
            action = "trust_saved"
            metadata = {**permissions, "all_companies": all_companies, "companies": [str(c.pk) for c in companies]}
        record_system_event("vault." + action, request, module_code="vault", target_type="employee",
                            target_id=employee_id, metadata=metadata)
        return Response(state(request))


@method_decorator(sensitive_post_parameters(), name="dispatch")
class ApproveAccess(AccessBase):
    throttle_classes = [MFAThrottle, MFAEnrollmentThrottle]

    @transaction.atomic
    @sensitive_variables()
    def post(self, request, request_id):
        if not authority(request.assignment):
            raise PermissionDenied()
        row = tickets().select_for_update(of=("self",)).filter(request_id=request_id, approved_by=None, rejected=False).first()
        if not row or not can_request(row.assignment):
            raise NotFound("La solicitud ya no está pendiente.")
        data = request.data if isinstance(request.data, dict) else {}
        companies = chosen_companies(data)
        new_name = serializers.CharField(max_length=140, allow_blank=True).run_validation(data.get("new_company", ""))
        if not (companies or new_name):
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
            row.new_company = company
        row.companies.set(companies)
        row.approved_by = request.assignment
        row.expires_at = min(timezone.now() + WINDOW, row.session.expires_at)
        for key, value in flags(data).items():
            setattr(row, key, value)
        row.save(update_fields=["approved_by", "expires_at", "new_company", "can_edit", "can_create"])
        audit_access(request, "access_approved", row, company_ids=[str(company.pk) for company in companies], **row.permissions())
        return Response(state(request))
