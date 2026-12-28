"""Serve two releases of the Cloudflare artifact. No hosted database or credentials needed."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
import threading, mimetypes, os, subprocess, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from hosting import origin,base as mount

class Pages(BaseHTTPRequestHandler):
    release='first'
    def log_message(self,*args): pass
    def do_GET(self):
        path=self.path.split('?')[0]
        root=self.server.folder
        prefix=self.server.prefix
        rel=path.removeprefix(prefix)
        if rel.endswith('.html'):
            self.send_response(308)
            self.send_header('Location',prefix+rel.removesuffix('.html').removesuffix('index')+self.path[len(path):])
            self.end_headers()
            return
        f=(root/(rel or 'index.html')).resolve()
        if f.is_dir():
            f=f/'index.html'
        if not f.suffix:
            f=f.with_suffix('.html')
        if not path.startswith(prefix) or not f.is_relative_to(root) or not f.is_file():
            return self.send_error(404)
        data=f.read_bytes()
        if f.name=='sw.js':
            marker = b"const version=prefix+'"
            assert data.count(marker) == 1
            data = data.replace(marker, marker + self.release.encode() + b"-")
        if f.name=='index.html':
            data=data.replace(b'<body>',b'<body data-build="'+self.release.encode()+b'">')
        self.send_response(200)
        for rule in (root/'_headers').read_text().strip().split('\n\n'):
            pattern,*headers=rule.splitlines()
            if path==pattern or pattern.endswith('*') and path.startswith(pattern[:-1]):
                for h in headers:
                    name,value=h.strip().split(': ',1)
                    self.send_header(name,value)
        self.send_header('Content-Type','application/javascript' if f.suffix=='.js' else mimetypes.guess_type(f)[0] or 'text/plain')
        self.end_headers()
        self.wfile.write(data)

def runtime(browser,base):
    # Local copies of pinned CDN packages served at the actual CSP origins.
    if not all(os.getenv(k) for k in ('CODEMIRROR_DIR','PYODIDE_DIR','SUPABASE_JS_DIR')):
        print('SKIP CSP runtime packages (see README)')
        return
    page=browser.new_page(service_workers='block')
    page.set_default_timeout(20000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if 'content security policy' in m.text.lower() else None)
    def route(r):
        u=r.request.url
        headers={'Access-Control-Allow-Origin':'*'}
        if u.startswith(base):
            return r.continue_()
        if 'supabase-js@' in u:
            return r.fulfill(content_type='application/javascript',headers=headers,
                body="import './umd/supabase.js'; export const createClient=globalThis.supabase.createClient;" if not u.endswith('supabase.js') else
                (Path(os.environ['SUPABASE_JS_DIR'])/'dist/umd/supabase.js').read_text('utf8'))
        if '.supabase.co/' in u:
            return r.fulfill(headers={**headers,'Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, OPTIONS'},json=[])
        for token,env in [('codemirror@5.65.16/','CODEMIRROR_DIR'),('/pyodide/v0.27.7/full/','PYODIDE_DIR')]:
            if token in u:
                asset=Path(os.environ[env])/u.split(token)[1]
                return r.fulfill(path=asset,headers=headers,content_type={'.js':'application/javascript','.css':'text/css','.wasm':'application/wasm'}.get(asset.suffix,'application/octet-stream'))
        r.abort()
    page.context.route('**/*',route)
    page.goto(base+'lessons/variables-and-data-types')
    page.wait_for_selector('#lesson-dialog .CodeMirror')
    page.eval_on_selector('.CodeMirror','el=>el.CodeMirror.setValue("print(6*7)")')
    page.click('#execute')
    print('Running Python')
    page.locator('#output',has_text='42').wait_for(timeout=60000)
    assert page.inner_text('#output').strip()=='42'
    assert page.evaluate("""async()=>{const db=await (await import('./supabase-client.js')).getClient();
        const result=await db.from('lessons').select('id');return !result.error}""")
    assert not errors,errors
    page.close()
    print('CSP editor, worker Python and SDK with mock REST passed')

with sync_playwright() as w:
    if os.getenv('TEST_TARGET','cloudflare') != 'cloudflare':
        raise ValueError('Only TEST_TARGET=cloudflare is supported')
    browser=w.chromium.launch(channel='chrome', args=[
        '--disable-background-networking','--disable-component-update',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
        '--proxy-server=http://127.0.0.1:0','--proxy-bypass-list=127.0.0.1',
    ])
    with TemporaryDirectory() as tmp, ThreadingHTTPServer(('127.0.0.1',0),Pages) as server:
        server.folder=Path(tmp).resolve()
        server.prefix=mount
        Pages.release='first'
        subprocess.run([sys.executable,'-c','import sys;sys.path.insert(0,"frontend/scripts");from pages import build;build(sys.argv[1])',tmp],
                       env={**os.environ,'SITE_BASE':server.prefix,'SITE_ORIGIN':origin},check=True)
        threading.Thread(target=server.serve_forever,daemon=True).start()
        base=f'http://127.0.0.1:{server.server_port}'+server.prefix
        p=browser.new_page()
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
        p.goto(base+'index.html?probe=1#account',wait_until='domcontentloaded')
        assert p.url == base+'?probe=1#account'
        p.goto(base,wait_until='domcontentloaded')
        p.evaluate('''async()=>{await navigator.serviceWorker.ready;
            if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}))}''')
        print('cloudflare','worker active')
        p.wait_for_function("async()=>Boolean((await navigator.serviceWorker.getRegistration())?.active)", timeout=30000)
        assert p.evaluate('navigator.serviceWorker.ready.then(r=>r.scope)')==base
        assert p.get_attribute('body','data-build')=='first'
        assert p.get_attribute('link[rel=canonical]','href')==origin+server.prefix
        assert p.evaluate("import('./config.js').then(c=>c.AUTH_RETURN)")==base
        assert p.evaluate("import('./config.js').then(c=>c.SITE_ROOT)")==base
        p.click('#ui-language')
        p.evaluate("Promise.all([caches.open('pypath-course-v12'),caches.open('pypath-course:/other/:v1')])")
        Pages.release='second'
        p.evaluate('async()=>{const changed=new Promise(resolve=>navigator.serviceWorker.addEventListener("controllerchange",()=>resolve(true),{once:true}));await (await navigator.serviceWorker.ready).update();return changed}')
        p.wait_for_function('async()=>{const keys=await caches.keys();return keys.some(k=>k.includes("second"))&&!keys.some(k=>k.includes("first")||k.endsWith("v12"))&&keys.includes("pypath-course:/other/:v1")}')
        print('cloudflare','updated')
        p.goto(base+'technologies/python/')
        p.wait_for_selector('.tech-options')
        p.wait_for_function("async()=>Boolean(await caches.match(location.href))")
        p.goto(base)
        p.context.set_offline(True)
        p.reload()
        assert p.get_attribute('body','data-build')=='second'
        p.wait_for_function('document.querySelector("#ui-language")?.textContent==="English"')
        p.goto(base+'technologies/')
        p.click('.tech-grid a[href="python/"]')
        p.wait_for_selector('#roadmap a')
        for suffix in ('.html',''):
            p.goto(base+'lessons/variables-and-data-types'+suffix)
            p.wait_for_selector('#lesson-dialog[open]')
        p.context.set_offline(False)
        p.close()
        print('cloudflare','scope, updated offline shell, cache cleanup and deep links passed')
        runtime(browser,base)
        server.shutdown()
    browser.close()
