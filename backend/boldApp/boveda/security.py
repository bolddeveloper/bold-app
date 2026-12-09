import hashlib
import json

from cryptography.fernet import Fernet, InvalidToken, MultiFernet
from django.conf import settings
from django.views.decorators.debug import sensitive_variables
from rest_framework.exceptions import APIException


class Unavailable(APIException):
    status_code = 503
    default_detail = "El gestor de credenciales no está disponible. Contacta con IT."


def enabled(assignment):
    return bool(assignment and assignment.is_active and not assignment.released_at
                and assignment.employee.is_active and settings.VAULT_KEYS
                and str(assignment.position.unit_id) == settings.VAULT_IT_UNIT_ID)


@sensitive_variables()
def cipher():
    try:
        keys = [Fernet(key) for key in settings.VAULT_KEYS]
        if keys:
            return MultiFernet(keys)
    except (ValueError, TypeError):
        pass
    raise Unavailable()


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def identity(row):
    return [str(row.pk), str(row.company_id), row.kind, row.label, row.revision]


@sensitive_variables()
def encrypt(row, fields):
    return cipher().encrypt(json.dumps([identity(row), fields], ensure_ascii=False).encode())


@sensitive_variables()
def decrypt(row):
    try:
        binding, fields = json.loads(cipher().decrypt(bytes(row.encrypted_fields)))
        if binding == identity(row):
            return fields
    except (InvalidToken, ValueError, TypeError):
        pass
    raise Unavailable()
