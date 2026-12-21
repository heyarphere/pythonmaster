"""Check tracked paths only. Never read or emit file contents or filenames."""
import fnmatch
import subprocess
import sys


def private_path(path):
    *folders, name = path.lower().split('/')
    return bool({'secrets', 'private-seeds'} & set(folders)) or any(
        fnmatch.fnmatchcase(name, pattern) for pattern in (
            '.env*', '*.pem', '*.key', '*.p12', '*.pfx', '*.private.sql',
            '*.seed.private.json', '*.seed.sql', '*_seed.json',
        )
    )


def main():
    for path in ('a/.env.local', 'b/X.PEM', 'private-seeds/example',
                 'x/secrets/file', 'a/test.seed.sql', 'a/fixture_seed.json'):
        if not private_path(path):
            sys.exit('Private path self-test failed')
    if private_path('backend/tests/test_awards.sql'):
        sys.exit('Public path self-test failed')
    files = subprocess.check_output(['git', 'ls-files', '-z']).split(b'\0')
    if any(private_path(path.decode('utf-8', 'surrogateescape')) for path in files):
        sys.exit('Restricted file path tracked. Review ignored credential and seed patterns locally.')
    print('Tracked path policy passed')


if __name__ == '__main__':
    main()
