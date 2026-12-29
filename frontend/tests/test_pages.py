"""Requires Chrome, Playwright and a local server on 8791. Block remote requests."""
import json
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
from xml.etree import ElementTree
import os, sys
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / 'frontend' / 'scripts'))
os.chdir(REPO / '.preview')  # Generated file routes, never the source checkout.

def local_origin(url):
    try:
        parts=urlsplit(url)
        return parts.scheme=='http' and parts.netloc=='127.0.0.1:8791'
    except ValueError:
        return False

def continue_local(route):
    return route.continue_() if local_origin(route.request.url) else route.abort()

counts=json.loads(Path('content-counts.json').read_text('utf8'))
assert counts['drills']==counts['patterns']*counts['variations']==6800
assert counts['challenges']==sum(counts['tracks'].values())==156
assert counts['questions']==370 and counts['lessons']==74
assert counts['interviews']==16
assert f"General interview bank: {counts['interviews']} questions" in Path('resources/interview.html').read_text('utf8')
assert 'Backend-specific interview prep' in Path('technologies/backend/index.html').read_text('utf8')

class Document(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids=set()
        self.links=[]
        self.feed(path.read_text(encoding='utf8'))
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if 'id' in attrs:
            assert attrs['id'] not in self.ids,attrs['id']
            self.ids.add(attrs['id'])
        if tag=='a' and 'href' in attrs:
            url=urlsplit(attrs['href'])
            if url.scheme:
                assert attrs.get('target')=='_blank' and 'noopener' in attrs.get('rel',''),url
            else:
                self.links.append(url)

root=Path.cwd()
pages={path.resolve():Document(path) for path in Path('.').rglob('*.html') if 'dist' not in path.parts}
for path,doc in pages.items():
    for url in doc.links:
        target=(path.parent/url.path).resolve() if url.path else path
        if target.is_dir():
            target=target/'index.html'
        assert target in pages,(path,url)
        if url.fragment and target.name!='PyPath.html':
            assert url.fragment in pages[target].ids,(path,url)
from hosting import root as public_root
for loc in ElementTree.parse('sitemap.xml').findall('.//{*}loc'):
    assert loc.text.startswith(public_root)
    path=root/loc.text.removeprefix(public_root)
    assert (path/'index.html' if path.is_dir() else path.with_suffix('.html')).is_file(),loc.text
print(len(pages),'documents passed static link and ID checks')
lessons=[x for x in json.loads(Path('course.json').read_text('utf8')) if x['kind']=='lesson']
assert len(lessons)==74
with sync_playwright() as w:
    browser=w.chromium.launch(channel='chrome', args=[
        '--disable-background-networking','--disable-component-update',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
        '--proxy-server=http://127.0.0.1:0','--proxy-bypass-list=127.0.0.1',
    ])
    # Hold the course response across reload. The XP placeholder already
    # matches before the guest shelf has rendered.
    probe=browser.new_page(service_workers='block')
    probe.route('**/*',continue_local)
    probe.goto('http://127.0.0.1:8791/#dashboard')
    probe.wait_for_selector('.lesson-row',state='attached')
    probe.evaluate("location.hash='roadmap'")
    probe.locator('.phase summary').first.click()
    probe.locator('.lesson-row').first.click()
    probe.click('#notebook summary')
    probe.fill('#memo','synthetic shelf check')
    probe.click('#lesson-close')
    probe.wait_for_url('http://127.0.0.1:8791/**')
    stored=probe.evaluate("localStorage.getItem('pypath.shelf.guest')")
    assert 'synthetic shelf check' in stored
    held=[]
    probe.route('**/course.json*',lambda route:held.append(route) if local_origin(route.request.url) else route.abort())
    probe.goto('http://127.0.0.1:8791/',wait_until='commit')
    probe.wait_for_function("document.querySelector('#xp')?.textContent==='0 XP'")
    assert 'synthetic shelf check' not in probe.inner_text('#saved')
    assert probe.evaluate("localStorage.getItem('pypath.shelf.guest')")==stored
    probe.wait_for_function("document.querySelector('#saved')!==null")
    probe.unroute('**/course.json*')
    for route in held: continue_local(route)
    probe.wait_for_function("document.querySelector('#saved').innerText.includes('synthetic shelf check')")
    print('Delayed shelf restored with unchanged guest storage',flush=True)
    probe.close()
    static=browser.new_page(java_script_enabled=False,reduced_motion="reduce",viewport={'width':360,'height':800})
    static.route('**/*',continue_local)
    static.goto('http://127.0.0.1:8791/')
    assert static.locator('#account a[href="privacy.html"]').count()==1
    assert static.locator('footer a[href="privacy.html"]').count()==1
    static.locator('footer a[href="privacy.html"]').click()
    assert static.inner_text('h1')=='Privacy notice'
    assert '@' in static.inner_text('#contact')
    assert 'verifying account ownership' in static.inner_text('#contact')
    assert static.locator('script,form,iframe').count()==0
    assert static.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for section in ('storage','ai','sharing','choices','contact'):
        assert static.locator('#'+section).is_visible()
    static.locator('header a').first.click()
    assert static.locator('#phases a').count()==74
    for message in ('Reset link unavailable', 'Keep this page open'):
        assert message not in static.content()
        assert message not in static.inner_text('body')
    assert not static.locator('dialog:visible').count()
    static.locator('.phase summary').first.click()
    first_lesson=static.locator('.lesson-row').first
    # Opening a native details element can leave its first row under sticky navigation.
    first_lesson.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
    first_lesson.click()
    assert static.url.endswith('/lessons/variables-and-data-types.html')
    assert static.inner_text('h1')=='Variables and data types'
    assert static.locator('.report-note a').first.is_visible()
    static.close()
    p=browser.new_page(viewport={'width':360,'height':800},reduced_motion='reduce')
    p.set_default_timeout(6000)
    errors=[]
    # Third-party requests are intentionally blocked in this offline regression run.
    p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' and 'net::ERR_FAILED' not in msg.text and 'net::ERR_NETWORK_ACCESS_DENIED' not in msg.text else None)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/*',continue_local)
    def go(path=''):
        p.goto('http://127.0.0.1:8791/'+path)
        p.wait_for_timeout(250)
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),path
    go()
    assert p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    for route in ['lessons/variables-and-data-types.html','resources/interview.html',
                  'resources/challenges.html','resources/practice.html']:
        go(route+'?probe=privacy-check#local')
        if 'interview' in route:
            p.locator('.entry summary').first.click()
        link=p.locator('.report-note a:visible').first
        link.wait_for()
        href=link.get_attribute('href')
        assert href.startswith('https://github.com/heyarphere/pythonmaster/issues/new?')
        assert 'privacy-check' not in href and '%23local' not in href
        assert link.get_attribute('rel')=='noopener noreferrer'
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    go('#dashboard')
    # Cover the responsive dashboard in both themes before opening a lesson.
    for width in (1440, 1024, 360):
        p.set_viewport_size({'width':width, 'height':800})
        for subject in ('JavaScript','Python'):
            assert p.locator(f'[data-subject="{subject}"]').get_attribute('href')=='technologies/'+subject.lower()+'/'
            assert p.locator('#trackName').is_hidden()
            for _ in range(2):
                p.locator('#topbar [data-theme-switch]').click()
                assert p.evaluate("""() => {
                    const el = id => document.getElementById(id);
                    const rect = id => el(id).getBoundingClientRect();
                    return document.documentElement.scrollWidth <= innerWidth &&
                      rect('summaryCard').right <= innerWidth &&
                      rect('summaryCard').left >= 0 &&
                      rect('search-all').width >= 30 &&
                      el('heroPercent').textContent === el('heroBar').value + '%';
                }"""), (width,subject)
    p.evaluate("window.scrollTo(0,0)")
    assert p.locator('[data-studio]').count()==1
    assert p.locator('#resources-list a[href^="resources/"]').count()==22
    assert p.locator('#planner-nav').get_attribute('href').endswith('guest=1#planner')
    p.click('[data-studio]')
    p.fill('#python','print(101)')
    p.click('#studio-close')
    p.click('[data-studio]')
    assert p.input_value('#python')=='print(101)'
    p.click('#studio-close')
    p.evaluate("location.hash='roadmap'")
    p.wait_for_selector('#roadmap:visible')
    for lesson in lessons:
        link='lessons/'+lesson['slug']+'.html'
        assert (root/link) in pages
        assert p.locator('.lesson-row[href="'+link+'"]').count()==1
        p.locator('.lesson-row[href$="'+link+'"]').evaluate('el=>el.click()')
        assert p.inner_text('#lesson-title')==lesson['title']
        assert p.url.endswith('/'+link)
        assert p.locator('#reading a[href^="https://www.youtube.com/watch?v="]').count()==1,lesson['title']
        assert not p.locator('#lesson-dialog a[href^="http"]:not(#reading a):not(.report-note a[href^="https://github.com/heyarphere/pythonmaster/issues/new?"])').count()
        assert p.input_value('#python')==lesson['starter_code']
        assert lesson['correct_answer'] in lesson['quiz_options']
        if spec:=lesson.get('assessment'):
            assert p.locator('.batch-question').count()==5
            assert p.locator('.batch-question .report-note a').count()==5
            assert p.locator('#adjacent a[href^="lessons/"]').count()==1
            assert p.locator('#adjacent a[href^="lessons/"]').first.get_attribute('href').endswith(spec['related']+'.html')
            for i,q in enumerate(spec['quiz']):
                p.locator('.batch-question').nth(i).locator('input').nth(q['key']).evaluate('el=>el.click()')
            p.eval_on_selector('#options button','el=>el.click()')
            assert '100%' in p.inner_text('#feedback')
            for hint in spec['hints']:
                p.eval_on_selector('#hint','el=>el.click()')
                assert hint in p.text_content('#clue')
        assert p.evaluate('document.querySelector("#lesson-dialog").scrollWidth <= 360')
        p.evaluate('document.querySelector("#lesson-close").click()')
        p.wait_for_function("!location.pathname.includes('/lessons/')")
    print('All 74 routes and starters passed')
    p.locator('.phase summary').first.click()
    p.locator('.lesson-row').first.click()
    p.click('#language')
    p.wait_for_function("document.querySelector('#card-add').textContent==='Flashcard banayein'")
    p.click('#language')
    p.click('#notebook summary')
    p.fill('#memo','<b>literal text</b>')
    reports=p.locator('#lesson-dialog .report-note a')
    assert reports.count()>0
    assert reports.evaluate_all("links=>links.every(a=>!decodeURIComponent(a.href.replaceAll('+',' ')).includes('literal text'))")
    p.click('#bookmark')
    p.click('#card-add')
    p.click('#mark')
    assert p.inner_text('#mark')=='Mark unread'
    assert p.text_content('#xp')=='0 XP'
    p.fill('#python','print(987)')
    original_url=p.url
    p.locator('#adjacent a[href^="lessons/"]').last.click()
    assert p.url != original_url
    p.go_back()
    p.wait_for_url(original_url)
    p.wait_for_function("document.querySelector('#python').value==='print(987)'")
    assert p.input_value('#python')=='print(987)'
    p.keyboard.press('Control+k')
    p.fill('#lookup-input','<em>literal query</em>')
    assert p.locator('#matches em').count()==0
    assert p.inner_text('#matches')=='No matches.'
    p.fill('#lookup-input','Redis')
    assert 'Redis caching' in p.inner_text('#matches')
    p.keyboard.press('Escape')
    p.click('#lesson-close')
    p.wait_for_timeout(100)
    p.reload()
    p.wait_for_function("document.querySelector('#xp').textContent==='0 XP'")
    p.wait_for_function("document.querySelector('#saved').innerText.includes('<b>literal text</b>')")
    assert '<b>literal text</b>' in p.inner_text('#saved')
    assert p.locator('#saved p b').count()==0
    assert p.locator('#due details').count()==1
    assert p.locator('#due details p').evaluate("e=>e.childElementCount===0")
    assert 'literal text' not in p.text_content('#due')
    p.click('#send')
    assert '200' in p.inner_text('#response')
    p.click('#claim')
    assert not p.is_visible('#print-award')
    p.click('#dismiss-award')
    p.locator('[data-theme-switch]').first.click()
    p.reload()
    assert p.get_attribute('html','data-theme')=='light'
    p.click('#resume')
    p.wait_for_timeout(350)
    p.context.set_offline(True)
    p.reload()
    p.wait_for_selector('#lesson-dialog[open]')
    assert p.inner_text('#lesson-title')=='Variables and data types', (p.url,p.inner_text('#lesson-title'))
    assert p.locator('.lesson-row').count()==74
    p.locator('#build-map > summary').click()
    assert p.locator('#build-steps details').count()==3
    p.locator('#build-steps summary').first.click()
    assert p.locator('#build-steps p').first.is_visible()
    go('games/skyline.html')
    p.wait_for_selector('#sector option', state='attached')
    assert p.locator('#sector option').count()==5
    p.fill('#code','east()\neast()')
    p.click('#run')
    p.wait_for_function("document.querySelector('#status').textContent.includes('Delivered!')")
    p.context.set_offline(False)
    # Include the student flag to render the hosted login control on localhost.
    go('PyPath.html?guest=1&student=1')
    assert p.locator('.signInLink').is_visible()
    for width in (360, 1024, 1440):
        p.set_viewport_size({'width':width,'height':800})
        for theme in ('dark','light'):
            p.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
            assert p.locator('#main header h1').evaluate('e=>e.offsetHeight < 1.5*parseFloat(getComputedStyle(e).lineHeight)'), (width,theme)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width,theme)
            assert p.locator('.stat').count()==4 and p.locator('.chart .bar').count()==7
            assert p.locator('.course-meter i').evaluate('e=>e.style.width')==p.locator('.stat strong').first.inner_text()
    p.set_viewport_size({'width':360,'height':800})

    for route in ['roadmap','planner','projects','notes','practice','quizzes','resources','interview','job']:
        p.evaluate('(x)=>location.hash=x',route)
        p.wait_for_timeout(120)
        assert p.evaluate('document.documentElement.scrollWidth<=360'),route
        assert p.title()==p.get_attribute('meta[property="og:title"]','content')==p.get_attribute('meta[name="twitter:title"]','content')
        if route=='notes':
            title='HTML <em>example</em> & "quotes"'
            body='Use <strong>text</strong>\nUnicode · नमस्ते'
            p.locator('[data-act="note:new"]').first.click()
            p.fill('dialog [name=title]',title)
            p.fill('dialog [name=text]',body)
            p.click('dialog button[type=submit]')
            p.locator('.noteTile').first.wait_for()
            p.reload()
            tile=p.locator('.noteTile').first
            assert tile.locator('h2').text_content()==title
            assert tile.locator('p').text_content()==body
            assert tile.locator('em,strong').count()==0
            p.fill('#search','<strong>')
            assert tile.is_visible()
            p.fill('#search','missing notebook phrase')
            assert tile.is_hidden() and p.is_visible('#noResults')
            p.fill('#search','')
            tile.click()
            assert p.input_value('dialog [name=title]')==title
            assert p.input_value('dialog [name=text]')==body
            p.keyboard.press('Escape')
        if route=='resources':
            assert p.locator('#main a.resource[href^="resources/"]').count()==20
    for path in ['repos/','repos/fastapi-fastapi.html','projects/','resources/corey-schafer.html','lessons/variables-and-data-types.html']:
        go(path)
        assert p.title()==p.get_attribute('meta[property="og:title"]','content')==p.get_attribute('meta[name="twitter:title"]','content'),path
        if path=='projects/':
            # Other dialogs (including Ask AI) have independent checkboxes.
            milestones=p.locator('article.project fieldset input[type=checkbox][data-key]')
            assert milestones.count()==36
            assert not p.locator('#share-excerpt').is_checked()
            milestones.first.check()
            assert p.locator('.portfolio').count()==12
            p.locator('.portfolio summary').first.click()
            assert p.locator('.build-status').first.inner_text()=='1 / 3'
            with p.expect_download() as draft:
                p.locator('.export-brief').first.click()
            doc=draft.value.path().read_text('utf8')
            assert '- [x]' in doc and '## Test evidence' in doc
            p.reload()
            assert milestones.first.is_checked()
            assert not p.locator('#share-excerpt').is_checked()
    go('#dashboard')
    assert p.locator('#topbar').bounding_box()['height']<160
    for name in ('HTML','CSS','JavaScript','SQL','Backend','Python'):
        p.click(f'[data-subject="{name}"]')
        if name=='HTML':
            p.wait_for_selector('.html-hub')
            assert p.locator('.stop').count()==8
            go('#dashboard')
            continue
        p.wait_for_url('**/technologies/'+name.lower()+'/**')
        assert p.inner_text('h1')==name+' learning platform'
        assert p.evaluate('document.documentElement.scrollWidth<=360')
        go('#dashboard')
    p.click('#ui-language')
    p.wait_for_function("document.querySelector('#search-all').textContent.includes('Khojein')")
    p.click('.study-menu summary')
    assert p.locator('nav [data-guide]').count()==9
    assert p.locator('nav [data-guide][href="technologies/"]').count()==1
    assert p.evaluate('document.documentElement.scrollWidth<=360')
    p.click('.study-menu summary')
    guides=[('cheat-sheets',6),('glossary',121),('common-errors',30),('faq',25),('interview',16),('certificates',3)]
    p.click('#search-all')
    for slug,total in guides:
        href='resources/'+slug+'.html'
        title=p.get_attribute('nav a[href="'+href+'"]','data-guide')
        p.fill('#lookup-input',title)
        assert p.locator('#matches a[href="'+href+'"]').count()>=1
        p.fill('#lookup-input','')
    p.click('#lookup-close')
    assert p.inner_text('#percent').endswith('% poora')
    p.evaluate("pyLanguage.account('test-a')")
    assert p.inner_text('#ui-language')=='Hinglish'
    p.click('#ui-language')
    p.evaluate("pyLanguage.account('test-b')")
    assert p.inner_text('#ui-language')=='Hinglish'
    p.evaluate("pyLanguage.account('test-a')")
    assert p.inner_text('#ui-language')=='English'
    for slug,total in guides:
        go('resources/'+slug+'.html')
        assert p.locator('.entry').count()==total
        assert p.inner_text('#ui-language')=='English'
        if slug!='certificates':
            p.fill('#filter','zzzzzz')
            assert not p.locator('.entry:visible').count()
        p.locator('[data-theme-switch]').first.click()
        assert p.evaluate('document.documentElement.scrollWidth<=360')
    for path in ['','admin.html','profile.html','projects/','repos/','lessons/variables-and-data-types.html']+['PyPath.html?guest=1#'+r for r in ['dashboard','roadmap','planner','projects','notes','practice','quizzes','resources','interview','job']]:
        go(path)
    print('360px Hinglish, account preferences, guide discovery and filters passed')
    go('resources/challenges.html')
    p.fill('#findProblem','fewest vouchers')
    assert p.locator('.problemRow').count()==1
    p.click('.problemRow')
    assert p.inner_text('#task')=='Fewest vouchers'
    p.click('#pin')
    p.fill('#findProblem','')
    p.select_option('#solveState','Saved')
    assert p.locator('.problemRow').count()==1
    p.select_option('#solveState','Any status')
    p.select_option('#tier','Hard')
    assert p.locator('#problem option').count()==9
    p.fill('#program','def solve(data): return 0')
    p.click('#advance')
    p.select_option('#problem','merge')
    assert p.input_value('#program').endswith('return 0')
    go('resources/practice.html')
    p.wait_for_selector('#answer')
    p.fill('#answer','0')
    p.click('#attempt button')
    assert 'Try again' in p.inner_text('#result')
    p.click('#save')
    p.reload()
    p.wait_for_selector('#answer')
    assert p.inner_text('#save')=='Unsave'
    p.select_option('#queue','Retry mistakes')
    p.fill('#answer','17')
    p.click('#attempt button')
    assert 'Correct' in p.inner_text('#result')
    p.click('#next')
    assert not p.is_visible('#answer')
    for track,count in [('SQL','1200'),('Backend','1600'),('Concepts','370'),('Python','4000')]:
        p.select_option('#track',track)
        p.wait_for_selector('#answer')
        assert count in p.inner_text('#score')
        p.select_option('#queue','Daily 10')
        assert '10 in queue' in p.text_content('#position'),p.text_content('#position')
        if track!='Concepts':
            p.click('#sandbox summary')
            assert p.input_value('#source')
            p.click('#sandbox summary')
            p.select_option('#difficulty','Hard')
            assert 'Hard' in p.text_content('#position')
        else:
            assert p.is_visible('#reviewLesson')
        p.click('#reveal')
        assert p.evaluate('document.documentElement.scrollWidth<=360')
    go('repos/')
    p.wait_for_selector('[data-repo] button[aria-pressed]')
    assert p.locator('[data-repo]:visible').count()==42
    p.click('[data-filter="Testing"]')
    assert p.locator('[data-repo]:visible').count()>=3
    p.select_option('#lang','Python')
    p.select_option('#level','Intermediate')
    assert p.locator('[data-repo]:visible').count()>0
    assert p.locator('[data-repo]:visible:not([data-group="Testing"][data-lang="Python"][data-level="Intermediate"])').count()==0
    p.reload()
    p.fill('#term','trekhleb/learn-python')
    assert p.locator('[data-repo]:visible').count()==1
    p.click('[data-repo]:visible button')
    p.reload()
    p.check('#only')
    assert p.locator('[data-repo]:visible').count()==1
    p.uncheck('#only')
    p.click('[data-tab=source]')
    assert p.locator('[data-repo]:visible').count()==42
    go('repos/learn-trekhleb-learn-python.html')
    assert p.locator('ol li').count()==7
    go()
    p.keyboard.press('Control+k')
    p.fill('#lookup-input','trekhleb')
    assert p.locator('#matches a[href*="learn-trekhleb"]').count()==1
    mismatch=browser.new_page(service_workers='block',viewport={'width':360,'height':800})
    mismatch.route('**/*',lambda r:r.fulfill(content_type='text/html',body='<html><body><dialog id="lesson-dialog"></dialog></body></html>') if local_origin(r.request.url) and 'index.html?v=' in r.request.url else continue_local(r))
    mismatch.goto('http://127.0.0.1:8791/lessons/variables-and-data-types.html')
    assert mismatch.inner_text('h1')=='Variables and data types'
    mismatch.close()
    go('index.html?editor=1')
    p.wait_for_selector('#studio[open]')
    p.click('#studio-close')
    go('admin.html')
    go('profile.html')
    go('lessons/login.html')
    assert not errors,errors[:6]
    print('Mobile layout, guest tools, search, draft, preview, mock API and offline checks passed')
    browser.close()
