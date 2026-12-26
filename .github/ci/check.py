"""Execute one check with loopback only. Never echo application output or URLs."""
import http.server
import os
from pathlib import Path
import re
import subprocess
import sys
import threading

if set(os.listdir('/sys/class/net')) != {'lo'}:
    # sysfs may show host interfaces after unshare. Check the actual namespace.
    import socket
    assert [name for _, name in socket.if_nameindex()] == ['lo']

class Quiet(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory='.preview', **kwargs)

    def log_message(self, *args):
        pass

def run(args):
    result = subprocess.run(args, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    if result.returncode:
        out = result.stdout
        frames = re.findall(rb'(test_[a-z_]+\.py|drill\.py|backup\.py|[a-z_-]+\.mjs)["\x27]?,? (?:line )?(\d+)', out)
        for name, line in frames[-5:]:
            print(name.decode(), 'line', int(line))
        for label in ('FileNotFoundError', 'CalledProcessError', 'TimeoutError', 'AssertionError', 'ModuleNotFoundError', 'PermissionError',
                      'intercepts pointer events', 'not visible', 'ERR_CONNECTION_REFUSED',
                      'ERR_NAME_NOT_RESOLVED', 'Executable doesn\'t exist', 'Address already in use'):
            if label.encode() in out:
                print(label)
        for code in re.findall(rb'CI_SQL ([a-z0-9_-]+) ([A-Z0-9]{5})', out):
            print('SQL stage', code[0].decode(), 'SQLSTATE', code[1].decode())
        sys.exit(1)
    print('Check passed')

if sys.argv[1] == 'serve':
    with http.server.ThreadingHTTPServer(('127.0.0.1', 8791), Quiet) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        run(sys.argv[2:])
else:
    run(sys.argv[1:])
