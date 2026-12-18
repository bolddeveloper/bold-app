"""
Configuracion de Django para el proyecto boldApp.

Este proyecto expone unicamente la capa de datos (modelos, migraciones,
admin) y un esqueleto de Django REST Framework para el modulo de tareas.
La configuracion esta preparada para desplegarse en contenedores usando
PostgreSQL, y hace fallback a SQLite en desarrollo local si no se define
DATABASE_URL.
"""

import os
from pathlib import Path

import dj_database_url
from corsheaders.defaults import default_headers


# Define las rutas base del proyecto.
base_dir = Path(__file__).resolve().parent.parent

# El desarrollo local usa backend/.env; las variables del servidor tienen prioridad.
env_file = base_dir / ".env"
if env_file.is_file():
    for line in env_file.read_text(encoding="utf-8-sig").splitlines():
        key, separator, value = line.partition("=")
        if separator and key and not key.lstrip().startswith("#"):
            os.environ.setdefault(key.strip(), value.strip())


# Define los valores sensibles leidos desde variables de entorno.
# Nota: Django exige que los settings sean atributos en MAYUSCULAS a nivel
# de modulo para poder detectarlos. DJANGO_DEBUG evita colisiones con la
# variable DEBUG genérica que algunas terminales definen como "release".
SECRET_KEY = os.environ.get("SECRET_KEY", "django-insecure-boldapp-dev-key")
debug_value = os.environ.get("DJANGO_DEBUG")
if debug_value is None:
    legacy_debug_value = os.environ.get("DEBUG", "")
    debug_value = legacy_debug_value if legacy_debug_value.lower() in {"true", "false", "1", "0"} else "true"
DEBUG = debug_value.lower() in {"true", "1"}
ALLOWED_HOSTS = [
    host.strip()
    for host in os.environ.get("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")
    if host.strip()
]

# Cloudflare termina TLS y comunica el esquema original mediante
# X-Forwarded-Proto. Estas opciones solo aplican al entorno de producción.
if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    # El backend solo es accesible a través del proxy privado de Cloudflare.
    # Honrar X-Forwarded-Host evita que DRF publique enlaces de paginación con
    # el hostname interno del contenedor (por ejemplo, https://backend/...).
    USE_X_FORWARDED_HOST = os.environ.get("USE_X_FORWARDED_HOST", "true").lower() == "true"
    SECURE_SSL_REDIRECT = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = int(os.environ.get("SECURE_HSTS_SECONDS", "31536000"))
    SECURE_HSTS_INCLUDE_SUBDOMAINS = os.environ.get("SECURE_HSTS_INCLUDE_SUBDOMAINS", "false").lower() == "true"
    SECURE_CONTENT_TYPE_NOSNIFF = True


# Define las aplicaciones instaladas del proyecto. "daphne" va primero
# siguiendo la convencion de Channels: reemplaza el runserver de Django por
# uno que sirve ASGI+WebSockets, asi que tambien funciona en desarrollo
# local sin comandos extra.
INSTALLED_APPS = [
    "daphne",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "channels",
    "rest_framework",
    "corsheaders",
    "boldApp.core",
    "boldApp.autenticacion",
    "boldApp.workspace",
    "boldApp.administrativo",
    "boldApp.permisos",
    "boldApp.tareas",
    "boldApp.notificaciones",
    "boldApp.sugerencias",
    "boldApp.mensajeria",
    "boldApp.marcas",
    "boldApp.boveda",
    "boldApp.calendario",
    "boldApp.hojas",
    "boldApp.mcp",
    "boldApp.asistente",
]


# Define la cadena de middlewares, incluyendo CORS y whitenoise para estaticos.
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


ROOT_URLCONF = "config.urls"


# Define el motor de plantillas, requerido por el admin de Django.
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]


WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"


