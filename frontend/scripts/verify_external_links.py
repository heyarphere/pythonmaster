"""Manual only. Never import into the build or automatically advance review dates."""
import http.client
import ipaddress
import json
import socket
import ssl
from datetime import date
from html import escape
from pathlib import Path
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[2]
HOSTS = frozenset("""
pythoninstitute.org aws.amazon.com training.linuxfoundation.org cs50.harvard.edu
jsinstitute.org www.hackerrank.com campus.w3schools.com www.youtube.com
docs.python.org www.postgresql.org fastapi.tiangolo.com html.spec.whatwg.org
www.w3.org tc39.es www.djangoproject.com flask.palletsprojects.com redis.io docs.docker.com
""".split())


def validate(url):
    target = urlsplit(url)
    if (target.scheme != 'https' or target.netloc not in HOSTS or target.query
            or target.fragment or '\\' in url or any(c.isspace() for c in url)):
        raise ValueError('unapproved destination')
    return target


def check(url):
    # Pin the validated IP for this connection. TLS still checks the provider hostname.
    chain = []
    for _ in range(6):
        target = validate(url)
        host = target.hostname
        addresses = socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
        if not addresses or any(not ipaddress.ip_address(a[4][0]).is_global for a in addresses):
            raise ValueError('non-public address')
        conn = http.client.HTTPSConnection(host, timeout=10)
        try:
            with socket.create_connection(addresses[0][4][:2], timeout=10) as sock:
                conn.sock = ssl.create_default_context().wrap_socket(sock, server_hostname=host)
                conn.request('GET', target.path or '/', headers={'User-Agent': 'PyPath link review'})
                response = conn.getresponse()
                chain.append(f'{host} ({response.status})')
                if response.status in (301, 302, 303, 307, 308) and response.getheader('Location'):
                    url = urljoin(url, response.getheader('Location'))
                    continue
                status = 'Review' if response.status == 200 else 'Unverified'
                return status + f' ({len(chain)-1} redirects)' + ' · ' + ' → '.join(chain), url
        finally:
            conn.close()
    raise ValueError('too many redirects')


def main():
    rows = ['<!doctype html><meta charset="utf-8"><title>Provider review</title>',
            '<h1>Provider review</h1><p>Open each result and confirm the topic, issuer, delivery and cost.</p>']
    providers = json.loads((ROOT / 'frontend/content/providers.json').read_text('utf8'))
    for item in providers.values():
        label = escape(item['name'])
        checked = date.fromisoformat(item['checked'])
        age = ' · overdue' if (date.today() - checked).days > 90 else ''
        rows.append(f'<h2>{label}</h2><p>Checked {checked}{age}</p>')
        try:
            validate(item['url'])
            rows.append(link(item['url'], 'Original'))
            result, final = check(item['url'])
            rows.append(f'<p>{escape(result)}</p>' + link(final, 'Final destination'))
        except (ValueError, OSError, http.client.HTTPException):
            rows.append('<p>Unverified · blocked destination or failed request</p>')
    # Legacy resources have no editorial review record. Never fetch arbitrary URLs.
    registered={item['url'] for item in providers.values()}
    rows.append('<h2>Library URLs outside the provider registry (unverified)</h2>')
    urls={x['url'] for f in ('library.json','planner-library.json')
          for x in json.loads((ROOT/'frontend/content'/f).read_text('utf8'))}
    for url in sorted(urls-registered):
        rows.append('<p>'+escape(url)+'</p>')
    report = ROOT / 'provider-review.html'
    report.write_text('\n'.join(rows), encoding='utf8')
    print('Open provider-review.html and review each destination manually.')


def link(url, label):
    return (f'<a href="{escape(url)}" target="_blank" rel="noopener noreferrer">'
            f'{label} · External site. Not issued by PyPath.</a>')


if __name__ == '__main__':
    main()
