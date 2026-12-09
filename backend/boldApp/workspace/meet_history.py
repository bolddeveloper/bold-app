from django.conf import settings
from django.db.models import F, Q
from django.utils.cache import patch_cache_control
from rest_framework import serializers
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from boldApp.autenticacion.authentication import CookieSessionAuthentication
from boldApp.core.permissions import HasActiveAssignment
from .models import MeetRecord, MeetSync


def can_read_history(assignment):
    if not assignment or not assignment.is_active or assignment.released_at or not assignment.employee.is_active:
        return False
    unit = assignment.position.unit
    return bool(unit.is_control_plane or str(unit.pk) == settings.MEET_HISTORY_IT_UNIT_ID)


class PrivateView(APIView):
    authentication_classes = [CookieSessionAuthentication]
    permission_classes = [HasActiveAssignment]

    def finalize_response(self, *args, **kwargs):
        response = super().finalize_response(*args, **kwargs)
        patch_cache_control(response, private=True, no_store=True)
        return response


class ConsentView(PrivateView):
    def delete(self, request):
        MeetSync.objects.filter(connection__user=request.user).delete()
        return Response(status=204)


class ReferenceInput(serializers.Serializer):
    reference = serializers.CharField(max_length=160, allow_blank=True)
    revision = serializers.IntegerField(min_value=1)


class ReaderView(PrivateView):
    def check_permissions(self, request):
        super().check_permissions(request)
        if not can_read_history(request.assignment):
            raise PermissionDenied("El registro de reuniones está reservado a IT y Dirección.")


class UnlockedView(ReaderView):
    def check_permissions(self, request):
        super().check_permissions(request)
        from .meet_access import active_grant
        if not active_grant(request):
            raise PermissionDenied("El registro está bloqueado. Solicita autorización temporal.")


class HistoryView(UnlockedView):
    def get(self, request):
        rows = MeetRecord.objects.select_related("organizer__employee")
        search = request.query_params.get("search", "").strip()[:160]
        if search:
            rows = rows.filter(Q(organizer__employee__full_name__icontains=search) | Q(reference__icontains=search))
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(rows, request)
        return paginator.get_paginated_response([{
            "id": row.pk, "organizer":row.organizer.employee.full_name, "started":row.started, "ended":row.ended,
            "multiple_participants":row.multiple_participants, "reference":row.reference, "revision":row.revision,
        } for row in page])


class ReferenceView(UnlockedView):

    def patch(self, request, pk):
        form = ReferenceInput(data=request.data)
        form.is_valid(raise_exception=True)
        rows = MeetRecord.objects.filter(pk=pk)
        if not rows.exists():
            raise NotFound()
        if not rows.filter(revision=form.validated_data["revision"]).update(
            reference=form.validated_data["reference"], revision=F("revision")+1
        ):
            return Response({"detail":"Otra persona actualizó la referencia. Actualiza el registro."}, status=409)
        return Response(status=204)