# Define la base de datos usando DATABASE_URL (PostgreSQL) con fallback a SQLite.
DATABASES = {
    "default": dj_database_url.config(
        default=f"sqlite:///{base_dir / 'db.sqlite3'}",
        # ASGI requests must release their thread's connection when they finish.
        conn_max_age=0,
    )
}


# Define el modelo de usuario personalizado del proyecto.
if DATABASES["default"]["ENGINE"] == "django.db.backends.sqlite3":
    # Local background saves must acquire the write lock before reading in an atomic block.
    DATABASES["default"].setdefault("OPTIONS", {}).update(transaction_mode="IMMEDIATE", timeout=20)

AUTH_USER_MODEL = "boldApp_core.UserAccount"


AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# Los hashes existentes siguen siendo verificables y se actualizan a Argon2
# automaticamente cuando el usuario vuelve a autenticarse.
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.Argon2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2SHA1PasswordHasher",
    "django.contrib.auth.hashers.BCryptSHA256PasswordHasher",
    "django.contrib.auth.hashers.ScryptPasswordHasher",
]


LANGUAGE_CODE = "es"
TIME_ZONE = "America/Guatemala"
USE_I18N = True
USE_TZ = True


# Define la configuracion de archivos estaticos servidos por WhiteNoise.
STATIC_URL = "static/"
STATIC_ROOT = base_dir / "staticfiles"
STORAGES = {
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    },
}


DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# Define los origenes permitidos para que el PWA (frontend) consuma la API.
cors_origins_env = os.environ.get(
    "CORS_ALLOWED_ORIGINS",
    "http://localhost:5174,http://127.0.0.1:5174,http://localhost:5173,http://127.0.0.1:5173",
)
CORS_ALLOWED_ORIGINS = [origin.strip() for origin in cors_origins_env.split(",") if origin.strip()]
CORS_ALLOW_ALL_ORIGINS = DEBUG and not CORS_ALLOWED_ORIGINS
CORS_ALLOW_HEADERS = (*default_headers, "x-assignment-id")
CORS_ALLOW_CREDENTIALS = True
CSRF_TRUSTED_ORIGINS = CORS_ALLOWED_ORIGINS


# Define la configuracion base de Django REST Framework.
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "boldApp.asistente.access.AssistantInternalAuthentication",
        "boldApp.mcp.authentication.McpInternalAuthentication",
        "boldApp.autenticacion.authentication.CookieSessionAuthentication",
        "rest_framework.authentication.SessionAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 25,
    # Los throttles de autenticacion usan request_ip() y no confian en
    # cabeceras reenviadas salvo que el tunel privado se habilite abajo.
    "NUM_PROXIES": int(os.environ.get("AUTH_NUM_PROXIES", "0" if DEBUG else "1")),
    "DEFAULT_THROTTLE_RATES": {
        "auth_login_ip": "20/15min",
        "auth_login_account": "5/15min",
        "auth_mfa": "5/5min",
        "auth_mfa_enrollment": "10/5min",
        "auth_recovery_ip": "10/hour",
        "auth_recovery_account": "3/hour",
        "auth_websocket_ticket": "30/min",
        "calendar_contacts": "60/min",
        "suggestions_create": "8/hour",
    },
}

# Autenticacion web. La inactividad queda modelada pero deshabilitada con 0.
AUTH_SESSION_COOKIE_NAME = os.environ.get("AUTH_SESSION_COOKIE_NAME", "bold_session")
AUTH_SESSION_IDLE_SECONDS = int(os.environ.get("AUTH_SESSION_IDLE_SECONDS", "0"))
AUTH_SESSION_CUTOFF_TIME = os.environ.get("AUTH_SESSION_CUTOFF_TIME", "07:00")
AUTH_SESSION_TIME_ZONE = os.environ.get("AUTH_SESSION_TIME_ZONE", "America/Guatemala")
AUTH_SESSION_COOKIE_SAMESITE = os.environ.get("AUTH_SESSION_COOKIE_SAMESITE", "Lax")
CSRF_COOKIE_SAMESITE = AUTH_SESSION_COOKIE_SAMESITE
CSRF_COOKIE_SECURE = not DEBUG
AUTH_MFA_REQUIRED = os.environ.get("AUTH_MFA_REQUIRED", "false").lower() == "true"

