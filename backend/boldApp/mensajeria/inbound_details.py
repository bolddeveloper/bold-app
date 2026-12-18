"""Read-only, opt-in summary for BOLD's internal Inbound notices."""
import re

from django.utils.dateparse import parse_datetime
from django.utils.timezone import is_aware
import requests

URL = 'https://api.hubapi.com/crm/v3/objects/contacts/batch/read'
SERVICE = 'servicios_que_necesita_el_cliente'
PREFERENCE = 'bold__canal_de_contacto_preferido'
FIELDS = ('firstname', 'company', SERVICE, PREFERENCE)
SERVICES = {
    'marketing_digital': 'Marketing Digital', 'ecommerce': 'E-Commerce',
    'lead_generation': 'Lead Generation', 'hubspot': 'HubSpot', 'seo_aeo': 'SEO & AEO',
    'branding': 'Branding', 'acompanamiento_hubspot': 'Acompañamiento HubSpot',
    'sistema_gtm': 'Sistema GTM', 'gtm': 'Sistema GTM', 'otro': 'Otro',
}
PREFERENCES = {'whatsapp': 'WhatsApp', 'llamada': 'Llamada', 'correo': 'Correo',
               'correo_electronico': 'Correo', 'email': 'Correo'}


def read_contacts(token, ids):
    """HubSpot batch/read uses POST for a read. Never request phone, email or free text."""
    contacts = {}
    for offset in range(0, len(ids), 100):
        batch = ids[offset:offset + 100]
        response = requests.post(
            URL, headers={'Authorization': f'Bearer {token}'}, timeout=(3, 8), allow_redirects=False,
            json={'inputs': [{'id': item} for item in batch],
                  'properties': list(FIELDS), 'propertiesWithHistory': list(FIELDS)})
        if response.status_code != 200:
            raise ValueError('contacts_unavailable')
        data = response.json()
        if not isinstance(data, dict) or not isinstance(data.get('results'), list):
            raise ValueError('invalid_contacts')
        for row in data['results']:
            if (isinstance(row, dict) and str(row.get('id')) in batch and not row.get('archived')
                    and isinstance(row.get('properties'), dict)
                    and isinstance(row.get('propertiesWithHistory'), dict)):
                contacts[str(row['id'])] = row
    return contacts


def recent_value(row, key, start, now):
    """Skip pre-existing fields, including interests retained from previous visits."""
    value = row['properties'].get(key)
    history = row['propertiesWithHistory'].get(key)
    if not isinstance(value, str) or not value or not isinstance(history, list):
        return ''
    for change in history:
        if not isinstance(change, dict) or change.get('value') != value:
            continue
        try:
            stamp = parse_datetime(change.get('timestamp'))
        except (ValueError, TypeError):
            continue
        if stamp and is_aware(stamp) and start <= stamp <= now:
            return value.strip()
    return ''


def labels(raw, choices):
    allowed = {**choices, **{label.casefold(): label for label in choices.values()}}
    values = (allowed.get(part.strip().casefold()) for part in raw.split(';'))
    return ', '.join(dict.fromkeys(value for value in values if value))


def contact_lines(row, start, now):
    values = {key: recent_value(row, key, start, now) for key in FIELDS}
    lines = []
    for key, label in (('firstname', 'Nombre'), ('company', 'Empresa')):
        text = values[key]
        if re.fullmatch(r"[\w '&’(),-]{1,80}", text) and not re.search(r'\d{5}', text):
            lines.append(f'{label} · {text}')
    for key, label, choices in ((SERVICE, 'Servicio', SERVICES), (PREFERENCE, 'Canal preferido', PREFERENCES)):
        value = labels(values[key], choices)
        if value:
            lines.append(f'{label} · {value}')
    return lines
