from datetime import timedelta
from hashlib import sha256

from django.conf import settings
from django.db.models.deletion import ProtectedError
from django.db import IntegrityError, transaction
from django.db.models import Count, Q
from django.utils import timezone
from django.utils.dateparse import parse_date, parse_datetime
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from boldApp.autenticacion.models import AuthChallenge, AuthEvent, AuthSession
from boldApp.autenticacion.services import create_challenge, record_event, revoke_all_sessions, revoke_session, send_account_invitation, send_password_reset
from boldApp.core.models import AccessGrant, Employee, GrantAuthority, JobRole, OrganizationalUnit, PermissionAuditLog, Position, PositionAssignment, UserAccount

from .models import AdministrativeAction, OffboardingCase, OrganizationCatalogOption, SystemAuditEvent
from .permissions import HasRecentOperatorMFA, IsAdministrationOperator, HasRecentOwnerMFA
from boldApp.core.control_plane_roles import assert_employee_manageable, assert_role_manageable, assert_position_manageable
from .registry import administrative_modules
from .serializers import (
    AdminEmployeeCreateSerializer,
    AdminEmployeeSerializer,
    AdminEmployeeUpdateSerializer,
    AdminTemporaryPasswordSerializer,
    AdminSessionSerializer,
    AdministrativeActionSerializer,
    AdministrativeReasonSerializer,
    AssignmentCreateSerializer,
    AssignmentReleaseSerializer,
    PositionHandoverSerializer,
    OffboardingCaseSerializer,
    OffboardingExecuteSerializer,
    JobRoleAdminSerializer,
    LevelDeleteSerializer,
    OrganizationalUnitAdminSerializer,
    OrganizationCatalogOptionSerializer,
    PositionAdminSerializer,
    SystemAuditEventSerializer,
)
from .services import complete_administrative_action, create_administrative_action, fail_administrative_action, record_system_event


SENSITIVE_EMPLOYEE_ACTIONS = {"assign_position", "release_position", "position_handover", "revoke_sessions", "reset_mfa", "send_password_reset", "set_temporary_password", "deactivate_account", "reactivate_account", "offboard"}

DEFAULT_DASHBOARD_LAYOUT = [
    {"type": "metric", "metrics": ["organization.employees_active"], "visualization": "circle"},
    {"type": "metric", "metrics": ["organization.accounts_active"], "visualization": "bar"},
    {"type": "metric", "metrics": ["security.active_sessions"], "visualization": "circle"},
    {"type": "metric", "metrics": ["security.mfa_enabled_accounts"], "visualization": "bar"},
    {"type": "modules", "visualization": "bar"},
    {"type": "activity"},
]


def _dashboard_metric_ids(modules):
    fixed = {
        "organization.employees_total", "organization.employees_active", "organization.accounts_active",
        "organization.accounts_inactive", "organization.accounts_pending_invitation", "organization.organizational_units",
        "organization.active_assignments", "security.active_sessions", "security.mfa_enabled_accounts",
        "security.failed_logins_24h", "security.password_resets_24h",
    }
    return fixed | {f"module.{module['code']}.{key}" for module in modules for key in module["metrics"]}


def _validate_dashboard_layout(value, modules):
    if not isinstance(value, list) or not 1 <= len(value) <= 8:
        raise ValidationError({"widgets": "El tablero debe contener entre 1 y 8 widgets."})
    allowed_metrics = _dashboard_metric_ids(modules)
    normalized, special_types = [], set()
    module_metrics = [f"module.{module['code']}.{key}" for module in modules for key in module["metrics"]]
    for widget in value:
        if not isinstance(widget, dict) or widget.get("type") not in {"metric", "modules", "activity"}:
            raise ValidationError({"widgets": "El tablero contiene un tipo de widget desconocido."})
        kind = widget["type"]
        if kind in {"metric", "modules"}:
            metrics = widget.get("metrics")
            if metrics is None and widget.get("metric"):
                metrics = [widget["metric"]]
            if metrics is None and kind == "modules":
                metrics = module_metrics
            visualization = widget.get("visualization", "bar" if kind == "modules" else None)
            permitted = allowed_metrics if kind == "metric" else set(module_metrics)
            if not isinstance(metrics, list) or not metrics or len(metrics) != len(set(metrics)) or any(metric not in permitted for metric in metrics) or visualization not in {"circle", "bar"}:
                raise ValidationError({"widgets": "La métrica o visualización seleccionada no es válida."})
            clean = {"type": kind, "metrics": metrics, "visualization": visualization}
        else:
            clean = {"type": kind}
        if kind in {"modules", "activity"} and kind in special_types:
            raise ValidationError({"widgets": "No se permiten widgets duplicados."})
        if kind in {"modules", "activity"}:
            special_types.add(kind)
        normalized.append(clean)
    return normalized


def _active_assignments(employee):
    return employee.position_assignments.filter(is_active=True, released_at__isnull=True).select_related("position__unit", "position__job_role")


def _position_is_owner_protected(position):
    return position.assignments.filter(
        is_active=True,
        released_at__isnull=True,
        employee__user_account__is_superuser=True,
    ).exists()


def _responsibility_snapshot(employee):
    modules = [provider.offboarding_preview(employee) for provider in administrative_modules.providers()]
    return {
        "employee_id": str(employee.id),
        "captured_at": timezone.now().isoformat(),
        "active_assignments": [
            {"id": str(row.id), "unit_id": str(row.position.unit_id), "unit_name": row.position.unit.name, "role": row.position.job_role.title}
            for row in _active_assignments(employee)
        ],
        "active_sessions": AuthSession.objects.filter(user_account__employee=employee, revoked_at__isnull=True).count(),
        "modules": modules,
    }


def _handover_summary(source, *, lock=False):
    from boldApp.tareas.position_transfer import assignment_work

    remaining = _active_assignments(source.employee).exclude(pk=source.pk).count()
    position = source.position
    revision = sha256(f"{source.pk}:{position.pk}:{position.job_role_id}:{position.unit_id}:{remaining}".encode())
    counts = {}
    for kind, records in assignment_work(source, handover=True).items():
        if lock:
            records = records.select_for_update(of=("self",))
        keys = list(records.order_by("pk").values_list("pk", flat=True))
        counts[kind] = len(keys)
        revision.update(f"{kind}:{keys}".encode())
    return {"counts": counts, "remaining": remaining, "revision": revision.hexdigest()}


