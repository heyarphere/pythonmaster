# PyPath database backup and recovery

This optional Windows job uses an existing computer and private storage. There is no scheduled upload from GitHub. Merging does not install a task, start a dump or change Supabase. Do not enable real backups until an isolated restore has passed and the operator approves access, destination, retention and deletion procedures.

## Scope and limits

- One consistent PostgreSQL custom archive for public, pypath_private and auth. Includes personal information, password hashes, potentially sensitive authentication material, learning records, awards and private grading data. See SKIP in backup.py for excluded transient and audit rows. Treat even a test export of real data as confidential.
- This is a selective logical export. It cannot restore an entire hosted project. It omits Storage files, other schemas, global roles, external identities at providers, dashboard settings, API credentials managed outside the schemas and Cloudflare D1. Inventory files and configuration separately. Recreate provider settings securely.
- OpenSSL CMS uses AES-256-GCM and RSA-OAEP. Only the recipient certificate is needed during backup. CMS here buffers the compressed archive in memory, so test available RAM and disk space on a representative synthetic copy. The archive is encrypted but its sender is not authenticated. Protect the destination from unauthorized writes and use versioning.
- Daily at 19:00 computer-local time is a suggestion. The task needs the signed-in Windows session, power, network, reachable storage and adequate space. Catch-up is best effort. There is no guaranteed recovery point. Network or storage usage may cost money. No automatic deletion, 30-day promise or uptime monitor.

## First run a disposable drill

Use a normal user, Python 3.11+, PostgreSQL client and server tools on PATH and OpenSSL 3+ with CMS AES-GCM support. Use a private temporary directory outside all Git checkouts. Run python backend/backup/drill.py. The drill creates a temporary password-protected loopback cluster, uses synthetic rows and temporary keys, encrypts a dump, decrypts and restores it into a fresh database and checks records, session exclusion, truncation and failed-dump cleanup. It neither uses pgpass.conf nor contacts a remote service. CI runs this in a network namespace with loopback only. Do not run this against a hosted database.

## Operator setup on a separate staging project

1. Use a dedicated, access-controlled ordinary Windows account. Choose a private, versioned backup destination on a separate disk or private sync service outside Git and public web roots. Confirm capacity and who can read or replace files. Never use GitHub artifacts, a repository or an unrestricted link. Keep credentials and keys outside synced folders. If your home folder is a Git checkout, use another Windows account or a separate protected location.
2. On a trusted recovery machine in a secure offline location, create the recovery key with a strong passphrase entered interactively. Never paste the passphrase, private key or database connection details into chat, logs or GitHub. Keep two protected offline recovery copies separate from your backups. Losing the key or passphrase makes recovery impossible. Keep old keys until the corresponding backups expire.

       openssl req -new -x509 -newkey rsa:3072 -days 365 -subj "/CN=PyPath Backup" -keyout recovery.key -out recipient.crt

3. Create %APPDATA%\PyPathBackup on the backup PC with access restricted to that Windows account and trusted administrators. Copy only the reviewed backup.py and public recipient.crt into it. Verify the public certificate fingerprint against the recovery machine using openssl x509 -in recipient.crt -noout -fingerprint -sha256. Replace the certificate before expiry. Write the absolute path of the existing private archive directory to destination.txt in UTF-8 without quotes. Do not store the key here.
4. In Supabase select a separate synthetic staging project, open Connect and view connection parameters. Prefer Direct connection or Session pooler on port 5432. Avoid transaction pooling. Check Database → Settings for the SSL certificate. Store the trusted CA locally and verify hostname compatibility. Keep verify-full enabled. Use a dedicated read-only role with sufficient access to export every intended table including RLS tables. Have the owner review access. Do not widen grants or disable RLS just to make a dump pass.
5. In that protected folder create pg_service.conf using the template below. Replace placeholders locally. Do not include passwords. Use a pg_dump version matching the server major if possible, never older.

       [pypath_backup]
       host=STAGING_HOST
       port=5432
       dbname=postgres
       user=STAGING_BACKUP_ROLE
       sslmode=verify-full
       sslrootcert=C:/PRIVATE/PATH/ca.crt

6. In the same folder use a private editor to create pgpass.conf with one exact host:port:database:user:password record. Avoid wildcards. Escape backslashes and colons per PostgreSQL documentation. Never put credentials on a command line. Check Windows file permissions. Review the PATH used by the task so only trusted executables can run.
7. With synthetic staging data only, run python -I "$env:APPDATA\PyPathBackup\backup.py" from PowerShell. Confirm a new .cms file appeared, the private second copy completed and an isolated recovery succeeds. No successful exit alone proves recoverability. If Supabase denies managed-schema access, stop and record the gap. Do not silently drop schemas.
8. Once explicitly approved, run the reviewed schedule.ps1 from PowerShell to register the daily task. Do not run scripts from an auto-updating checkout. Task Scheduler → Task Scheduler Library → PyPath encrypted backup → Run. Check Last Run Result and verify a new file on the second device. In staging simulate failure by temporarily pointing destination.txt at a nonexistent folder, confirm a nonzero result and desktop alert, then restore the setting. Disable the task from the same screen to pause it. Failure alerts use Windows msg.exe when available in the interactive session. A missed task, broken Python, sync failure or missing msg.exe may produce no alert. Check for a recent off-device copy daily.
9. Production rollout is separate and requires explicit owner approval. Use different credentials and folders. Record retention, who reviews alerts and when drills will be repeated. Apply the deletion policy to synced copies and version history. Reconcile deletion requests after restores before reopening access.

## Recovery on an isolated machine

Use only trusted archives in an offline, disposable environment with no production routes or live integrations. Verify provenance and use an encrypted scratch volume outside sync and Git. The following examples assume a fresh local test cluster. Stop at the first nonzero exit. Never pipe decryption directly into a restore. An authentication error can leave partial plaintext.

    openssl cms -decrypt -binary -inform DER -in selected.cms -recip recipient.crt -inkey recovery.key -out staging.dump
    pg_restore --list staging.dump --file=private-inventory.txt
    createdb -h 127.0.0.1 -p LOCAL_PORT pypath_drill
    pg_restore -h 127.0.0.1 -p LOCAL_PORT -d pypath_drill --exit-on-error --single-transaction --no-owner --no-privileges staging.dump

The fresh-cluster commands are for compatible fixtures. A Supabase export may require matching roles, extensions, functions and an existing managed auth schema. Review the inventory privately and plan a compatible isolated Supabase restore with an administrator before any cutover. Do not overwrite managed schemas or assume missing grants are safe. Review RLS, owners, privileges, learner and award counts, certificate IDs, private grading and account isolation. Disable outgoing email and invalidate old sessions. Document results without student details. Dispose of scratch files and the temporary environment securely, including any partial output.

References: [Supabase backups](https://supabase.com/docs/guides/platform/backups), [PostgreSQL password file](https://www.postgresql.org/docs/current/libpq-pgpass.html), [OpenSSL CMS](https://docs.openssl.org/master/man1/openssl-cms/).
