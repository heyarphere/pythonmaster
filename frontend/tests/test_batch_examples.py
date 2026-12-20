"""Optional online smoke test. Uses the same pinned Pyodide runtime as the worker."""
import json
import re
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / 'frontend' / 'scripts'))
os.chdir(REPO / '.preview')  # Generated file routes, never the source checkout.

rows = [r for r in json.loads(Path("course.json").read_text("utf8")) if r.get("assessment")]
audit = [line.split('|')[1].strip() for line in (REPO / 'docs/LESSON_AUDIT.md').read_text('utf8').splitlines() if line.endswith('| Stub |')]
assert len(rows) == 74 and {r['title'] for r in rows} == set(audit)
for r in rows:
    spec=r['assessment']
    assert len(spec['quiz'])==5 and len(spec['hints'])==3 and len(spec['sample'])==2
    assert r['hinglish'] and spec['goal'] and r['starter_code']
    assert spec['related']!=r['slug'] and (Path('lessons')/(spec['related']+'.html')).is_file()
    assert len(set(spec['hints']))==3 and all(spec['hints'])
    assert len({q['prompt'] for q in spec['quiz']})==5
    assert all(type(q['key']) is int for q in spec['quiz'])
    assert all(len(set(q['options']))==3 for q in spec['quiz'])
    assert all(q['why'] and 0<=q['key']<len(q['options'])==3 for q in spec['quiz'])
assert len({r['practice'] for r in rows})==len(rows)
base = re.search("const base='([^']+)'", Path('python-worker.js').read_text()).group(1)
with sync_playwright() as w:
    browser = w.chromium.launch(channel="chrome")
    page = browser.new_page()
    if folder:=os.getenv('PYODIDE_DIR'):
        base='http://127.0.0.1:8791/runtime/'
        def local_runtime(route):
            asset=Path(folder)/route.request.url.split('/')[-1]
            route.fulfill(path=asset,content_type={'.wasm':'application/wasm','.js':'application/javascript','.json':'application/json'}.get(asset.suffix,'application/octet-stream'))
        page.context.route(base+'**',local_runtime)
    page.goto("http://127.0.0.1:8791/icon.svg")
    page.evaluate("""async base=>{
      window.runner=new Worker(URL.createObjectURL(new Blob([
        "importScripts("+JSON.stringify(base+'pyodide.js')+");"+
        "const py=loadPyodide({indexURL:"+JSON.stringify(base)+"});"+
        "onmessage=async e=>{try{const p=await py;await p.runPythonAsync(e.data,{globals:p.toPy({})});postMessage('ok')}catch(err){postMessage(String(err))}}"
      ],{type:"text/javascript"})));
    }""",base)
    for lesson in rows:
        result=page.evaluate("""code=>new Promise(resolve=>{
          const timeout=setTimeout(()=>resolve('timeout'),60000);
          runner.onmessage=e=>{clearTimeout(timeout);resolve(e.data)};
          runner.onerror=e=>resolve(e.message||'worker error');
          runner.postMessage(code);
        })""",lesson['starter_code'])
        assert result=='ok',(lesson['title'],result)
        print(lesson['title'],'passed')
    browser.close()
