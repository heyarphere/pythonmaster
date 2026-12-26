"""Operator-run only. No uploads, passwords in arguments or automatic pruning."""
import os
from pathlib import Path
import subprocess as sp
import sys
from datetime import datetime, timezone
from uuid import uuid4

SCHEMAS = ('public', 'pypath_private', 'auth')
SKIP = ('sessions', 'refresh_tokens', 'flow_state', 'one_time_tokens',
        'audit_log_entries', 'mfa_challenges', 'oauth_authorizations')


def backup(folder, cert, connect, env):
    if not Path(folder).is_absolute():
        raise ValueError('Choose an absolute destination')
    folder = Path(folder).resolve(strict=True)
    cert = Path(cert).resolve(strict=True)
    if not folder.is_dir() or any((d / '.git').exists() for d in (folder, *folder.parents)):
        raise ValueError('Use a private folder outside any checkout')
    if folder == cert.parent or folder in cert.parents:
        raise ValueError('Keep the recipient certificate separate')
    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    final = folder / f'pypath-{stamp}-{uuid4().hex}.cms'
    temp = final.with_suffix('.partial')
    options = dict(env=env, stderr=sp.DEVNULL)
    dump = ['pg_dump', '--no-password', '--format=custom', '--strict-names',
            '--lock-wait-timeout=15s', '--dbname', connect]
    dump.extend('--schema=' + s for s in SCHEMAS)
    dump.extend('--exclude-table-data=auth.' + t for t in SKIP)
    encrypt = ['openssl', 'cms', '-encrypt', '-binary', '-outform', 'DER',
               '-aes-256-gcm', '-recip', str(cert), '-keyopt', 'rsa_padding_mode:oaep',
               '-keyopt', 'rsa_oaep_md:sha256']
    sp.run(['openssl', 'x509', '-in', str(cert), '-checkend', '86400', '-noout'],
           check=True, stdout=sp.DEVNULL, **options)
    try:
        with temp.open('xb') as out, sp.Popen(dump, stdout=sp.PIPE, **options) as source:
            try:
                sp.run(encrypt, stdin=source.stdout, stdout=out, timeout=1800,
                       check=True, **options)
                if source.wait(timeout=20) or out.tell() == 0:
                    raise RuntimeError('Incomplete backup')
                out.flush()
                os.fsync(out.fileno())
            finally:
                if source.poll() is None:
                    source.kill()
        temp.replace(final)
        return final
    finally:
        temp.unlink(missing_ok=True)


if __name__ == '__main__':
    try:
        home = Path(os.environ['APPDATA']) / 'PyPathBackup'
        env = {k: v for k, v in os.environ.items() if not k.upper().startswith('PG')}
        env.update(PGSERVICEFILE=str(home / 'pg_service.conf'),
                   PGPASSFILE=str(home / 'pgpass.conf'), PGCONNECT_TIMEOUT='15')
        backup((home / 'destination.txt').read_text(encoding='utf-8-sig').strip(),
               home / 'recipient.crt', 'service=pypath_backup sslmode=verify-full', env)
    except Exception:
        if '--notify' in sys.argv and os.name == 'nt':
            sp.run(['msg.exe', os.environ['USERNAME'], '/TIME:120',
                    'PyPath backup failed. Check the backup task and private settings.'],
                   stdout=sp.DEVNULL, stderr=sp.DEVNULL, check=False)
        sys.exit('PyPath backup failed. Check storage, tools, certificate and service settings privately.')
    print('Encrypted PyPath archive created. Verify off-device sync separately.')