# The public resource URL binds OAuth tokens to this BOLD installation.
MCP_PUBLIC_ORIGIN = os.environ.get("MCP_PUBLIC_ORIGIN", os.environ.get("FRONTEND_URL", "http://localhost:5174"))
MCP_ENABLED = os.environ.get("MCP_ENABLED", "false").lower() == "true"
AUTH_CHALLENGE_TTL_SECONDS = int(os.environ.get("AUTH_CHALLENGE_TTL_SECONDS", "3600"))
AUTH_INVITATION_TTL_SECONDS = int(os.environ.get("AUTH_INVITATION_TTL_SECONDS", "259200"))
AUTH_WEBSOCKET_TICKET_TTL_SECONDS = int(os.environ.get("AUTH_WEBSOCKET_TICKET_TTL_SECONDS", "45"))
ADMIN_STEP_UP_MFA_SECONDS = int(os.environ.get("ADMIN_STEP_UP_MFA_SECONDS", "600"))
ADMIN_TEMPORARY_PASSWORD_ENABLED = os.environ.get(
    "ADMIN_TEMPORARY_PASSWORD_ENABLED", "false"
).lower() == "true"
PERMISSIONS_STEP_UP_MFA_SECONDS = int(os.environ.get("PERMISSIONS_STEP_UP_MFA_SECONDS", "600"))
PERMISSIONS_AUTHORITY_MAX_SECONDS = int(os.environ.get("PERMISSIONS_AUTHORITY_MAX_SECONDS", "7776000"))
SEED_DEMO_ACCOUNTS = os.environ.get("SEED_DEMO_ACCOUNTS", "true" if DEBUG else "false").lower() == "true"
SEED_PRIVILEGED_DEMO_ACCOUNTS = os.environ.get("SEED_PRIVILEGED_DEMO_ACCOUNTS", "false").lower() == "true"
AUTH_ENCRYPTION_KEY = os.environ.get("AUTH_ENCRYPTION_KEY", "")
# Explicit per-device consent is still required. No provider keys enter the client.
WEB_PUSH_ENABLED = os.environ.get("WEB_PUSH_ENABLED", "false").lower() in {"true", "1"}
WEB_PUSH_PUBLIC_KEY = os.environ.get("WEB_PUSH_PUBLIC_KEY", "")
WEB_PUSH_PRIVATE_KEY = os.environ.get("WEB_PUSH_PRIVATE_KEY", "")
WEB_PUSH_SUBJECT = os.environ.get("WEB_PUSH_SUBJECT", "mailto:soporte@bold.gt")
TRUST_CLOUDFLARE_CONNECTING_IP = os.environ.get(
    "TRUST_CLOUDFLARE_CONNECTING_IP", "false"
).lower() == "true"
EMAIL_BACKEND = os.environ.get("EMAIL_BACKEND", "django.core.mail.backends.console.EmailBackend")
DEFAULT_FROM_EMAIL = os.environ.get("DEFAULT_FROM_EMAIL", "no-reply@bold.gt")
EMAIL_HOST = os.environ.get("EMAIL_HOST", "localhost")
EMAIL_PORT = int(os.environ.get("EMAIL_PORT", "587"))
EMAIL_HOST_USER = os.environ.get("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = os.environ.get("EMAIL_USE_TLS", "true").lower() == "true"
EMAIL_USE_SSL = os.environ.get("EMAIL_USE_SSL", "false").lower() == "true"
EMAIL_TIMEOUT = int(os.environ.get("EMAIL_TIMEOUT", "10"))
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:5174")
GOOGLE_WORKSPACE_CLIENT_ID = os.environ.get("GOOGLE_WORKSPACE_CLIENT_ID", "")
GOOGLE_WORKSPACE_CLIENT_SECRET = os.environ.get("GOOGLE_WORKSPACE_CLIENT_SECRET", "")
GOOGLE_WORKSPACE_COMPANY_DOMAIN = os.environ.get("GOOGLE_WORKSPACE_COMPANY_DOMAIN", "bold.gt")
# Production is served through the same public origin as the frontend (Worker).
# Never infer OAuth destinations from a request's Host header.
GOOGLE_WORKSPACE_REDIRECT_URI = os.environ.get("GOOGLE_WORKSPACE_REDIRECT_URI", "").strip() or (
    "http://localhost:8000/api/v2/workspace/oauth/callback/" if DEBUG
    else FRONTEND_URL.rstrip("/") + "/api/v2/workspace/oauth/callback/"
)


# Define la configuracion de Celery para la entrega asincrona de webhooks.
# REDIS_URL apunta al contenedor Redis en Oracle; si la variable no
# existe, las tareas corren en modo "eager" (sincrono, dentro del mismo
# proceso) para que la demo local funcione sin infraestructura.
redis_url = os.environ.get("REDIS_URL", "redis://localhost:6379/0")
CELERY_BROKER_URL = redis_url
CELERY_RESULT_BACKEND = redis_url
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE = TIME_ZONE
CELERY_TASK_ALWAYS_EAGER = os.environ.get(
    "CELERY_TASK_ALWAYS_EAGER",
    "true" if "REDIS_URL" not in os.environ else "false",
).lower() == "true"
CELERY_TASK_EAGER_PROPAGATES = False
HUBSPOT_INBOUND = {
    key: os.environ.get('HUBSPOT_INBOUND_' + key.upper(), '').strip()
    for key in ('portal', 'account', 'channel', 'unit', 'token', 'start')
}
# Separate opt-in. It must never enable the scheduler or broaden a metadata-only install.
HUBSPOT_INBOUND_CONTACTS = os.environ.get('HUBSPOT_INBOUND_CONTACTS') == '1'

CELERY_BEAT_SCHEDULE = {
    "sync-meet-history": {"task": "boldApp.workspace.tasks.schedule_meet_sync", "schedule": 60.0},
    "recover-web-push": {"task": "boldApp.notificaciones.tasks.drain_web_push", "schedule": 30.0},
    "run-channel-automations": {"task": "boldApp.mensajeria.automation_tasks.run_channel_automations", "schedule": 60.0},
    "recover-media-uploads": {"task": "boldApp.mensajeria.upload_tasks.drain_media_uploads", "schedule": 60.0},
    "cleanup-phone-transfers": {"task": "boldApp.mensajeria.phone_views.cleanup_phone_transfers", "schedule": 60.0},
    "recover-sheet-sync": {"task": "boldApp.hojas.tasks.recover_pending", "schedule": 15.0},
    "send-calendar-reminders": {
        "task": "boldApp.calendario.tasks.send_calendar_reminders",
        "schedule": 60.0,
    },
    "generate-recurring-tasks": {
        "task": "boldApp.tareas.recurrence.generate_recurring_tasks",
        "schedule": 60.0,
    },
    "refresh-calendar-presence": {
        "task": "boldApp.calendario.tasks.refresh_calendar_presence",
        "schedule": 120.0,
    },
    "cleanup-calendar-drafts": {
        "task": "boldApp.calendario.tasks.cleanup_calendar_drafts",
        "schedule": 60.0,
    },
}
SHEETS_ENGINE_URL = os.environ.get("SHEETS_ENGINE_URL", "http://127.0.0.1:8010")
SHEETS_ENGINE_TOKEN = os.environ.get("SHEETS_ENGINE_TOKEN", SECRET_KEY if DEBUG else "")
SHEETS_AGENDA_SOURCE = os.environ.get("SHEETS_AGENDA_SOURCE", "")
# En producción Sheets permanece cerrado hasta configurar las unidades del piloto.
SHEETS_PILOT_ENABLED = os.environ.get("SHEETS_PILOT_ENABLED", "false" if DEBUG else "true").lower() in {"true", "1"}
SHEETS_PILOT_UNIT_IDS = tuple(value.strip().lower() for value in os.environ.get("SHEETS_PILOT_UNIT_IDS", "").split(",") if value.strip())
if all(HUBSPOT_INBOUND.values()):
    CELERY_BEAT_SCHEDULE['hubspot-inbound'] = {
        'task': 'boldApp.mensajeria.hubspot_inbound.poll_inbound',
        'schedule': 30.0, 'options': {'expires': 29},
    }

# Chat/Slack are available organization-wide. An explicit restricted rollout
# remains supported for isolated staging or an operational rollback.
MESSAGING_PILOT_ENABLED = os.environ.get("MESSAGING_PILOT_ENABLED", "false").lower() in {"true", "1"}
MESSAGING_PILOT_UNIT_IDS = tuple(value.strip().lower() for value in os.environ.get("MESSAGING_PILOT_UNIT_IDS", "").split(",") if value.strip())

# Internal logical budgets, not a measurement/guarantee of Google/Oracle bills.
# Invalid/zero limits fail startup instead of silently disabling protection.
def _messaging_limit(name, default):
    from django.core.exceptions import ImproperlyConfigured
    raw = os.environ.get(name, str(default))
    if not raw.isascii() or not raw.isdecimal() or int(raw) <= 0:
        raise ImproperlyConfigured(f'{name} debe ser un entero positivo.')
    return int(raw)

MESSAGING_STORAGE_ACCOUNT_BYTES = _messaging_limit('MESSAGING_STORAGE_ACCOUNT_BYTES', 256 * 1024 * 1024)
MESSAGING_STORAGE_TOTAL_BYTES = _messaging_limit('MESSAGING_STORAGE_TOTAL_BYTES', 2 * 1024 * 1024 * 1024)
MESSAGING_UPLOAD_ACCOUNT_MAX_RECORDS = _messaging_limit('MESSAGING_UPLOAD_ACCOUNT_MAX_RECORDS', 20000)
MESSAGING_UPLOAD_MAX_RECORDS = _messaging_limit('MESSAGING_UPLOAD_MAX_RECORDS', 100000)
MESSAGING_AUTOMATIONS_ENABLED = os.environ.get('MESSAGING_AUTOMATIONS_ENABLED', 'false').lower() in {'true', '1'}
MESSAGING_AUTOMATION_ACCOUNT_RULES = _messaging_limit('MESSAGING_AUTOMATION_ACCOUNT_RULES', 20)
MESSAGING_AUTOMATION_MAX_RULES = _messaging_limit('MESSAGING_AUTOMATION_MAX_RULES', 200)
MESSAGING_AUTOMATION_ACCOUNT_RECORDS = _messaging_limit('MESSAGING_AUTOMATION_ACCOUNT_RECORDS', 10000)
MESSAGING_AUTOMATION_MAX_RECORDS = _messaging_limit('MESSAGING_AUTOMATION_MAX_RECORDS', 100000)

# Presence has its own namespace; do not change authentication/throttling caches.
CACHES = {
    "default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"},
    "presence": {"BACKEND": "django.core.cache.backends.redis.RedisCache", "LOCATION": redis_url,
                 "KEY_PREFIX": "bold-presence", "OPTIONS": {"socket_connect_timeout": 2, "socket_timeout": 2}}
        if os.environ.get("REDIS_URL") else {"BACKEND": "django.core.cache.backends.locmem.LocMemCache", "LOCATION": "bold-presence"},
}
for cache_name in ('mcp', 'support', 'inbound'):
    CACHES[cache_name] = {
        'BACKEND': 'django.core.cache.backends.redis.RedisCache', 'LOCATION': redis_url,
        'KEY_PREFIX': 'bold-' + cache_name,
        'OPTIONS': {'socket_connect_timeout': 2, 'socket_timeout': 2},
    } if os.environ.get('REDIS_URL') else {
        'BACKEND': 'django.core.cache.backends.locmem.LocMemCache', 'LOCATION': 'bold-' + cache_name,
    }


