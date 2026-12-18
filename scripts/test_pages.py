"""Requires Chrome, Playwright and a local server on 8791. Block remote requests."""
import json
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
from xml.etree import ElementTree
from playwright.sync_api import sync_playwright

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
pages={path.resolve():Document(path) for path in [*Path('.').glob('*.html'),*Path('lessons').glob('*.html')]}
for path,doc in pages.items():
    for url in doc.links:
        target=(path.parent/url.path).resolve() if url.path else path
        if target.is_dir():
            target=target/'index.html'
        assert target in pages,(path,url)
        if url.fragment and target.name!='PyPath.html':
            assert url.fragment in pages[target].ids,(path,url)
for loc in ElementTree.parse('sitemap.xml').findall('.//{*}loc'):
    assert (root/loc.text.split('/pythonmaster/')[1]).exists()
print(len(pages),'documents passed static link and ID checks')
lessons=[x for x in json.loads(Path('course.json').read_text('utf8')) if x['kind']=='lesson']
assert len(lessons)==74
with sync_playwright() as w:
    browser=w.chromium.launch(channel='chrome')
    p=browser.new_page(viewport={'width':360,'height':800},reduced_motion='reduce')
    p.set_default_timeout(6000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    def go(path=''):
        p.goto('http://127.0.0.1:8791/'+path)
        p.wait_for_timeout(250)
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),path
    go()
    assert p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    for lesson in lessons:
        link='lessons/'+lesson['slug']+'.html'
        assert (root/link) in pages
        p.locator('.lesson-row[href$="'+link+'"]').evaluate('el=>el.click()')
        assert p.inner_text('#lesson-title')==lesson['title']
        assert p.input_value('#python')==lesson['starter_code']
        assert lesson['correct_answer'] in lesson['quiz_options']
        assert p.evaluate('document.querySelector("#lesson-dialog").scrollWidth <= 360')
        p.evaluate('document.querySelector("#lesson-close").click()')
        p.wait_for_function("!location.pathname.includes('/lessons/')")
    print('All 74 routes and starters passed')
    p.locator('.phase summary').first.click()
    p.locator('.lesson-row').first.click()
    p.click('#language')
    p.click('#notebook summary')
    p.fill('#memo','<b>literal text</b>')
    p.click('#bookmark')
    p.click('#card-add')
    p.click('#mark')
    p.fill('#python','print(987)')
    p.locator('#adjacent a').last.click()
    p.locator('#adjacent a').first.click()
    assert p.input_value('#python')=='print(987)'
    p.keyboard.press('Control+k')
    p.fill('#lookup-input','Redis')
    assert 'Redis caching' in p.inner_text('#matches')
    p.keyboard.press('Escape')
    p.click('#lesson-close')
    p.wait_for_timeout(100)
    p.reload()
    assert p.inner_text('#xp')=='10 XP'
    assert '<b>literal text</b>' in p.inner_text('#saved')
    assert p.locator('#due details').count()==1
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
    p.context.set_offline(False)
    go('PyPath.html?guest=1')
    for route in ['roadmap','planner','projects','notes','practice','quizzes','resources','interview','job']:
        p.evaluate('(x)=>location.hash=x',route)
        p.wait_for_timeout(120)
        assert p.evaluate('document.documentElement.scrollWidth<=360'),route
    go('admin.html')
    go('profile.html')
    go('lessons/login.html')
    assert not errors,errors
    print('Mobile layout, guest tools, search, draft, preview, mock API and offline checks passed')
    browser.close()
