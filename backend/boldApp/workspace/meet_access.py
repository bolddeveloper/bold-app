"""Session-bound Meet history approvals. The approver enters TOTP in their own session."""
import re
from datetime import timedelta
from uuid import uuid4

from django.conf import settings
from django.db import transaction
from django.db.models import F, Q
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.debug import sensitive_post_parameters, sensitive_variables
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.parsers import JSONParser
from rest_framework.response import Response

from boldApp.administrativo.services import record_system_event
from boldApp.autenticacion.models import AuthSession
from boldApp.autenticacion.services import consume_step_up_totp
from boldApp.autenticacion.throttles import MFAEnrollmentThrottle, MFAThrottle
from .meet_history import ReaderView, can_read_history
from .models import MeetAccess, MeetAuthorities

WINDOW = timedelta(minutes=10)


def authority(assignment):
    if not can_read_history(assignment):
        return False
    pins = MeetAuthorities.objects.filter(pk=1).first()
    if not pins:
        return False
    user = getattr(assignment.employee, "user_account", None)
    if not user or not user.is_active:
        return False
    return (user.pk == pins.support_id and user.email.casefold() == "soporte@bold.gt") or (
        assignment.position_id == pins.it_head_id and str(assignment.position.unit_id) == settings.MEET_HISTORY_IT_UNIT_ID
    )


def current_requests(model=MeetAccess):
    now = timezone.now()
    return model.objects.select_related(
        "assignment__employee", "assignment__position__unit", "approved_by__employee__user_account",
        "approved_by__position__unit", "session",
    ).filter(
        expires_at__gt=now, session__revoked_at__isnull=True, session__expires_at__gt=now,
        session__user_account__is_active=True, session__credentials_version=F("session__user_account__credentials_version"),
        session__user_account__employee_id=F("assignment__employee_id"), assignment__employee__is_active=True,
        assignment__is_active=True, assignment__released_at__isnull=True,
    ).filter(Q(session__idle_expires_at__isnull=True) | Q(session__idle_expires_at__gt=now))


def own_ticket(request):
    return current_requests().filter(session=request.auth, assignment=request.assignment).first()


def active_grant(request):
    ticket = own_ticket(request)
    return ticket and ticket.approved_by_id and authority(ticket.approved_by)


def access_status(request):
    ticket = own_ticket(request)
    may_approve = authority(request.assignment)
    approved = bool(ticket and ticket.approved_by_id and authority(ticket.approved_by))
    pending = []
    if may_approve:
        eligible_unit = Q(assignment__position__unit__is_control_plane=True)
        if settings.MEET_HISTORY_IT_UNIT_ID:
            eligible_unit |= Q(assignment__position__unit_id=settings.MEET_HISTORY_IT_UNIT_ID)
        for row in current_requests().filter(eligible_unit, approved_by=None).order_by("expires_at")[:100]:
            pending.append({"id": row.request_id, "name": row.assignment.employee.full_name,
                            "unit": row.assignment.position.unit.name})
    return {"state": "open" if approved else "pending" if ticket and not ticket.approved_by_id else "locked",
            "expires_at": ticket.expires_at if ticket else None, "server_time": timezone.now(),
            "can_approve": may_approve, "pending": pending}


def audit(request, event, ticket, outcome="success"):
    record_system_event("meet_history." + event, request, module_code="calendar", outcome=outcome,
                        unit=request.assignment.position.unit, target_type="meet_access", target_id=ticket.request_id,
                        metadata={"requester_assignment": str(ticket.assignment_id)})


class AccessView(ReaderView):
    def get(self, request):
        return Response(access_status(request))

    @transaction.atomic
    def post(self, request):
        AuthSession.objects.select_for_update().get(pk=request.auth.pk)
        ticket = own_ticket(request)
        if not ticket or (ticket.approved_by_id and not authority(ticket.approved_by)):
            ticket, _ = MeetAccess.objects.update_or_create(session=request.auth, defaults={
                "assignment": request.assignment, "request_id": uuid4(), "approved_by": None,
                "expires_at": min(request.auth.expires_at, timezone.now() + WINDOW),
            })
            audit(request, "requested", ticket)
        return Response(access_status(request))

    @transaction.atomic
    def delete(self, request):
        ticket = MeetAccess.objects.select_for_update().filter(session=request.auth, assignment=request.assignment).first()
        if ticket:
            audit(request, "closed", ticket)
            ticket.delete()
        return Response(status=204)


@method_decorator(sensitive_post_parameters(), name="dispatch")
class ApproveView(ReaderView):
    throttle_classes = [MFAThrottle, MFAEnrollmentThrottle]
    parser_classes = [JSONParser]

    @transaction.atomic
    @sensitive_variables()
    def post(self, request, request_id):
        if not authority(request.assignment):
            raise PermissionDenied("Solo soporte o la jefatura de IT pueden autorizar.")
        ticket = current_requests().select_for_update(of=("self",)).filter(
            request_id=request_id, approved_by=None).first()
        if not ticket or not can_read_history(ticket.assignment):
            raise NotFound("La solicitud ya no está pendiente.")
        code = request.data.get("code") if isinstance(request.data, dict) else None
        if not isinstance(code, str) or not re.fullmatch(r"[0-9]{6}", code) or not consume_step_up_totp(request.user, code)[0]:
            audit(request, "verification_failed", ticket, outcome="denied")
            return Response({"detail": "Código inválido o ya utilizado. Prueba con el siguiente código."}, status=400)
        ticket.approved_by = request.assignment
        ticket.expires_at = min(timezone.now() + WINDOW, ticket.session.expires_at)
        ticket.save(update_fields=["approved_by", "expires_at"])
        audit(request, "approved", ticket)
        return Response(access_status(request))
