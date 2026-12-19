"""From repo root. Set PYODIDE_DIR to the unpacked pinned Pyodide package."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

solutions = {
    'slug': "return '-'.join(data.lower().split())",
    'ids': 'return list(dict.fromkeys(data))',
    'errors': 'return sum(500<=x<600 for x in data)',
    'page': 'a,b=data; return (a+b-1)//b',
    'totals': """out={}
for k,v in data: out[k]=out.get(k,0)+v
return out""",
    'retry': 'a,b,c=data; return [min(a*2**i,b) for i in range(c)]',
    'window': 'v,k=data; return max((sum(v[i:i+k]) for i in range(len(v)-k+1)),default=0) if k>0 else 0',
    'join': 'users,ids=data; return [dict(users).get(i) for i in ids]',
    'merge': """out=[]
for a,b in sorted(data):
    if out and a<=out[-1][1]: out[-1][1]=max(b,out[-1][1])
    else: out.append([a,b])
return out""",
    'lru': """n,keys=data
cache=[]
miss=0
for k in keys:
    if k in cache: cache.remove(k)
    else: miss+=1
    cache.append(k)
    if len(cache)>n: cache.pop(0)
return miss""",
    'limit': """times,w,n=data
out=[]
used=[]
for t in times:
    ok=sum(u>t-w for u in used)<n
    out.append(ok)
    if ok: used.append(t)
return out""",
    'deps': """while data:
    reduced=[(a,b) for a,b in data if b in dict(data)]
    if reduced==data: return False
    data=reduced
return True"""
}
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
root=f'http://127.0.0.1:{server.server_port}/'
runtime=Path(os.environ['PYODIDE_DIR'])
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    page=browser.new_page(viewport={'width':360,'height':800})
    def route(r):
        url=r.request.url
        if url==root+'python-worker.js':
            src=Path('python-worker.js').read_text('utf8')
            r.fulfill(content_type='application/javascript',body=src.replace(src.split("'")[1],root+'runtime/'))
        elif url.startswith(root+'runtime/'):
            asset=runtime/url.split('/')[-1]
            r.fulfill(path=asset,content_type={'.js':'application/javascript','.wasm':'application/wasm','.json':'application/json'}.get(asset.suffix,'application/octet-stream'))
        elif url.startswith(root): r.continue_()
        else: r.abort()
    page.context.route('**/*',route)
    page.goto(root+'resources/challenges.html')
    def run(button,expected):
        page.click('#'+button)
        page.wait_for_function("document.querySelector('#submitCode').disabled===false",timeout=50000)
        report=page.text_content('#verdict')
        assert report.startswith(expected),report[:300]
        assert page.evaluate('document.documentElement.scrollWidth<=360')
    run('submitCode','Try again')
    for name,source in solutions.items():
        page.select_option('#problem',name)
        page.fill('#program','def solve(data):\n    '+source.replace('\n','\n    '))
        if name=='slug': run('try','Example · 1/1')
        run('submitCode','Accepted')
        print(name,'passed',flush=True)
    page.reload()
    page.wait_for_selector('#problem option',state='attached')
    assert '12 / 12 solved · 13 submissions' in page.inner_text('#metrics')
    assert 'lower' in page.input_value('#program')
    browser.close()
server.shutdown()