def _check_handover(request, source):
    assert_employee_manageable(request, source.employee)
    assert_position_manageable(request, source.position)
    if _position_is_owner_protected(source.position):
        raise PermissionDenied("La plaza del propietario está protegida.")
    if not source.position.is_open:
        raise ValidationError({"detail": "Abre la plaza antes de cambiar su titular."})
    if not source.employee.is_active or not source.is_active or source.released_at:
        raise ValidationError({"detail": "La asignación ya no está activa. Actualiza la ficha."})
    if (AccessGrant.objects.filter(grantee_assignment=source, status=AccessGrant.STATUS_ACTIVE, revoked_at=None).exists()
            or GrantAuthority.objects.filter(assignment=source, is_active=True, revoked_at=None).exists()):
        raise ValidationError({"detail": "Revisa y revoca primero los permisos y delegaciones activos de esta plaza."})


def _assignment_blockers(employee, assignment):
    active_assignment_count = _active_assignments(employee).count()
    assignment_id = str(assignment.id)
    resources = []
    for module in _responsibility_snapshot(employee)["modules"]:
        for resource in module.get("resources", []):
            source = resource.get("source_assignment")
            if str(source or "") == assignment_id or (not source and active_assignment_count == 1):
                resources.append({
                    "module": module.get("module"),
                    "resource_type": resource.get("resource_type"),
                    "resource_id": resource.get("resource_id"),
                    "label": resource.get("label"),
                })
    from boldApp.tareas.models import TaskFollower, TaskPhase
    collaborations = TaskFollower.objects.filter(assignment=assignment, task__deleted_at__isnull=True).count()
    phases = TaskPhase.objects.filter(Q(lead=assignment) | Q(responsible=assignment),
                                     archived_at__isnull=True).exclude(status__in=["completed", "skipped"]).distinct().count()
    access_grants = AccessGrant.objects.filter(
        grantee_assignment=assignment,
        status=AccessGrant.STATUS_ACTIVE,
        revoked_at__isnull=True,
    ).count()
    grant_authorities = GrantAuthority.objects.filter(
        assignment=assignment,
        is_active=True,
        revoked_at__isnull=True,
    ).count()
    return {
        "resources": resources,
        "collaborations": collaborations,
        "phases": phases,
        "access_grants": access_grants,
        "grant_authorities": grant_authorities,
    }


class AdminSessionPagination(PageNumberPagination):
    page_size = 8
    page_size_query_param = "page_size"
    max_page_size = 25


def _filter_sessions(queryset, request):
    date_from_raw = request.query_params.get("date_from", "").strip()
    date_to_raw = request.query_params.get("date_to", "").strip()
    date_from = parse_datetime(date_from_raw) if date_from_raw else None
    date_to = parse_datetime(date_to_raw) if date_to_raw else None
    if date_from_raw and not date_from:
        raise ValidationError({"date_from": "La fecha y hora inicial no son válidas."})
    if date_to_raw and not date_to:
        raise ValidationError({"date_to": "La fecha y hora final no son válidas."})
    if date_from and timezone.is_naive(date_from):
        date_from = timezone.make_aware(date_from)
    if date_to and timezone.is_naive(date_to):
        date_to = timezone.make_aware(date_to)
    if date_from and date_to and date_from > date_to:
        raise ValidationError({"date_to": "La fecha final debe ser posterior a la inicial."})
    if date_from:
        queryset = queryset.filter(last_used_at__gte=date_from)
    if date_to:
        queryset = queryset.filter(last_used_at__lte=date_to)
    return queryset.order_by("-last_used_at", "-created_at")


class DashboardView(APIView):
    permission_classes = [IsAdministrationOperator]

    def _modules(self, request):
        return [provider.dashboard(request) for provider in administrative_modules.providers()]

    def get(self, request):
        now = timezone.now()
        modules = self._modules(request)
        default_layout = _validate_dashboard_layout(DEFAULT_DASHBOARD_LAYOUT, modules)
        activity = []
        for provider in administrative_modules.providers():
            activity.extend(provider.activity(request, limit=10))
        activity.sort(key=lambda item: item["occurred_at"], reverse=True)
        accounts = UserAccount.objects.all()
        saved_layout = request.user.administration_dashboard_layout
        try:
            layout = _validate_dashboard_layout(saved_layout, modules) if saved_layout else default_layout
        except ValidationError:
            layout = default_layout
        return Response({
            "generated_at": now,
            "features": {
                "temporary_password_provisioning": getattr(settings, "ADMIN_TEMPORARY_PASSWORD_ENABLED", False),
            },
            "layout": layout,
            "organization": {
                "employees_total": Employee.objects.count(),
                "employees_active": Employee.objects.filter(is_active=True).count(),
                "accounts_active": accounts.filter(is_active=True).count(),
                "accounts_inactive": accounts.filter(is_active=False).count(),
                "accounts_pending_invitation": sum(1 for account in accounts.only("password") if not account.has_usable_password()),
                "organizational_units": OrganizationalUnit.objects.count(),
                "active_assignments": PositionAssignment.objects.filter(is_active=True, released_at__isnull=True).count(),
            },
            "security": {
                "active_sessions": AuthSession.objects.filter(revoked_at__isnull=True, expires_at__gt=now).count(),
                "mfa_enabled_accounts": accounts.filter(mfa_methods__is_active=True).distinct().count(),
                "failed_logins_24h": AuthEvent.objects.filter(event_type__in=["login.password_failed", "login.mfa_failed"], occurred_at__gte=now - timedelta(hours=24)).count(),
                "password_resets_24h": AuthEvent.objects.filter(event_type="password.reset_completed", occurred_at__gte=now - timedelta(hours=24)).count(),
            },
            "modules": modules,
            "recent_activity": activity[:20],
        })

    def put(self, request):
        modules = self._modules(request)
        layout = _validate_dashboard_layout(request.data.get("widgets"), modules)
        request.user.administration_dashboard_layout = layout
        request.user.save(update_fields=["administration_dashboard_layout", "updated_at"])
        return Response({"layout": layout})


class AdminEmployeeViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAdministrationOperator]
    serializer_class = AdminEmployeeSerializer
    queryset = Employee.objects.select_related("user_account").prefetch_related(
        "user_account__mfa_methods", "user_account__auth_sessions", "position_assignments__position__unit", "position_assignments__position__job_role"
    )

    def get_permissions(self):
        uses_temporary_password = self.action == "create" and bool(self.request.data.get("temporary_password"))
        changes_email = self.action == "partial_update" and "email" in self.request.data
        permission = HasRecentOperatorMFA if self.action in SENSITIVE_EMPLOYEE_ACTIONS or uses_temporary_password or changes_email else IsAdministrationOperator
        return [permission()]

    def get_queryset(self):
        queryset = super().get_queryset()
        query = self.request.query_params.get("search", "").strip()
        if query:
            queryset = queryset.filter(Q(full_name__icontains=query) | Q(user_account__email__icontains=query))
        active = self.request.query_params.get("active")
        if active in {"true", "false"}:
            queryset = queryset.filter(is_active=active == "true")
        unit = self.request.query_params.get("unit")
        if unit:
            queryset = queryset.filter(position_assignments__position__unit_id=unit, position_assignments__is_active=True).distinct()
        return queryset

    def create(self, request, *args, **kwargs):
        serializer = AdminEmployeeCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        if data.get("position"):
            assert_position_manageable(request, data["position"])
        temporary_password = data.get("temporary_password")
        credential_mode = "temporary_password" if temporary_password else "email_invitation"
        with transaction.atomic():
            employee = Employee.objects.create(full_name=data["full_name"].strip())
            account = UserAccount.objects.create_user(
                email=data["email"],
                employee=employee,
                password=temporary_password,
                is_active=True,
                must_change_password=bool(temporary_password),
            )
            if data.get("position"):
                PositionAssignment.objects.create(employee=employee, position=data["position"])
            if not temporary_password:
                raw, _ = create_challenge(account, AuthChallenge.PURPOSE_INVITATION, request, ttl=getattr(settings, "AUTH_INVITATION_TTL_SECONDS", 259200))
                transaction.on_commit(lambda: send_account_invitation(account, raw))
            admin_action = create_administrative_action(
                request,
                "employee_created",
                "Creación de empleado con credencial temporal" if temporary_password else "Creación e invitación de empleado",
                employee,
                account,
                {"credential_mode": credential_mode},
            )
            complete_administrative_action(
                admin_action,
                request,
                changes={"employee": {"after": {
                    "full_name": employee.full_name,
                    "email": account.email,
                    "credential_mode": credential_mode,
                }}},
            )
        response_data = AdminEmployeeSerializer(employee).data
        response_data["credential_mode"] = credential_mode
        return Response(response_data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        employee_id = self.get_object().id
        try:
            with transaction.atomic():
                # PostgreSQL no permite FOR UPDATE sobre el lado nullable del
                # OUTER JOIN que genera select_related("user_account"). Las
                # dos filas se bloquean por separado y en un orden estable.
                employee = Employee.objects.select_for_update().get(pk=employee_id)
                account = UserAccount.objects.select_for_update().filter(employee=employee).first()
                serializer = AdminEmployeeUpdateSerializer(
                    employee,
                    data=request.data,
                    partial=True,
                    context={"account": account},
                )
                serializer.is_valid(raise_exception=True)
                reason = serializer.validated_data["reason"]
                before, after = {}, {}

                if "full_name" in serializer.validated_data:
                    before["full_name"] = employee.full_name
                requested_email = serializer.validated_data.get("email")
                email_changed = bool(account and requested_email and requested_email != account.email)
                if email_changed:
                    before["email"] = account.email
                    before["email_verified"] = bool(account.email_verified_at)

                serializer.save()
                if "full_name" in serializer.validated_data:
                    after["full_name"] = employee.full_name

                revoked_sessions = 0
                invalidated_challenges = 0
                if email_changed:
                    account.email = requested_email
                    account.email_verified_at = None
                    account.credentials_version += 1
                    account.save(update_fields=["email", "email_verified_at", "credentials_version", "updated_at"])
                    now = timezone.now()
                    invalidated_challenges = AuthChallenge.objects.filter(
                        user_account=account,
                        consumed_at__isnull=True,
                        invalidated_at__isnull=True,
                    ).update(invalidated_at=now)
                    revoked_sessions = revoke_all_sessions(account, "administrative_email_change", request.user)
                    after["email"] = account.email
                    after["email_verified"] = False

                admin_action = create_administrative_action(
                    request,
                    "employee_updated",
                    reason,
                    employee,
                    account,
                    {"email_changed": email_changed},
                )
                complete_administrative_action(
                    admin_action,
                    request,
                    changes={"before": before, "after": after},
                    metadata={
                        "revoked_sessions": revoked_sessions,
                        "invalidated_challenges": invalidated_challenges,
                    },
                )
        except IntegrityError as error:
            raise ValidationError({"email": "Ya existe una cuenta con este correo."}) from error

        employee = self.get_queryset().get(pk=employee_id)
        return Response(AdminEmployeeSerializer(employee).data)

    @action(detail=True, methods=["post"], url_path="resend-invitation")
    def resend_invitation(self, request, pk=None):
        employee = self.get_object()
        account = getattr(employee, "user_account", None)
        if not account:
            return Response({"detail": "El empleado no tiene cuenta."}, status=status.HTTP_400_BAD_REQUEST)
        raw, _ = create_challenge(account, AuthChallenge.PURPOSE_INVITATION, request, ttl=getattr(settings, "AUTH_INVITATION_TTL_SECONDS", 259200))
        send_account_invitation(account, raw)
        admin_action = create_administrative_action(request, "invitation_resent", "Reenvío de invitación", employee, account)
        complete_administrative_action(admin_action, request)
        return Response({"detail": "Invitación enviada."})

    @action(detail=True, methods=["post"], url_path="assign-position")
    def assign_position(self, request, pk=None):
        employee = self.get_object()
        if not employee.is_active:
            return Response({"detail": "No se puede asignar una plaza a un empleado inactivo."}, status=status.HTTP_400_BAD_REQUEST)
        serializer = AssignmentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            position = Position.objects.select_for_update().get(pk=serializer.validated_data["position"].pk)
            assert_position_manageable(request, position)
            if not position.is_open:
                raise ValidationError({"position": "La plaza seleccionada está cerrada."})
            if PositionAssignment.objects.filter(position=position, is_active=True, released_at__isnull=True).exists():
                raise ValidationError({"position": "La plaza seleccionada ya está ocupada."})
            assignment = PositionAssignment.objects.create(employee=employee, position=position)
            admin_action = create_administrative_action(request, "position_assigned", serializer.validated_data["reason"], employee, getattr(employee, "user_account", None), {"assignment_id": str(assignment.id), "position_id": str(position.id)})
            complete_administrative_action(admin_action, request, metadata={"assignment_id": str(assignment.id), "position_id": str(position.id)})
        return Response(AdminEmployeeSerializer(employee).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["get"], url_path="position-handover/preview")
    def handover_preview(self, request, pk=None):
        employee = self.get_object()
        source = get_object_or_404(PositionAssignment.objects.select_related("position__job_role", "employee"),
                                   employee=employee, pk=request.query_params.get("assignment"))
        _check_handover(request, source)
        return Response(_handover_summary(source), headers={"Cache-Control": "private, no-store"})

    @action(detail=True, methods=["post"], url_path="position-handover")
    @transaction.atomic
    def position_handover(self, request, pk=None):
        employee = self.get_object()
        form = PositionHandoverSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        data = form.validated_data
        if data["successor"] == employee.pk:
            raise ValidationError({"detail": "Elige a una persona diferente."})
        people = {row.pk: row for row in Employee.objects.select_for_update().filter(
            pk__in=[employee.pk, data["successor"]]).order_by("pk")}
        successor = people.get(data["successor"])
        if not successor or not successor.is_active or not UserAccount.objects.select_for_update().filter(
                employee=successor, is_active=True).exists():
            raise ValidationError({"detail": "Selecciona un empleado con una cuenta activa."})
        assert_employee_manageable(request, successor)
        source = get_object_or_404(PositionAssignment.objects.select_related("position__job_role", "position__unit")
                                   .select_for_update(of=("self", "position")), pk=data["assignment"], employee=employee)
        source.employee = people[employee.pk]
        _check_handover(request, source)
        preview = _handover_summary(source, lock=True)
        if preview["revision"] != data["revision"]:
            return Response({"detail": "Las responsabilidades cambiaron. Vuelve a revisar el relevo."}, status=409)

        from boldApp.tareas.position_transfer import transfer_assignment_work
        source.is_active = False
        source.released_at = timezone.now()
        source.save(update_fields=["is_active", "released_at"])
        target = PositionAssignment.objects.create(position=source.position, employee=successor)
        transferred = transfer_assignment_work(source, target, request.assignment)
        if transferred != preview["counts"]:
            raise ValidationError({"detail": "El trabajo cambió durante el relevo. Vuelve a revisarlo."})
        audit = create_administrative_action(request, "position_handover", data["reason"], employee,
                                             getattr(employee, "user_account", None))
        complete_administrative_action(audit, request, changes={
            "before": {"employee": str(employee.pk), "assignment": str(source.pk)},
            "after": {"employee": str(successor.pk), "assignment": str(target.pk)},
        }, metadata={"position": str(source.position_id), "transferred": transferred})
        return Response({"assignment": target.pk, "transferred": transferred})

    @action(detail=True, methods=["post"], url_path="release-position")
    @transaction.atomic
    def release_position(self, request, pk=None):
        employee = self.get_object()
        serializer = AssignmentReleaseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        requested_assignment = serializer.validated_data["assignment"]
        target_id = serializer.validated_data.get("target_assignment")
        if requested_assignment.employee_id != employee.id:
            raise ValidationError({"assignment": "La asignación no pertenece a este empleado."})
        account = getattr(employee, "user_account", None)
        admin_action = create_administrative_action(
            request,
            "position_released",
            serializer.validated_data["reason"],
            employee,
            account,
            {"assignment_id": str(requested_assignment.id), "position_id": str(requested_assignment.position_id)},
        )

        with transaction.atomic():
            locked = {row.pk: row for row in PositionAssignment.objects.select_for_update(of=("self", "position"))
                      .select_related("position__unit", "position__job_role")
                      .filter(employee=employee, pk__in=[requested_assignment.pk, target_id]).order_by("pk")}
            assignment = locked[requested_assignment.pk]
            target = locked.get(target_id)
            if target_id:
                if (not employee.is_active or not target or target == assignment
                        or not target.is_active or target.released_at):
                    raise ValidationError({"detail": "Elige otra plaza activa del mismo empleado."})
                assert_position_manageable(request, assignment.position)
                assert_position_manageable(request, target.position)
            if not assignment.is_active or assignment.released_at is not None:
                fail_administrative_action(admin_action, request, "assignment_already_released")
                return Response(
                    {"detail": "La plaza ya fue retirada por otra operación."},
                    status=status.HTTP_409_CONFLICT,
                )
            if UserAccount.objects.filter(employee=employee, is_superuser=True).exists():
                fail_administrative_action(admin_action, request, "owner_position_protected")
                return Response(
                    {"detail": "La plaza del propietario está protegida y no puede retirarse."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            blockers = _assignment_blockers(employee, assignment)
            if ((not target and (blockers["resources"] or blockers["phases"] or blockers["collaborations"]))
                    or blockers["access_grants"] or blockers["grant_authorities"]):
                blocker_counts = {
                    "resources": len(blockers["resources"]) + blockers["phases"] + blockers["collaborations"],
                    "access_grants": blockers["access_grants"],
                    "grant_authorities": blockers["grant_authorities"],
                }
                fail_administrative_action(
                    admin_action,
                    request,
                    "assignment_has_active_responsibilities",
                    blocker_counts,
                )
                return Response(
                    {
                        "detail": ("Revisa y revoca los permisos y delegaciones activos de la plaza anterior antes del cambio."
                                   if target else "La plaza aún tiene responsabilidades o accesos activos. Transfiérelos o revócalos antes de retirarla."),
                        "code": "assignment_has_active_responsibilities",
                        "blockers": blocker_counts,
                    },
                    status=status.HTTP_409_CONFLICT,
                )

            now = timezone.now()
            transfer = {}
            if target:
                from boldApp.tareas.position_transfer import transfer_assignment_work
                transfer = {"target_assignment": str(target.pk),
                            "transferred": transfer_assignment_work(assignment, target, request.assignment)}
            before = {
                "assignment_id": str(assignment.id),
                "position_id": str(assignment.position_id),
                "role": assignment.position.job_role.title,
                "unit": assignment.position.unit.name,
                "is_active": True,
            }
            assignment.is_active = False
            assignment.released_at = now
            assignment.save(update_fields=["is_active", "released_at"])
            complete_administrative_action(
                admin_action,
                request,
                changes={"before": before, "after": {**before, "is_active": False, "released_at": now.isoformat()}},
                metadata={"assignment_id": str(assignment.id), "position_id": str(assignment.position_id), **transfer},
            )
        return Response(AdminEmployeeSerializer(employee).data)

    @action(detail=True, methods=["get"], url_path="sessions")
    def sessions(self, request, pk=None):
        employee = self.get_object()
        rows = AuthSession.objects.filter(user_account__employee=employee).select_related("user_account__employee")[:100]
        return Response(AdminSessionSerializer(rows, many=True).data)

    @action(detail=True, methods=["post"], url_path="revoke-sessions")
    def revoke_sessions(self, request, pk=None):
        employee = self.get_object()
        account = getattr(employee, "user_account", None)
        serializer = AdministrativeReasonSerializer(data=request.data); serializer.is_valid(raise_exception=True)
        if not account:
            return Response({"detail": "El empleado no tiene cuenta."}, status=status.HTTP_400_BAD_REQUEST)
        admin_action = create_administrative_action(request, "sessions_revoked", serializer.validated_data["reason"], employee, account)
        count = revoke_all_sessions(account, "administrative_revocation", request.user)
        complete_administrative_action(admin_action, request, metadata={"revoked_sessions": count})
        return Response({"detail": "Sesiones revocadas.", "revoked_sessions": count})

    @action(detail=True, methods=["post"], url_path="reset-mfa")
    def reset_mfa(self, request, pk=None):
        employee = self.get_object()
        account = getattr(employee, "user_account", None)
        serializer = AdministrativeReasonSerializer(data=request.data); serializer.is_valid(raise_exception=True)
        if not account:
            return Response({"detail": "El empleado no tiene cuenta."}, status=status.HTTP_400_BAD_REQUEST)
        if request.user.id == account.id:
            return Response({"detail": "El dueño debe gestionar su propio MFA desde el menú de seguridad."}, status=status.HTTP_400_BAD_REQUEST)
        admin_action = create_administrative_action(request, "mfa_reset", serializer.validated_data["reason"], employee, account)
        now = timezone.now()
        disabled = account.mfa_methods.filter(is_active=True).update(is_active=False, is_primary=False, disabled_at=now, disabled_by_account=request.user)
        account.recovery_codes.filter(used_at__isnull=True).delete()
        account.credentials_version += 1
        account.save(update_fields=["credentials_version", "updated_at"])
        revoked = revoke_all_sessions(account, "administrative_mfa_reset", request.user)
        complete_administrative_action(admin_action, request, metadata={"disabled_methods": disabled, "revoked_sessions": revoked})
        return Response({"detail": "MFA restablecido; la cuenta deberá configurarlo nuevamente.", "disabled_methods": disabled})

    @action(detail=True, methods=["post"], url_path="send-password-reset")
    def send_password_reset(self, request, pk=None):
        employee = self.get_object()
        account = getattr(employee, "user_account", None)
        serializer = AdministrativeReasonSerializer(data=request.data); serializer.is_valid(raise_exception=True)
        if not account:
            return Response({"detail": "El empleado no tiene cuenta."}, status=status.HTTP_400_BAD_REQUEST)
        raw, _ = create_challenge(account, AuthChallenge.PURPOSE_PASSWORD_RESET, request)
        send_password_reset(account, raw)
        admin_action = create_administrative_action(request, "password_reset_sent", serializer.validated_data["reason"], employee, account)
        complete_administrative_action(admin_action, request)
        return Response({"detail": "Recuperación de contraseña enviada al correo corporativo."})

    @action(detail=True, methods=["post"], url_path="set-temporary-password")
    def set_temporary_password(self, request, pk=None):
        employee = self.get_object()
        account = getattr(employee, "user_account", None)
        if not account:
            return Response({"detail": "El empleado no tiene cuenta."}, status=status.HTTP_400_BAD_REQUEST)
        if account.is_superuser:
            return Response({"detail": "La contraseña del propietario debe cambiarse desde su propio menú de seguridad."}, status=status.HTTP_400_BAD_REQUEST)
        serializer = AdminTemporaryPasswordSerializer(data=request.data, context={"account": account})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        admin_action = create_administrative_action(
            request,
            "temporary_password_set",
            data["reason"],
            employee,
            account,
            {"credential_mode": "temporary_password"},
        )
        now = timezone.now()
        with transaction.atomic():
            account.set_password(data["password"])
            account.password_changed_at = now
            account.must_change_password = True
            account.credentials_version += 1
            account.save(update_fields=["password", "password_changed_at", "must_change_password", "credentials_version", "updated_at"])
            invalidated = account.auth_challenges.filter(
                purpose__in=[AuthChallenge.PURPOSE_INVITATION, AuthChallenge.PURPOSE_PASSWORD_RESET],
                consumed_at__isnull=True,
                invalidated_at__isnull=True,
            ).update(invalidated_at=now)
            revoked = revoke_all_sessions(account, "administrative_password_reset", request.user)
            complete_administrative_action(
                admin_action,
                request,
                changes={"credentials": {"temporary_password_set": True, "must_change_password": True}},
                metadata={"revoked_sessions": revoked, "invalidated_challenges": invalidated},
            )
            record_event(
                "password.admin_reset",
                request,
                user=account,
                actor=request.user,
                session=request.auth,
                metadata={"must_change_password": True},
            )
        return Response({
            "detail": "Contraseña temporal establecida. El empleado deberá cambiarla al iniciar sesión.",
            "revoked_sessions": revoked,
        })

    @action(detail=True, methods=["post"], url_path="deactivate-account")
    def deactivate_account(self, request, pk=None):
        employee = self.get_object()
        account = getattr(employee, "user_account", None)
        serializer = AdministrativeReasonSerializer(data=request.data); serializer.is_valid(raise_exception=True)
        if not account:
            return Response({"detail": "El empleado no tiene cuenta."}, status=status.HTTP_400_BAD_REQUEST)
        if account.id == request.user.id:
            return Response({"detail": "El dueño no puede desactivar su propia cuenta."}, status=status.HTTP_400_BAD_REQUEST)
        admin_action = create_administrative_action(request, "account_deactivated", serializer.validated_data["reason"], employee, account)
        account.is_active = False
        account.deactivated_at = timezone.now()
        account.credentials_version += 1
        account.save(update_fields=["is_active", "deactivated_at", "credentials_version", "updated_at"])
        revoked = revoke_all_sessions(account, "account_deactivated", request.user)
        complete_administrative_action(admin_action, request, changes={"is_active": {"before": True, "after": False}}, metadata={"revoked_sessions": revoked})
        return Response(AdminEmployeeSerializer(employee).data)

    @action(detail=True, methods=["post"], url_path="reactivate-account")
    def reactivate_account(self, request, pk=None):
        employee = self.get_object()
        account = getattr(employee, "user_account", None)
        serializer = AdministrativeReasonSerializer(data=request.data); serializer.is_valid(raise_exception=True)
        if not account:
            return Response({"detail": "El empleado no tiene cuenta."}, status=status.HTTP_400_BAD_REQUEST)
        account.is_active = True
        account.deactivated_at = None
        account.save(update_fields=["is_active", "deactivated_at", "updated_at"])
        admin_action = create_administrative_action(request, "account_reactivated", serializer.validated_data["reason"], employee, account)
        complete_administrative_action(admin_action, request, changes={"is_active": {"before": False, "after": True}})
        return Response(AdminEmployeeSerializer(employee).data)

    @action(detail=True, methods=["get"], url_path="offboarding-preview")
    def offboarding_preview(self, request, pk=None):
        return Response(_responsibility_snapshot(self.get_object()))

    @action(detail=True, methods=["post"], url_path="offboard")
    def offboard(self, request, pk=None):
        employee = self.get_object()
        account = getattr(employee, "user_account", None)
        serializer = OffboardingExecuteSerializer(data=request.data); serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        if account and account.id == request.user.id:
            return Response({"detail": "El dueño no puede ejecutar su propia baja."}, status=status.HTTP_400_BAD_REQUEST)
        targets = [row["target_assignment"] for row in data["transfers"]]
        if data.get("default_target_assignment"):
            targets.append(data["default_target_assignment"])
        if any(target.employee_id == employee.id for target in targets):
            return Response({"detail": "Una responsabilidad no puede transferirse al mismo empleado dado de baja."}, status=status.HTTP_400_BAD_REQUEST)
        snapshot = _responsibility_snapshot(employee)
        required = [resource for module in snapshot["modules"] for resource in module["resources"] if resource.get("required")]
        if required and not (data.get("default_target_assignment") or data["transfers"]):
            return Response({"detail": "Hay responsabilidades obligatorias que requieren un reemplazo."}, status=status.HTTP_400_BAD_REQUEST)

        admin_action = create_administrative_action(request, "employee_offboarded", data["reason"], employee, account, {"snapshot": snapshot})
        try:
            with transaction.atomic():
                case = OffboardingCase.objects.create(employee=employee, initiated_by_account=request.user, administrative_action=admin_action, status=OffboardingCase.STATUS_READY, reason=data["reason"], effective_at=timezone.now(), responsibility_snapshot=snapshot)
                mapping = {(row["module"], row["resource_type"], row["resource_id"]): row["target_assignment"] for row in data["transfers"]}
                for provider in administrative_modules.providers():
                    provider.transfer_offboarding(case, employee, mapping, data.get("default_target_assignment"), data["allow_unassigned"])
                now = timezone.now()
                for assignment in _active_assignments(employee).select_for_update():
                    assignment.is_active = False
                    assignment.released_at = now
                    assignment.save(update_fields=["is_active", "released_at"])
                employee.is_active = False
                employee.save(update_fields=["is_active", "updated_at"])
                if account:
                    account.is_active = False; account.deactivated_at = now; account.credentials_version += 1
                    account.save(update_fields=["is_active", "deactivated_at", "credentials_version", "updated_at"])
                    revoke_all_sessions(account, "employee_offboarded", request.user)
                case.status = OffboardingCase.STATUS_COMPLETED; case.completed_at = now
                case.save(update_fields=["status", "completed_at"])
                complete_administrative_action(admin_action, request, changes={"employee_active": {"before": True, "after": False}}, metadata={"offboarding_case": str(case.id), "transfers": case.transfers.count()})
            return Response(OffboardingCaseSerializer(case).data, status=status.HTTP_201_CREATED)
        except ValueError as error:
            fail_administrative_action(admin_action, request, "transfer_validation_failed", {"detail": str(error)})
            return Response({"detail": str(error)}, status=status.HTTP_400_BAD_REQUEST)


class AdminSessionViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAdministrationOperator]
    serializer_class = AdminSessionSerializer
    pagination_class = AdminSessionPagination
    queryset = AuthSession.objects.select_related("user_account__employee").all()

    def get_queryset(self):
        queryset = super().get_queryset()
        employee = self.request.query_params.get("employee")
        if employee:
            queryset = queryset.filter(user_account__employee_id=employee)
        return _filter_sessions(queryset, self.request)

    def destroy(self, request, *args, **kwargs):
        if not HasRecentOperatorMFA().has_permission(request, self):
            return Response({"detail": HasRecentOperatorMFA.message}, status=status.HTTP_403_FORBIDDEN)
        session = self.get_object()
        serializer = AdministrativeReasonSerializer(data=request.data); serializer.is_valid(raise_exception=True)
        admin_action = create_administrative_action(request, "session_revoked", serializer.validated_data["reason"], session.user_account.employee, session.user_account, {"session_id": str(session.id)})
        revoke_session(session, "administrative_revocation", request.user)
        complete_administrative_action(admin_action, request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class AuditEventListView(APIView):
    permission_classes = [IsAdministrationOperator]

    def get(self, request):
        source_limit = 100
        module = request.query_params.get("module", "").strip()
        event_type = request.query_params.get("event_type", "").strip()
        outcome = request.query_params.get("outcome", "").strip()
        search = request.query_params.get("search", "").strip().lower()
        date_from = parse_date(request.query_params.get("date_from", ""))
        date_to = parse_date(request.query_params.get("date_to", ""))
        events = []

        if not module or module == "administration":
            queryset = SystemAuditEvent.objects.select_related("actor_account", "organizational_unit")
            if event_type: queryset = queryset.filter(event_type__icontains=event_type)
            if outcome: queryset = queryset.filter(outcome=outcome)
            events.extend(SystemAuditEventSerializer(queryset[:source_limit], many=True).data)

        if not module or module == "authentication":
            queryset = AuthEvent.objects.select_related("actor_account", "user_account")
            if event_type: queryset = queryset.filter(event_type__icontains=event_type)
            if outcome == "success": queryset = queryset.filter(success=True)
            if outcome in {"failure", "denied"}: queryset = queryset.filter(success=False)
            events.extend({
                "id": str(row.id), "module_code": "authentication", "event_type": row.event_type,
                "actor_email": row.actor_account.email if row.actor_account else "",
                "target_type": "user_account", "target_id": str(row.user_account_id) if row.user_account_id else None,
                "outcome": "success" if row.success else "failure", "changes": {}, "metadata": row.metadata,
                "ip_address": row.ip_address, "correlation_id": str(row.correlation_id), "occurred_at": row.occurred_at,
            } for row in queryset[:source_limit])

        if not module or module == "permissions":
            queryset = PermissionAuditLog.objects.select_related("employee", "permission", "target_unit")
            if event_type: queryset = queryset.filter(permission__code__icontains=event_type)
            events.extend({
                "id": str(row.id), "module_code": "permissions", "event_type": "permission.checked",
                "permission_name": row.permission.description or row.permission.resource or row.permission.code,
                "actor_email": getattr(getattr(row.employee, "user_account", None), "email", ""),
                "target_type": row.permission.code, "target_id": str(row.resource_id) if row.resource_id else None,
                "outcome": "success" if row.decision == "allow" else "denied", "changes": {},
                "metadata": {"reason": row.reason, "unit": row.target_unit.name}, "ip_address": None,
                "correlation_id": None, "occurred_at": row.created_at,
            } for row in queryset[:source_limit])

        for provider in administrative_modules.providers():
            if (not module or module == provider.code) and hasattr(provider, "audit_events"):
                events.extend(provider.audit_events(request, limit=source_limit))

        if search:
            events = [item for item in events if search in " ".join(str(item.get(key) or "") for key in ("event_type", "actor_email", "target_type", "metadata")).lower()]
        if date_from or date_to:
            def within_range(item):
                occurred_at = item.get("occurred_at")
                if isinstance(occurred_at, str):
                    occurred_at = parse_datetime(occurred_at)
                if not occurred_at:
                    return False
                local_day = timezone.localtime(occurred_at).date() if timezone.is_aware(occurred_at) else occurred_at.date()
                return (not date_from or local_day >= date_from) and (not date_to or local_day <= date_to)
            events = [item for item in events if within_range(item)]
        events.sort(key=lambda item: str(item["occurred_at"]), reverse=True)
        paginator = PageNumberPagination(); paginator.page_size = 50
        page = paginator.paginate_queryset(events, request, view=self)
        return paginator.get_paginated_response(page)


class OrganizationOverviewView(APIView):
    permission_classes = [IsAdministrationOperator]

    def get(self, request):
        for value in OrganizationalUnit.objects.values_list("unit_type", flat=True).distinct():
            OrganizationCatalogOption.objects.get_or_create(kind=OrganizationCatalogOption.UNIT_TYPE, value=value)
        for value in OrganizationalUnit.objects.values_list("sensitivity_level", flat=True).distinct():
            OrganizationCatalogOption.objects.get_or_create(kind=OrganizationCatalogOption.SENSITIVITY, value=value)
        positions = []
        for row in Position.objects.select_related("unit", "job_role").prefetch_related("assignments__employee__user_account"):
            active_assignments = [assignment for assignment in row.assignments.all() if assignment.is_active and assignment.released_at is None]
            active_assignment = active_assignments[0] if active_assignments else None
            is_protected = any(
                getattr(assignment.employee, "user_account", None)
                and assignment.employee.user_account.is_superuser
                for assignment in active_assignments
            )
            positions.append({
                "id": row.id, "unit": row.unit_id, "unit_name": row.unit.name,
                "job_role": row.job_role_id, "role_title": row.job_role.title,
                "reports_to_position": row.reports_to_position_id,
                "display_order": row.display_order, "is_open": row.is_open,
                "occupied": active_assignment is not None,
                "occupant_name": active_assignment.employee.full_name if active_assignment else None,
                "is_protected": is_protected,
            })
        owner_role_ids = set(PositionAssignment.objects.filter(
            employee__user_account__is_superuser=True,
        ).values_list("position__job_role_id", flat=True))
        return Response({
            "units": [{"id": row.id, "name": row.name, "unit_type": row.unit_type, "parent_unit": row.parent_unit_id, "sensitivity_level": row.sensitivity_level, "is_control_plane": row.is_control_plane, "positions": row.positions.count()} for row in OrganizationalUnit.objects.prefetch_related("positions")],
            "roles": [{"id": row.id, "title": row.title, "level": row.level, "description": row.description,
                       "administration_enabled": row.administration_enabled, "permissions_enabled": row.permissions_enabled,
                       "owner_protected": row.id in owner_role_ids}
                      for row in JobRole.objects.all()],
            "positions": positions,
            "unit_types": OrganizationCatalogOptionSerializer(OrganizationCatalogOption.objects.filter(kind=OrganizationCatalogOption.UNIT_TYPE), many=True).data,
            "sensitivity_levels": OrganizationCatalogOptionSerializer(OrganizationCatalogOption.objects.filter(kind=OrganizationCatalogOption.SENSITIVITY), many=True).data,
            "role_levels": OrganizationCatalogOptionSerializer(OrganizationCatalogOption.objects.filter(kind=OrganizationCatalogOption.ROLE_LEVEL), many=True).data,
        })


class OrganizationCatalogViewSet(
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    mixins.ListModelMixin,
    viewsets.GenericViewSet,
):
    permission_classes = [IsAdministrationOperator]
    audit_target_type = "organization_record"

    def perform_create(self, serializer):
        instance = serializer.save()
        record_system_event(
            f"administration.{self.audit_target_type}_created",
            self.request,
            target_type=self.audit_target_type,
            target_id=instance.id,
            metadata={"reason": self.request.data.get("reason", "")},
        )

    def perform_update(self, serializer):
        changed_fields = [field for field in serializer.validated_data if field != "reason"]
        def audit_values(instance):
            return {field: str(getattr(instance, "reports_to_position_id" if field == "reports_to_position" else field, ""))
                    for field in changed_fields}

        before = audit_values(serializer.instance)
        instance = serializer.save()
        after = audit_values(instance)
        record_system_event(
            f"administration.{self.audit_target_type}_updated",
            self.request,
            target_type=self.audit_target_type,
            target_id=instance.id,
            changes={"before": before, "after": after},
            metadata={"reason": self.request.data.get("reason", "")},
        )


class OrganizationalUnitAdminViewSet(mixins.DestroyModelMixin, OrganizationCatalogViewSet):
    serializer_class = OrganizationalUnitAdminSerializer
    queryset = OrganizationalUnit.objects.select_related("parent_unit")
    audit_target_type = "organizational_unit"

    def get_permissions(self):
        permission = HasRecentOperatorMFA if self.action in {"update", "partial_update", "destroy"} else IsAdministrationOperator
        return [permission()]

    def destroy(self, request, *args, **kwargs):
        reason_serializer = AdministrativeReasonSerializer(data=request.data)
        reason_serializer.is_valid(raise_exception=True)
        unit = self.get_object()
        if unit.is_control_plane:
            return Response({"detail": "La unidad de Dirección es estructural y no puede eliminarse."}, status=status.HTTP_400_BAD_REQUEST)
        child_count = unit.child_units.count()
        position_count = unit.positions.count()
        if child_count or position_count:
            return Response({
                "detail": "La unidad debe estar vacía antes de eliminarse. Reubica primero sus subunidades y plazas.",
                "blocking_subunits": child_count,
                "blocking_positions": position_count,
            }, status=status.HTTP_400_BAD_REQUEST)
        name, unit_id = unit.name, unit.id
        try:
            unit.delete()
        except ProtectedError:
            return Response({"detail": "No se puede eliminar la unidad porque tiene plazas, subunidades u otros datos asociados."}, status=status.HTTP_400_BAD_REQUEST)
        record_system_event("administration.organizational_unit_deleted", request, target_type="organizational_unit", target_id=unit_id, metadata={"name": name, "reason": reason_serializer.validated_data["reason"]})
        return Response(status=status.HTTP_204_NO_CONTENT)


class OrganizationCatalogOptionViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdministrationOperator]
    serializer_class = OrganizationCatalogOptionSerializer
    queryset = OrganizationCatalogOption.objects.all()

    def get_permissions(self):
        if self.request.method not in {"GET", "HEAD", "OPTIONS"}:
            return [HasRecentOwnerMFA()]
        return super().get_permissions()

    def perform_create(self, serializer):
        option = serializer.save()
        record_system_event("administration.catalog_option_created", self.request, target_type="organization_catalog_option", target_id=option.id, metadata={"kind": option.kind, "value": option.value})

    def perform_update(self, serializer):
        old, option = serializer.instance.value, serializer.save()
        if option.kind == OrganizationCatalogOption.ROLE_LEVEL:
            JobRole.objects.filter(level=old).update(level=option.value)
        else:
            field = "unit_type" if option.kind == OrganizationCatalogOption.UNIT_TYPE else "sensitivity_level"
            OrganizationalUnit.objects.filter(**{field: old}).update(**{field: option.value})
        record_system_event("administration.catalog_option_updated", self.request, target_type="organization_catalog_option", target_id=option.id, changes={"before": {"value": old}, "after": {"value": option.value}}, metadata={"kind": option.kind})

    def destroy(self, request, *args, **kwargs):
        option = self.get_object()
        if option.kind == OrganizationCatalogOption.ROLE_LEVEL:
            return Response({"detail": "Elimina el nivel mediante la confirmación del catálogo de cargos."}, status=status.HTTP_400_BAD_REQUEST)
        field = "unit_type" if option.kind == OrganizationCatalogOption.UNIT_TYPE else "sensitivity_level"
        if OrganizationalUnit.objects.filter(**{field: option.value}).exists():
            return Response({"detail": "No se puede eliminar porque hay unidades que usan esta opción."}, status=status.HTTP_400_BAD_REQUEST)
        option_id, kind, value = option.id, option.kind, option.value
        response = super().destroy(request, *args, **kwargs)
        record_system_event("administration.catalog_option_deleted", request, target_type="organization_catalog_option", target_id=option_id, metadata={"kind": kind, "value": value})
        return response


class JobRoleAdminViewSet(mixins.DestroyModelMixin, OrganizationCatalogViewSet):
    serializer_class = JobRoleAdminSerializer
    queryset = JobRole.objects.all()
    audit_target_type = "job_role"

    def get_permissions(self):
        if self.action in {"module_access", "delete_level"}:
            return [HasRecentOwnerMFA()]
        permission = HasRecentOperatorMFA if self.action in {"update", "partial_update", "destroy"} else IsAdministrationOperator
        return [permission()]

    @action(detail=True, methods=["post"], url_path="module-access")
    @transaction.atomic
    def module_access(self, request, pk=None):
        from .serializers import RoleModuleAccessSerializer
        from boldApp.permisos.services import _lock_state, record_policy_change
        state = _lock_state()
        role = JobRole.objects.select_for_update().get(pk=self.get_object().pk)
        if role.positions.filter(assignments__employee__user_account__is_superuser=True).exists():
            raise PermissionDenied("El cargo del propietario está protegido y ya dispone de acceso completo.")
        serializer = RoleModuleAccessSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        fields = ("administration_enabled", "permissions_enabled")
        before = {field: getattr(role, field) for field in fields}
        for field in fields:
            setattr(role, field, data[field])
        role.save(update_fields=list(fields))
        after = {field: getattr(role, field) for field in fields}
        record_policy_change(request, request.assignment, state,
            event_type="permissions.role_modules.changed", target_type="job_role", target_id=role.pk,
            reason=data["reason"], before=before, after=after)
        record_system_event("administration.role_modules.changed", request, target_type="job_role", target_id=role.pk,
                            changes={"before": before, "after": after}, metadata={"reason": data["reason"]})
        return Response({"id": str(role.pk), **after, "revision": state.revision})

    def destroy(self, request, *args, **kwargs):
        reason_serializer = AdministrativeReasonSerializer(data=request.data)
        reason_serializer.is_valid(raise_exception=True)
        role = self.get_object()
        title, role_id = role.title, role.id
        try:
            role.delete()
        except ProtectedError:
            return Response({"detail": "No se puede eliminar el cargo porque tiene plazas o permisos asociados."}, status=status.HTTP_400_BAD_REQUEST)
        record_system_event("administration.job_role_deleted", request, target_type="job_role", target_id=role_id, metadata={"title": title, "reason": reason_serializer.validated_data["reason"]})
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=["post"], url_path="delete-level")
    def delete_level(self, request):
        serializer = LevelDeleteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        level = serializer.validated_data["level"]
        updated = JobRole.objects.filter(level=level).update(level=None)
        OrganizationCatalogOption.objects.filter(kind=OrganizationCatalogOption.ROLE_LEVEL, value=level).delete()
        record_system_event(
            "administration.job_role_level_deleted", request,
            target_type="job_role_level",
            metadata={"level": level, "roles_updated": updated},
        )
        return Response({"level": level, "roles_updated": updated})


class PositionAdminViewSet(OrganizationCatalogViewSet):
    serializer_class = PositionAdminSerializer
    queryset = Position.objects.select_related("unit", "job_role", "reports_to_position").prefetch_related("assignments")
    audit_target_type = "position"

    def get_permissions(self):
        permission = HasRecentOperatorMFA if self.action in {"update", "partial_update"} else IsAdministrationOperator
        return [permission()]

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        if "reports_to_position" in request.data:
            # Lock in a fixed order so two simultaneous moves cannot close a cycle.
            self.reporting_lines = dict(Position.objects.select_for_update(no_key=True)
                                        .order_by("pk").values_list("pk", "reports_to_position_id"))
        return super().update(request, *args, **kwargs)

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.action in {"update", "partial_update"}:
            return queryset.select_for_update(of=("self",))
        return queryset

    def perform_update(self, serializer):
        if _position_is_owner_protected(serializer.instance):
            raise PermissionDenied("La plaza del propietario está protegida y no admite modificaciones.")
        if "reports_to_position" in serializer.validated_data:
            current = serializer.instance.reports_to_position_id
            if "expected_manager" in self.request.data:
                expected = self.request.data["expected_manager"]
                if expected != (str(current) if current else None):
                    raise ValidationError({"detail": "La jefatura cambió. Actualiza la estructura antes de continuar."})
            manager = serializer.validated_data["reports_to_position"]
            parent = manager.pk if manager else None
            seen = {serializer.instance.pk}
            while parent is not None:
                if parent in seen:
                    raise ValidationError({"detail": "Esta jefatura crearía un ciclo en la organización."})
                seen.add(parent)
                parent = self.reporting_lines[parent]
        assert_role_manageable(self.request, serializer.validated_data.get("job_role", serializer.instance.job_role))
        super().perform_update(serializer)

    def perform_create(self, serializer):
        assert_role_manageable(self.request, serializer.validated_data["job_role"])
        super().perform_create(serializer)


class AdministrativeActionViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAdministrationOperator]
    serializer_class = AdministrativeActionSerializer
    queryset = AdministrativeAction.objects.select_related("actor_account", "target_employee", "target_account")


class OffboardingCaseViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAdministrationOperator]
    serializer_class = OffboardingCaseSerializer
    queryset = OffboardingCase.objects.select_related("employee", "initiated_by_account", "administrative_action").prefetch_related("transfers")
