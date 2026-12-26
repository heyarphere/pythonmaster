"""Run as an ordinary user. Uses only generated keys and a disposable loopback cluster."""
from pathlib import Path
import json
import re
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
        repo = Path(__file__).resolve().parents[2]
        backend = repo / 'backend'

        def sql(database, statement):
            return run('psql', '-XAtq', '-v', 'ON_ERROR_STOP=1', '-d', database,
                       data=statement.encode('utf-8')).stdout

        def migration(name):
            return (backend / 'supabase/migrations' / (name + '.sql')).read_text(encoding='utf-8')

        mock = (repo / '.github/ci/mock-auth.sql').read_text(encoding='utf-8')
        sql('postgres', mock)
        for name in ('schema', 'quizzes', 'hub', 'awards', 'google-profile',
                     'public-profile', 'resource-links', 'learning-events'):
            sql('postgres', migration(name))

        # Align only empty fixture lessons, before creating assessment keys.
        course = json.loads((repo / 'frontend/content/course.json').read_text(encoding='utf-8'))
        lessons = [{k: row[k] for k in ('id', 'parent_id', 'title')}
                   for row in course if row['kind'] == 'lesson']
        payload = json.dumps(lessons).replace("'", "''")
        sql('postgres', f"""
            update public.lessons l set id=c.id
            from jsonb_to_recordset('{payload}'::jsonb) as c(id uuid,parent_id uuid,title text)
            where l.kind='lesson' and l.title=c.title and l.parent_id=c.parent_id and l.id<>c.id;
        """)
        sql('postgres', migration('assessed-awards'))
        for name, count in [('batch1', 14), ('batch2', 14), ('batch3', 14),
                            ('batch4', 12), ('upgrade20', 20)]:
            script = migration(name)
            block = script if name == 'batch1' else script.split('where (r->>0)::uuid in (')[1].split(');')[0]
            ids = re.findall("'([a-f0-9-]{36})'", block)
            if len(ids) != count or len(set(ids)) != count:
                raise RuntimeError('Unexpected synthetic assessment count')
            rows = json.dumps([[uid, [0, 1, 2, 0, 1], [1, 2, 3, 4],
                                ['demo1', 'demo2', 'demo3', 'demo4']] for uid in ids])
            if name == 'batch1':
                sql('postgres', script)
                sql('postgres', f"""
                    insert into pypath_private.batch1 select (r->>0)::uuid,r->1,r->2,r->3
                    from jsonb_array_elements('{rows}'::jsonb) r;
                """)
            else:
                sql('postgres', f"begin; set local pypath.{name}_seed = '{rows}';\n" + script + "\ncommit;")

        fixture = (backend / 'tests/prior_records.sql').read_text(encoding='utf-8')
        sql('postgres', "set pypath.synthetic_drill = 'disposable';\n" + fixture)
        sql('postgres', 'create table auth.sessions(id int); insert into auth.sessions values (1);')

        def records(database):
            # Use fixed table names. Keep complete rows in memory and out of logs.
            tables = ['auth.users', 'public.profiles', 'public.lessons', 'public.user_progress',
                      'public.pypath_awards', 'public.study_fields', 'public.learning_events',
                      'pypath_private.batch1']
            return [sql(database, f'select to_jsonb(t)::text from {table} t order by 1;')
                    for table in tables]

        expected = records('postgres')
        if not all(expected):
            raise RuntimeError('Empty recovery fixture')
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
        if sql('restored', 'select count(*) from auth.sessions;').strip() != b'0':
            raise RuntimeError('Transient sessions restored')
        if records('restored') != expected:
            raise RuntimeError('Restored records differ')
        for name in ('compact', 'certificate-verification'):
            sql('restored', migration(name))
            if records('restored') != expected:
                raise RuntimeError('Records changed after ' + name)
            print(name, 'preserved restored learner and award records')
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