# Define la capa de canales de Django Channels (push en vivo por WebSocket).
# En desarrollo sin REDIS_URL, la capa en memoria permite probar HTTP y
# WebSockets con el proceso unico de runserver sin instalar Redis. Produccion y
# cualquier entorno que defina REDIS_URL siguen usando la capa compartida de
# Redis, necesaria cuando hay mas de un proceso o instancia.
if "REDIS_URL" not in os.environ:
    CHANNEL_LAYERS = {
        "default": {
            "BACKEND": "channels.layers.InMemoryChannelLayer",
        },
    }
else:
    CHANNEL_LAYERS = {
        "default": {
            "BACKEND": "channels_redis.core.RedisChannelLayer",
            "CONFIG": {
                "hosts": [redis_url],
            },
        },
    }

# Editores propios activos; el visor publicado queda conservado para reactivarlo.
GOOGLE_WORKSPACE_EDITORS_ENABLED = os.environ.get("GOOGLE_WORKSPACE_EDITORS_ENABLED", "true").lower() in {"true", "1"}

# Rich-text images arrive as base64 JSON, rather than multipart file fields.
DATA_UPLOAD_MAX_MEMORY_SIZE = None
FILE_UPLOAD_HANDLERS = ['boldApp.core.memory_uploads.MemoryOnlyUploadHandler']

