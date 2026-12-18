"""Prepare an inactive, worker-only connection on Oracle. Never print an API key."""
import argparse
import datetime
import getpass
import json
import os
from pathlib import Path
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import uuid


class DirectOnly(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def metadata(path, token):
    url = 'https://api.hubapi.com/conversations/v3/conversations/' + path
    request = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + token})
    client = urllib.request.build_opener(urllib.request.ProxyHandler({}), DirectOnly)
    try:
        with client.open(request, timeout=10) as response:
            return json.load(response)
    except urllib.error.HTTPError as exc:
        sys.exit(f'HubSpot HTTP {exc.code}. No se guardó la clave.')
    except (OSError, ValueError):
        sys.exit('No se pudo verificar HubSpot. No se guardó la clave.')


def prepare():
    parser = argparse.ArgumentParser()
    for key in ('portal', 'account', 'unit', 'channel'):
        parser.add_argument('--' + key, required=True, type=uuid.UUID if key in ('unit', 'channel') else int)
    args = parser.parse_args()
    target = Path('/etc/bold-app/inbound.env')
    if os.geteuid() or not target.parent.is_dir() or target.exists():
        sys.exit('Se requiere un directorio privado y un archivo nuevo. No se sobrescribió nada.')
    token = (getpass.getpass('Clave de solo lectura: ') if sys.stdin.isatty() else sys.stdin.readline()).strip()
    if not re.fullmatch(r'[A-Za-z0-9._-]{20,500}', token):
        sys.exit('Formato no válido. No se guardó la clave.')
    account = metadata(f'channel-accounts/{args.account}', token)
    inbox = str(account.get('inboxId'))
    if (str(account.get('id')) != str(args.account) or str(account.get('channelId')) != '1000'
            or not inbox.isdecimal() or account.get('authorized') is False):
        sys.exit('La cuenta no corresponde al canal de chat web. No se guardó la clave.')
    # Check the query contract without loading any historical messages.
    now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')
    result = metadata('threads?' + urllib.parse.urlencode(dict(
        inboxId=inbox, limit=1, sort='latestMessageTimestamp', latestMessageTimestampAfter=now)), token)
    if not isinstance(result.get('results'), list):
        sys.exit('No se pudo comprobar la bandeja. No se guardó la clave.')
    content = ''.join(f'HUBSPOT_INBOUND_{key.upper()}={value}\n' for key, value in vars(args).items())
    content += 'HUBSPOT_INBOUND_START=\nHUBSPOT_INBOUND_TOKEN=' + token + '\n'
    fd = os.open(target, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, 'w') as file:
        file.write(content)
        file.flush()
        os.fsync(file.fileno())
    print('Clave comprobada. Conexión en pausa. Bandeja', inbox, '· chat web', args.account)


if __name__ == '__main__':
    prepare()
