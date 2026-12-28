"""From repo root. Set PYODIDE_DIR and SQLJS_DIR to the respective runtime folders."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / 'frontend' / 'scripts'))
os.chdir(REPO / '.preview')  # Generated file routes, never the source checkout.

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
solutions.update({
 'paid':"SELECT id,amount FROM orders WHERE amount>=50 AND status='paid' ORDER BY amount DESC,id",
 'count':"SELECT count(*) FROM (SELECT DISTINCT customer_id FROM orders WHERE status='paid')",
 'revenue':"SELECT id,name,(SELECT coalesce(sum(amount),0) FROM orders WHERE customer_id=c.id AND status='paid') FROM customers c ORDER BY id",
 'inactive':"SELECT id,name FROM customers WHERE id NOT IN (SELECT customer_id FROM orders WHERE status='paid') ORDER BY id",
 'running':"SELECT customer_id,id,(SELECT sum(amount) FROM orders b WHERE b.customer_id=a.customer_id AND b.id<=a.id AND b.status='paid') FROM orders a WHERE status='paid' ORDER BY customer_id,id",
 'leaders':"WITH x AS (SELECT customer_id,sum(amount) AS s,rank() OVER(ORDER BY sum(amount) DESC) AS r FROM orders WHERE status='paid' GROUP BY customer_id) SELECT customer_id,s FROM x WHERE r=1 ORDER BY customer_id"
})
import bank
solutions.update({k:v.replace('def solve(d)','def solve(data)') for k,v in bank.solutions.items()})
subjects={r[0]:r[1] for r in bank.rows}
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

import json
for row in json.loads((REPO/'frontend/content/python-practice.json').read_text('utf8')):
    solutions[row['id']]=row['solution']
for row in json.loads((REPO/'frontend/content/backend-practice.json').read_text('utf8')):
    solutions[row['id']]=row['solution']
    subjects[row['id']]='Backend'
reports=json.loads((REPO/'frontend/content/sql-practice.json').read_text('utf8'))
for row in reports['tasks']:
    solutions[row['id']]=row['query']
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
root=f'http://127.0.0.1:{server.server_port}/'
runtime=Path(os.environ['PYODIDE_DIR'])
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    page=browser.new_page(viewport={'width':360,'height':800})
    def route(r):
        url=r.request.url
        if url in (root+'resources/sql-check.js',root+'sql-worker.js',root+'games/code/sql.js'):
            src=Path(url.removeprefix(root)).read_text('utf8')
            r.fulfill(content_type='application/javascript',body=src.replace(src.split("'")[1],root+'sqlite/'))
        elif url.startswith(root+'sqlite/'):
            asset=Path(os.environ['SQLJS_DIR'])/url.split('/')[-1]
            r.fulfill(path=asset,content_type='application/wasm' if asset.suffix=='.wasm' else 'application/javascript')
        elif url==root+'python-worker.js':
            src=Path('python-worker.js').read_text('utf8')
            r.fulfill(content_type='application/javascript',body=src.replace(src.split("'")[1],root+'runtime/'))
        elif url.startswith(root+'runtime/'):
            asset=runtime/url.split('/')[-1]
            r.fulfill(path=asset,content_type={'.js':'application/javascript','.wasm':'application/wasm','.json':'application/json'}.get(asset.suffix,'application/octet-stream'))
        elif url.startswith(root): r.continue_()
        else: r.abort()
    page.context.route('**/*',route)
    # Real SQLite worker, synthetic records, no access outside the isolated runner.
    page.goto(root+'games/code/#sql')
    page.fill('#editor','SELECT COUNT(*) AS total FROM suspects')
    page.locator('#versions summary').click()
    page.click('#pin')
    page.fill('#editor','SELECT 1')
    page.click('#swap')
    assert 'COUNT' in page.input_value('#editor')
    page.locator('#editor').press('Control+Shift+Enter')
    page.wait_for_function("document.querySelector('#feedback').textContent.includes('Practice result')")
    assert '3' in page.inner_text('#output')
    assert 'SCAN suspects' in page.inner_text('#output')
    assert 'Walk through a table or index' in page.inner_text('#output')
    page.fill('#editor','SELECT name FROM suspects ORDER BY name')
    page.click('#explore')
    page.wait_for_function("document.querySelector('#output').textContent.includes('TEMP B-TREE')")
    assert 'Build temporary storage' in page.inner_text('#output')
    assert page.inner_text('#xp')=='0 XP'
    page.wait_for_selector('#levels option',state='attached')
    for i in range(3):
        page.set_viewport_size({'width':1366 if i==1 else 360,'height':800})
        page.select_option('#levels',str(i))
        page.locator('#practice summary').click()
        page.click('#prepare')
        assert 'CREATE TABLE suspects' in page.input_value('#script')
        page.locator('#practice summary').click()
        page.fill('#editor','SELECT 0')
        page.click('#run')
        page.wait_for_selector('#feedback.bad')
        assert 'selected columns' in page.inner_text('#feedback')
        page.fill('#editor',page.text_content('#solution'))
        page.click('#run')
        page.wait_for_selector('#feedback.good')
        page.wait_for_function("""()=> !document.querySelector('.dungeon-view') ||
            document.querySelector('canvas[data-ready][data-world=sql]')""")
    page.goto(root+'technologies/sql/')
    page.fill('#sql-search','Keyset pagination')
    page.click('.py-stage [data-example]:visible')
    page.wait_for_function("document.querySelector('#source').value.includes('WHERE id>2')")
    page.fill('#source','SELECT 100 AS demo;')
    page.click('#restore')
    assert 'WHERE id>2' in page.input_value('#source')
    page.click('#studio-run')
    page.wait_for_function("document.querySelector('#studio-output').textContent.includes('Flask')",timeout=45000)
    page.keyboard.press('Escape')
    page.goto(root+'resources/challenges.html')
    def run(button,expected):
        page.click('#'+button)
        page.wait_for_function("document.querySelector('#submitCode').disabled===false",timeout=50000)
        report=page.text_content('#verdict')
        assert report.startswith(expected),report[:300]
        assert page.evaluate('document.documentElement.scrollWidth<=360')
    only_sql=os.getenv('ARENA_SQL_ONLY')=='1'
    focus=os.getenv('ARENA_TRACK')
    if not only_sql and focus in (None,'Python'): run('submitCode','Try again')
    for name,source in solutions.items():
        subject='SQL' if source.startswith(('SELECT','WITH')) else 'Backend' if name in ('errors','page','retry','lru','limit','deps') else 'Python'
        subject=subjects.get(name,subject)
        if name in subjects and subject!='SQL':source='d=data\n'+source
        if focus and subject!=focus:continue
        if only_sql and subject!='SQL': continue
        page.select_option('#subject',subject)
        page.select_option('#problem',name)
        if name=='paid':
            page.fill('#program','SELECT 0')
            run('submitCode','Try again')
        page.fill('#program',source if subject=='SQL' else 'def solve(data):\n    '+source.replace('\n','\n    '))
        if name=='slug': run('try','Example · 1/1')
        run('submitCode','Accepted')
        print(name,'passed',flush=True)
    page.reload()
    page.wait_for_selector('#problem option',state='attached')
    for subject,count in [('SQL',53),('Backend',52),('Python',53)]:
        if focus and subject!=focus:continue
        if only_sql and subject!='SQL': continue
        page.select_option('#subject',subject)
        total=52
        assert f'{total} / {total} solved · {count} submissions' in page.inner_text('#metrics'),page.inner_text('#metrics')
    if not only_sql and focus in (None,'Python'): assert 'lower' in page.input_value('#program')
    browser.close()
server.shutdown()
