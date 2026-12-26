"""Run as an ordinary user. Uses only generated keys and a disposable loopback cluster."""
from pathlib import Path
import os
import socket
import subprocess as sp
import tempfile
from backup import backup

env = {k: v for k, v in os.environ.items() if not k.upper().startswith('PG')}
with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    db = root / 'cluster'
    vault = root / 'vault'
    vault.mkdir()
    key, cert = root / 'temp.key', root / 'temp.crt'
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = str(sock.getsockname()[1])
    env.update(PGHOST='127.0.0.1', PGPORT=port, PGUSER='drill', PGDATABASE='postgres',
               PGPASSWORD=os.urandom(32).hex(), PGSSLMODE='disable')

    def run(*cmd, data=None, check=True):
        return sp.run(cmd, input=data, env=env, check=check, timeout=90,
                      stdout=sp.PIPE, stderr=sp.DEVNULL)

    run('openssl', 'req', '-new', '-x509', '-newkey', 'rsa:3072', '-nodes',
        '-days', '3', '-subj', '/CN=LocalDrill', '-keyout', key, '-out', cert)
    pw = root / 'temporary.pw'
    pw.write_text(env['PGPASSWORD']+'\n',encoding='ascii')
    run('initdb', '-D', db, '-U', 'drill', '-A', 'scram-sha-256',
        f'--pwfile={pw}', '--locale=C', '--encoding=UTF8')
    pw.unlink()
    sockets = '' if os.name == 'nt' else f' -k "{root}"'
    run('pg_ctl', '-D', db, '-l', root / 'server.log', '-o',
        f'-h 127.0.0.1 -p {port}{sockets}', '-w', 'start')
    try:
        run('psql', '-X', '-v', 'ON_ERROR_STOP=1', '-c', """
          create schema auth;
          create schema pypath_private;
          create table auth.users(id int primary key);
          create table auth.sessions(id int);
          create table public.notes(owner_id int references auth.users, body text);
          create table pypath_private.example(id int);
          insert into auth.users values (1);
          insert into auth.sessions values (1);
          insert into public.notes values (1,'synthetic note');
          insert into pypath_private.example values (2);
        """)
        archive = backup(vault, cert, 'postgres', env)
        decrypt = ['openssl','cms','-decrypt','-binary','-inform','DER',
                   '-recip',cert,'-inkey',key]
        ciphertext = archive.read_bytes()
        plain = run(*decrypt, data=ciphertext).stdout
        if not plain.startswith(b'PGDMP'):
            raise RuntimeError('Archive format')
        run('createdb', 'restored')
        # Match the recovery guide: read a verified, seekable archive. A schema
        # selected explicitly by pg_dump can include CREATE SCHEMA public.
        dump = root / 'synthetic.dump'
        dump.write_bytes(plain)
        inventory = run('pg_restore', '--list', dump).stdout.splitlines()
        if any(b' SCHEMA - public ' in line for line in inventory):
            # Only the newly created, empty local drill database. No CASCADE.
            run('psql', '-X', '-d', 'restored', '-v', 'ON_ERROR_STOP=1',
                '-c', 'DROP SCHEMA public RESTRICT')
        restore = sp.run(['pg_restore','--exit-on-error','--single-transaction',
                          '--no-owner','--no-privileges','-d','restored',dump],
                         env=env, capture_output=True, timeout=90)
        if restore.returncode:
            # Keep SQL, paths, row data and credentials out of CI output.
            if b'already exists' in restore.stderr:
                raise RuntimeError('Object conflict')
            if b'does not exist' in restore.stderr:
                raise RuntimeError('Missing prerequisite')
            if b'permission denied' in restore.stderr:
                raise PermissionError('Restore access')
            raise RuntimeError('Restore failed')
        result = run('psql','-XAt','-d','restored','-c',"""
          select body,example.id,(select count(*) from auth.sessions)
          from public.notes join auth.users on owner_id=users.id
          cross join pypath_private.example;
        """)
        if result.stdout.strip() != b'synthetic note|2|0':
            raise RuntimeError('Restored records')
        if run(*decrypt, data=ciphertext[:-10], check=False).returncode == 0:
            raise RuntimeError('Truncated archive accepted')
        try:
            backup(vault, cert, 'missing_database', env)
        except (RuntimeError, sp.CalledProcessError):
            pass
        else:
            raise RuntimeError('Failed dump accepted')
        if list(vault.iterdir()) != [archive]:
            raise RuntimeError('Unexpected partial output')
        print('Synthetic encrypted restore, exclusions, truncation and failure cleanup passed')
    finally:
        run('pg_ctl','-D',db,'-m','fast','-w','stop')
