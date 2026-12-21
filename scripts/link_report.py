"""Report public study destinations without touching the checkout."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit, urljoin
import html, ipaddress, json, os, re, socket, ssl, http.client, time

HOSTS=set("aws.amazon.com campus.w3schools.com cheatsheetseries.owasp.org cs50.harvard.edu developer.mozilla.org docs.celeryq.dev docs.djangoproject.com docs.docker.com docs.github.com docs.pytest.org docs.python.org docs.sqlalchemy.org exercism.org fastapi.tiangolo.com flask.palletsprojects.com git-scm.com github.com html.spec.whatwg.org jsinstitute.org learn.microsoft.com pythoninstitute.org realpython.com redis.io render.com roadmap.sh tc39.es training.linuxfoundation.org www.djangoproject.com www.hackerrank.com www.postgresql.org www.rfc-editor.org www.w3.org www.youtube.com".split())
UNKNOWN='Blocked or unknown'
def check(url):
    dest=url
    for _ in range(6):
        p=urlsplit(dest)
        if p.scheme!='https' or p.netloc not in HOSTS or '\\' in dest:
            return UNKNOWN, 'out of scope', ''
        host=p.hostname
        ips=socket.getaddrinfo(host,443,type=socket.SOCK_STREAM)
        if not ips or any(not ipaddress.ip_address(r[4][0]).is_global for r in ips):
            return UNKNOWN,'address',''
        conn=http.client.HTTPSConnection(host,timeout=8)
        try:
            with socket.create_connection(ips[0][4][:2],timeout=8) as sock:
                conn.sock=ssl.create_default_context().wrap_socket(sock,server_hostname=host)
                conn.request('GET',(p.path or '/')+('?' + p.query if p.query else ''),
                             headers={'User-Agent':'PyPath resource review/1.0'})
                r=conn.getresponse()
                code=r.status
                if code in (301,302,303,307,308) and r.getheader('Location'):
                    dest=urljoin(dest,r.getheader('Location'))
                    continue
                if code in (404,410):
                    return 'Broken',code,''
                if code!=200 or 'text/html' not in r.getheader('Content-Type',''):
                    return UNKNOWN,code,''
                body=r.read(4000000).decode('utf8','replace')
                title=re.search(r'<title[^>]*>(.*?)</title>',body,re.I|re.S)
                label=' '.join(html.unescape(title[1]).split())[:150] if title else ''
                if not label or re.search('captcha|just a moment|access denied|not found|sign in|robot check',label,re.I):
                    return UNKNOWN,code,label
                if p.fragment and not re.search(r'''(?:id|name)=["']'''+re.escape(p.fragment)+r'''["']''',body):
                    return UNKNOWN,'anchor unchecked',label
                return ('Working' if dest==url else 'Redirected'),code,label
        finally:
            conn.close()
    return UNKNOWN,'redirect limit',''

def batch(items):
    for url in items:
        try:
            result=check(url)
        except Exception as exc:
            result=UNKNOWN,type(exc).__name__,''
        rows.append([datetime.now(timezone.utc).isoformat(timespec='seconds'),url,*result])
        time.sleep(0.45)

if __name__=='__main__':
    urls=re.findall(r'^\| .(https://[^ ]+?). \|',Path('docs/EXTERNAL_LINK_REVIEW.md').read_text('utf8'),re.M)
    batches={}
    rows=[]
    for url in sorted(set(urls)):
        batches.setdefault(urlsplit(url).hostname,[]).append(url)
    with ThreadPoolExecutor(6) as pool:
        list(pool.map(batch,batches.values()))
    with open(os.environ['GITHUB_STEP_SUMMARY'],'a',encoding='utf8') as report:
        print('# External resources ·',len(rows),'checks (UTC)',file=report)
        for group in ('Working','Redirected',UNKNOWN,'Broken'):
            selected=sorted(x for x in rows if x[2]==group)
            print('##',group,len(selected),file=report)
            for row in selected:
                print('RESULT19 '+json.dumps(row))
                print('- <code>'+html.escape(' | '.join(map(str,row)))+'</code>',file=report)