# Local support runs through the account signed into Codex, never a Platform API key.
BOLD_SUPPORT_ENABLED = os.environ.get('BOLD_SUPPORT_ENABLED', 'false').lower() == 'true'
BOLD_SUPPORT_CODEX_BINARY = os.environ.get('BOLD_SUPPORT_CODEX_BINARY', 'codex')
BOLD_SUPPORT_UNIT_ID = os.environ.get('BOLD_SUPPORT_UNIT_ID', '')
BOLD_SUPPORT_MODEL = os.environ.get('BOLD_SUPPORT_MODEL', 'gpt-6-luna')
BOLD_SUPPORT_DAILY_LIMIT = int(os.environ.get('BOLD_SUPPORT_DAILY_LIMIT', '100'))
BOLD_SUPPORT_USER_DAILY_LIMIT = int(os.environ.get('BOLD_SUPPORT_USER_DAILY_LIMIT', '20'))

# Fail closed until the exact IT department identifiers are configured.
BOLD_ASSISTANT_ENABLED = os.environ.get('BOLD_ASSISTANT_ENABLED', 'false').lower() == 'true'
BOLD_ASSISTANT_PILOT_UNIT_IDS = tuple(value.strip().lower() for value in os.environ.get('BOLD_ASSISTANT_PILOT_UNIT_IDS', '').split(',') if value.strip())

REPORTS_PILOT_ENABLED = os.environ.get('REPORTS_PILOT_ENABLED', 'false').lower() == 'true'
VAULT_IT_UNIT_ID = os.environ.get("VAULT_IT_UNIT_ID", "").strip().lower()
MEET_HISTORY_IT_UNIT_ID = os.environ.get("MEET_HISTORY_IT_UNIT_ID", "").strip().lower() or VAULT_IT_UNIT_ID
VAULT_KEYS = tuple(key.strip() for key in os.environ.get("BOLD_VAULT_KEYS", "").split(",") if key.strip())
REPORTS_PILOT_UNIT_IDS = tuple(value.strip().lower() for value in os.environ.get('REPORTS_PILOT_UNIT_IDS', '').split(',') if value.strip())
