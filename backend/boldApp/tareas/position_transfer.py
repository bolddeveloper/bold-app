"""Transfer responsibilities between assignments locked by Administration."""
from uuid import uuid4

from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from .execution_service import finish_command
from .models import PersonalTaskBoard, Project, ProjectMember, Task, TaskExecution, TaskFollower, TaskPhase, TeamTaskShare


def merge_board(source, target):
    old = PersonalTaskBoard.objects.select_for_update().filter(assignment=source).first()
    if old is None:
        return
    board, created = PersonalTaskBoard.objects.select_for_update().get_or_create(
        assignment=target, defaults={key: getattr(old, key) for key in
                                     ("sections", "task_sections", "unsectioned_index", "unsectioned_hidden")})
    if created:
        return
    # Preserve the destination's existing placements and reconcile matching section names.
    labels = {s["label"].casefold(): s["id"] for s in board.sections}
    ids = set(labels.values())
    mapping = {}
    for section in old.sections:
        label = section["label"].casefold()
        if label not in labels:
            new_id = section["id"] if section["id"] not in ids else str(uuid4())
            board.sections.append({**section, "id": new_id})
            labels[label] = new_id
            ids.add(new_id)
        mapping[section["id"]] = labels[label]
    for task, section_id in old.task_sections.items():
        if section_id in mapping:
            board.task_sections.setdefault(task, mapping[section_id])
    if len(board.sections) > 200 or len(board.task_sections) > 10000:
        raise ValidationError({"detail": "Los dos tableros juntos superan el límite de Mis tareas. Revisa sus secciones antes del traslado."})
    board.save(update_fields=["sections", "task_sections"])


def assignment_work(source, *, handover):
    phases = TaskPhase.objects.filter(
        Q(lead=source) | Q(responsible=source), archived_at__isnull=True,
    ).exclude(status__in=["completed", "skipped"])
    memberships = ProjectMember.objects.filter(assignment=source, status="active")
    if handover:
        phases = phases.filter(execution__task__deleted_at__isnull=True)
        memberships = memberships.filter(removed_at__isnull=True, project__deleted_at__isnull=True)
    return {
        "tasks": Task.objects.filter(assignee_assignment=source),
        "projects": Project.objects.filter(owner_assignment=source),
        "collaborations": TaskFollower.objects.filter(assignment=source, task__deleted_at__isnull=True),
        "memberships": memberships,
        "phases": TaskPhase.objects.filter(pk__in=phases.values("pk")),
    }


def transfer_assignment_work(source, target, actor):
    same_employee = source.employee_id == target.employee_id
    work = assignment_work(source, handover=not same_employee)
    projects = work["projects"].select_for_update()
    phases = work["phases"]
    if (projects.exclude(unit_id=target.position.unit_id).exists()
            or phases.filter(lead=source).exclude(unit_id=target.position.unit_id).exists()):
        raise ValidationError({"detail": "Reasigna primero los proyectos o etapas que requieren un responsable principal de su propio departamento."})
    if same_employee:
        merge_board(source, target)
    counts = {"tasks": 0, "collaborations": 0, "projects": 0, "memberships": 0, "phases": 0}
    for task in work["tasks"].select_for_update().order_by("pk"):
        task.assignee_assignment = target
        task._notification_actor_assignment_id = actor.pk
        task.save(update_fields=["assignee_assignment", "updated_at"])
        counts["tasks"] += 1

    for old in work["collaborations"].select_for_update().order_by("pk"):
        TaskFollower.objects.get_or_create(task_id=old.task_id, assignment=target, defaults={
            "notification_level": old.notification_level, "added_by_assignment": old.added_by_assignment})
        old.delete()
        counts["collaborations"] += 1
    # Authorship, personal shares and the board belong to a person, not to a successor.
    if same_employee:
        created = Task.objects.filter(created_by_assignment=source).exclude(assignee_assignment=target).exclude(followers__assignment=target)
        for task_id in created.values_list("pk", flat=True):
            TaskFollower.objects.get_or_create(task_id=task_id, assignment=target, defaults={
                "notification_level": "none", "added_by_assignment": actor})
        TeamTaskShare.objects.filter(source_assignment=source, employee_id=source.employee_id).update(source_assignment=target)

    for project in projects.order_by("pk"):
        project.owner_assignment = target
        project.save(update_fields=["owner_assignment", "updated_at"])
        counts["projects"] += 1
    for old in work["memberships"].select_for_update().order_by("pk"):
        member, created = ProjectMember.objects.get_or_create(project_id=old.project_id, assignment=target, defaults={
            "member_role": old.member_role, "status": "active", "added_by_assignment": actor})
        if not created and (member.status != "active" or member.removed_at):
            member.status, member.removed_at, member.member_role = "active", None, old.member_role
            member.save(update_fields=["status", "removed_at", "member_role"])
        old.status, old.removed_at = "inactive", timezone.now()
        old.save(update_fields=["status", "removed_at"])
        counts["memberships"] += 1

    executions = TaskExecution.objects.select_for_update().filter(pk__in=phases.values("execution_id")).order_by("pk")
    for execution in executions:
        phase_ids = phases.filter(execution=execution).values("pk")
        for phase in TaskPhase.objects.select_for_update().filter(pk__in=phase_ids).order_by("pk"):
            if phase.lead_id == source.pk:
                phase.lead = target
                phase.save(update_fields=["lead"])
            phase.responsible.add(target)
            phase.responsible.remove(source)
            counts["phases"] += 1
        finish_command(execution, actor, previous_units=[source.position.unit_id])
    return counts
