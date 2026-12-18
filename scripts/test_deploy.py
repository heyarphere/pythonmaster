# Simulate two GitHub Pages releases under a project prefix, without editing the checkout.
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading, mimetypes
from playwright.sync_api import sync_playwright

class Pages(BaseHTTPRequestHandler):
    release='first'
    def log_message(self,*args): pass
    def do_GET(self):
        path=self.path.split('?')[0]
        root=Path.cwd()
        f=(root/(path.removeprefix('/pythonmaster/') or 'index.html')).resolve()
        if not path.startswith('/pythonmaster/') or not f.is_relative_to(root) or not f.is_file():
            return self.send_error(404)
        data=f.read_bytes()
        if f.name=='sw.js':
            data=data.replace(b'pypath-course-v',b'pypath-course-'+self.release.encode()+b'-v')
        if f.name=='index.html':
            data=data.replace(b'<body>',b'<body data-build="'+self.release.encode()+b'">')
        self.send_response(200)
        self.send_header('Content-Type','application/javascript' if f.suffix=='.js' else mimetypes.guess_type(f)[0] or 'text/plain')
        self.end_headers()
        self.wfile.write(data)

with ThreadingHTTPServer(('127.0.0.1',0),Pages) as server,sync_playwright() as w:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_port}/pythonmaster/'
    browser=w.chromium.launch(channel='chrome')
    p=browser.new_page()
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    p.goto(base)
    p.wait_for_function('!!navigator.serviceWorker.controller')
    assert p.get_attribute('body','data-build')=='first'
    p.click('#ui-language')
    assert p.inner_text('#ui-language')=='English'
    Pages.release='second'
    p.evaluate('async()=>{const changed=new Promise(resolve=>navigator.serviceWorker.addEventListener("controllerchange",()=>resolve(true),{once:true}));await (await navigator.serviceWorker.ready).update();return changed}')
    p.wait_for_function('async()=>{const keys=await caches.keys();return keys.some(k=>k.includes("second"))&&!keys.some(k=>k.includes("first"))}')
    p.context.set_offline(True)
    p.reload()
    assert p.get_attribute('body','data-build')=='second'
    p.wait_for_function('document.querySelector("#ui-language")?.textContent==="English"')
    p.goto(base+'lessons/variables-and-data-types.html')
    p.wait_for_selector('#lesson-dialog[open]')
    browser.close()
    server.shutdown()
    print('Updated shell, cache retirement, language and offline deep link passed')
