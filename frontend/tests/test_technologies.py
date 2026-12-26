"""360px, no live traffic. Render the same preview as test_pages."""
from pathlib import Path
from urllib.parse import urlsplit
import mimetypes
from playwright.sync_api import sync_playwright
import sys
import json
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from verify_external_links import validate

for item in json.loads((Path(__file__).resolve().parents[1] / 'content/providers.json').read_text('utf8')).values():
    validate(item['url'])
for bad in ('http://www.youtube.com/', 'https://127.0.0.1/', 'https://www.youtube.com.invalid/', 'https://www.youtube.com/?ref=ad'):
    try:
        validate(bad)
    except ValueError:
        continue
    raise AssertionError('Unexpected destination accepted')

ROOT = Path(__file__).resolve().parents[2] / '.preview'
BASE = 'https://preview.invalid/'
TRACKS = ['Python', 'SQL', 'Backend', 'HTML', 'CSS', 'JavaScript']


def serve(route):
    if not route.request.url.startswith(BASE):
        return route.abort()
    f = (ROOT / urlsplit(route.request.url).path.lstrip('/')).resolve()
    if f.is_dir():
        f = f / 'index.html'
    if ROOT not in f.parents or not f.is_file():
        return route.fulfill(status=404)
    return route.fulfill(path=f, content_type='application/javascript' if f.suffix == '.js'
                         else mimetypes.guess_type(f)[0] or 'application/octet-stream')


def html_checks(p):
    url = BASE + 'technologies/html/'
    p.wait_for_url(url + '**')
    p.wait_for_selector('[role="tab"]')
    assert p.inner_text('h1') == 'HTML learning platform'
    assert p.locator('[role="tab"]').all_text_contents() == [
        'Roadmap', 'Videos', 'Projects', 'Documentation', 'Certificates']
    assert not p.locator('#starter').count()
    assert 'Search YouTube for' not in p.text_content('main')
    for tab in p.locator('[role="tab"]').all():
        tab.press('Enter')
        assert p.locator('[role="tabpanel"]:visible').count() == 1
        assert tab.get_attribute('aria-selected') == 'true'
        assert p.locator(tab.get_attribute('href')).is_visible()
    assert p.locator('#youtube a.course[href^="https://www.youtube.com/watch?v="]').count() == 2
    assert p.locator('#html-projects article').count() == 8
    p.locator('#tab-certificates').press('ArrowRight')
    for level, count in [('Beginner', 3), ('Intermediate', 3), ('Advanced', 2), ('All phases', 8)]:
        p.get_by_role('button', name=level, exact=True).click()
        assert p.locator('.stop:visible').count() == count
    p.locator('#stop-1 summary').press('Enter')
    assert p.locator('[data-open]:visible').count() == 4
    p.locator('[data-read="1-1"]').check()
    p.reload()
    p.wait_for_selector('[role="tab"]')
    assert p.inner_text('#review-count').startswith('1 / 32')
    p.locator('#stop-1 summary').click()
    for width in (320, 360, 390, 414, 474, 768, 1024, 1366, 1920):
        p.set_viewport_size({'width':width,'height':800})
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        assert p.locator('.lesson-line label').first.evaluate(
            "l=>l.offsetHeight < 2.2*parseFloat(getComputedStyle(l).lineHeight) || l.offsetHeight <= 45"), width
        assert p.locator('.tech-options a').evaluate_all(
            "links=>links.every(a=>a.getBoundingClientRect().right<=innerWidth)"), width
    p.set_viewport_size({'width':474,'height':800})
    p.locator('#lesson-1-1').press('Enter')
    p.wait_for_selector('#markup')
    assert 'Welcome' in p.input_value('#markup')
    p.click('#check-html')
    assert 'Try again' in p.inner_text('#feedback')
    p.fill('#markup','<h1>Welcome</h1>')
    p.click('#check-html')
    assert 'Structure matched' in p.inner_text('#feedback')
    assert p.inner_text('#result h1')=='Welcome'
    p.click('#tab-youtube')
    p.go_back()
    assert p.input_value('#markup')=='<h1>Welcome</h1>'
    p.fill('#markup','<script>window.bad=1</script><img src="/bad" onerror="window.bad=1"><iframe></iframe>')
    p.click('#run-html')
    assert not p.locator('#result script,#result iframe,#result img').count()
    assert not p.evaluate('window.bad')
    assert p.locator('.tutor-float').evaluate("b=>getComputedStyle(b).position==='static'")
    for i in range(1,9):
        for j in range(1,5):
            p.goto(url+f'#lesson-{i}-{j}')
            p.wait_for_selector('#markup')
            assert p.inner_text('#concept') and p.inner_text('#challenge')
            assert p.locator('#lesson-report a').count()==1
            p.click('#reset-html')
            p.click('#check-html')
            assert 'Try again' in p.inner_text('#feedback'), (i,j)
        p.goto(url+f'#build-{i}')
        assert p.inner_text('#assignment')=='Project milestones'
        p.click('#check-html')
        assert 'milestones' in p.inner_text('#feedback')
    p.goto(BASE+'?track=HTML#starter')
    p.wait_for_url(url+'#lesson-1-1')
    p.goto(BASE+'#html-videos')
    p.wait_for_url(url+'#html-videos')
    assert p.locator('#youtube').is_visible()
    p.set_viewport_size({'width':360,'height':800})
    p.goto(BASE)


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', args=['--disable-background-networking'])
    p = browser.new_page(viewport={'width':360, 'height':800}, service_workers='block')
    p.route('**/*', serve)
    p.set_default_timeout(6000)
    errors = []
    p.on('pageerror', lambda _: errors.append('script error'))
    p.goto(BASE)
    for track in ['Backend','Python','Backend','SQL','Backend','JavaScript','Backend','HTML','Backend','CSS']:
        p.click(f'[data-subject="{track}"]')
        if track == 'HTML':
            html_checks(p)
            continue
        assert p.locator('[data-subject]:visible').count()==6
        for subject in TRACKS:
            panel='#roadmap' if subject=='Backend' else '#'+subject.lower()+'-study'
            assert p.locator(panel).is_visible()==(subject==track),(track,subject)
        if track in TRACKS[3:]:
            path=p.locator('.subject-path:visible')
            assert path.locator('.py-step').count()==32
            for label,total in [('Beginner',3),('Intermediate',3),('Advanced',2),('All phases',8)]:
                path.locator(f'[data-band-filter="{label}"]').click()
                assert path.locator('.py-stage:visible').count()==total
            path.locator('a:text-is("YouTube guide")').click()
            assert path.locator('.py-extra[open] li').count()==8
            assert p.inner_text('#trackName')==track
    for name in TRACKS:
        slug = name.lower()
        if name != 'HTML':
            p.click(f'[data-subject="{name}"]')
            assert p.get_attribute('#openHub','href') == f'technologies/{slug}/'
        if name=='HTML':
            p.click('#search-all')
        else:
            p.keyboard.press('Control+k')
        p.fill('#lookup-input', name + ' hub')
        p.click(f'#matches a[href="technologies/{slug}/"]')
        p.wait_for_url(BASE + 'technologies/' + slug + '/')
        art = p.locator('canvas.tech-art')
        assert art.get_attribute('data-scene') == slug
        p.wait_for_function("""() => {
            const c=document.querySelector('canvas.tech-art');
            return c.getContext('2d').getImageData(240,152,1,1).data[3]>0
        }""")
        options = p.locator('.tech-options a')
        assert options.count() == (5 if name=='HTML' else 4)
        for card in options.all():
            target = card.get_attribute('href')
            card.focus()
            p.keyboard.press('Enter')
            p.wait_for_url('**/' + target)
            if name=='HTML':
                assert p.locator(target).is_visible()
            else:
                assert p.locator(target + ' :is(a, div.tech-link)').first.is_visible()
        if name in TRACKS[4:]:
            stages=p.locator('.web-path .py-stage')
            assert stages.count()==8
            for stage in stages.all():
                stage.locator(':scope > summary').press('Enter')
                assert stage.locator('.py-step:visible').count()==4
            assert len(set(p.locator('.web-path .py-note > summary').all_text_contents()))==32
        for _ in range(2):
            assert p.evaluate('document.documentElement.scrollWidth <= 360'), name
            p.click('[data-theme-switch]')
        providers = json.loads((ROOT.parent / 'frontend/content/providers.json').read_text('utf8'))
        hub = json.loads((ROOT.parent / 'frontend/content/technologies' / (slug + '.json')).read_text('utf8'))
        for section in ('youtube', 'certificates'):
            links = p.locator('#' + section + ' a.tech-link:not(.course)')
            assert links.evaluate_all('els => els.map(a => a.href)') == [providers[k]['url'] for k in hub[section]], name
        assert not p.locator('.tech div.tech-link').count()
        assert p.locator('.tech .tech-link a').count()==0
        assert p.locator('.tech a[href^="https:"]').evaluate_all("""links=>links.every(a=>
            a.target==='_blank' && a.rel==='noopener noreferrer' &&
            (a.matches('a.tech-link') || (a.closest('.report-note') && a.href.startsWith('https://github.com/heyarphere/pythonmaster/issues/new?'))))""")
        if name in TRACKS[:3]:
            p.locator('#practice a').nth(1).click()
            p.wait_for_function('name=>document.querySelector("#subject")?.value===name', arg=name)
        elif name!='HTML':
            p.locator('#practice a').first.click()
            p.wait_for_selector('#starter:visible')
            assert name in p.inner_text('#miniTitle')
        p.goto(BASE)
    p.click('[data-subject="Python"]')
    assert p.locator('#python-study .py-stage:visible').count()==8
    p.fill('#py-search','closures')
    assert p.locator('.py-stage:visible').count()==1
    p.click('[data-example]:visible')
    p.wait_for_function("document.querySelector('#source').value.includes('def scale')")
    assert p.url==BASE
    assert p.locator('#sandbox[open]').is_visible()
    assert p.evaluate('document.querySelector("#py-practice").scrollWidth<=360')
    p.keyboard.press('Escape')
    p.click('#topbar summary:text-is("Exercises")')
    p.click('#topbar a:text-is("Coding challenges")')
    p.wait_for_selector('#py-arena[open] .problemRow')
    for group in ['Basic I','Basic II']:
        p.select_option('#groupFilter',group)
        assert p.locator('.problemRow').count()==16
        p.locator('.problemRow').first.click()
        assert p.inner_text('#studio-task').startswith(group+' ·')
    assert p.evaluate('document.querySelector("#py-arena").scrollWidth<=360')
    p.keyboard.press('Escape')
    p.click('[data-subject="SQL"]')
    assert p.locator('#sql-study .py-stage:visible').count()==8
    assert p.locator('#python-study').is_hidden()
    p.fill('#sql-search','Keyset pagination')
    p.click('#sql-study [data-example]:visible')
    p.wait_for_function("document.querySelector('#source').value.includes('WHERE id>2')")
    assert p.input_value('#track')=='SQL'
    p.keyboard.press('Escape')
    p.click('#sql-study a:text-is("Coding challenges")')
    p.wait_for_function("document.querySelector('#subject').value==='SQL'")
    for group in ['Basic I','Basic II']:
        p.select_option('#groupFilter',group)
        assert p.locator('.problemRow').count()==16
        assert p.input_value('#problem').startswith('report-')
        assert p.locator('#tables table').count()==2
    assert p.evaluate('document.querySelector("#py-arena").scrollWidth<=360')
    p.keyboard.press('Escape')
    p.click('[data-subject="Backend"]')
    assert p.locator('#phases .phase').count()==8
    assert p.locator('#phases .lesson-row').count()==74
    assert p.locator('#backend-interview > details').count()==12
    assert p.locator('#backend-projects a').count()==12
    assert p.locator('.tutor-float').is_visible()
    p.click('.tutor-float')
    p.fill('#tutor-question','How does Redis caching work?')
    p.click('#study-hint')
    p.wait_for_selector('#tutor-links a')
    assert p.locator('#study-tutor').is_visible()
    assert p.evaluate('document.querySelector("#study-tutor").scrollWidth<=360')
    p.keyboard.press('Escape')
    p.click('#roadmap .backend-actions a:text-is("Coding challenges")')
    p.wait_for_function("document.querySelector('#subject').value==='Backend'")
    for group in ['Basic I','Basic II']:
        p.select_option('#groupFilter',group)
        assert p.locator('.problemRow').count()==16
        assert p.input_value('#problem').startswith('service-')
    p.click('#py-arena .py-toolbar [data-tutor]')
    p.click('#study-hint')
    assert p.inner_text('#tutor-answer')
    p.keyboard.press('Escape')
    p.keyboard.press('Escape')
    p.click('#resources a[href="technologies/"]')
    assert p.locator('.tech-grid a').count() == 6
    assert p.evaluate('document.documentElement.scrollWidth <= 360')
    p.click('.tech a[href="certificates/"]')
    assert p.locator('a.tech-link[target="_blank"]').count() == 19
    assert p.evaluate('document.documentElement.scrollWidth <= 360')
    # Exercise the browser API contract without downloading or using a real model.
    p.evaluate("""Object.defineProperty(window,'LanguageModel',{configurable:true,value:{
      availability:async()=>'available',
      create:async()=>({prompt:async q=>q.includes('What is a queue?')?'Local test reply':'Unexpected prompt',destroy(){}})
    }})""")
    p.click('.tutor-float')
    p.fill('#tutor-question','What is a queue?')
    p.click('#ask-form button[type=submit]')
    p.wait_for_function("document.querySelector('#tutor-answer').textContent==='Local test reply'")
    p.keyboard.press('Escape')
    # Exercise the opt-in Cloud AI UI without sending data off this test origin.
    p.route(BASE+'supabase-client.js',lambda r:r.fulfill(content_type='application/javascript',
        body="export async function getClient(){return {auth:{getSession:async()=>({data:{session:{access_token:'fixture'}}})}}}"))
    requests=[]
    def mock_cloud(route):
        requests.append(route.request.post_data_json)
        route.fulfill(json={'answer':'Cloud test reply','provider':'Gemini'})
    p.route(BASE+'api/tutor',mock_cloud)
    p.goto(BASE+'technologies/backend/')
    p.click('.tutor-float')
    assert 'English only' in p.inner_text('#study-tutor')
    p.fill('#tutor-question','Framework kaise choose karun?')
    p.click('#cloud-ask')
    p.wait_for_function("document.querySelector('#tutor-answer').textContent==='Cloud test reply'")
    assert 'Gemini' in p.inner_text('#tutor-status')
    assert requests[-1]['material']=='' and requests[-1]['includeMaterial'] is False
    p.check('#share-excerpt')
    preview=p.text_content('#excerpt-preview')
    assert preview
    p.click('#cloud-ask')
    p.wait_for_function("document.querySelector('#tutor-answer').textContent==='Cloud test reply'")
    assert len(requests)==2 and requests[-1]['material']==preview
    assert requests[-1]['includeMaterial'] is True and not p.is_checked('#share-excerpt')
    assert p.evaluate('document.querySelector("#study-tutor").scrollWidth<=360')
    assert not errors, len(errors)
    for width, motion in [(1440, 'no-preference'), (360, 'reduce')]:
        page = browser.new_page(viewport={'width': width, 'height': 800},
                                reduced_motion=motion, service_workers='block')
        page.route('**/*', serve)
        page.set_default_timeout(6000)
        page.goto(BASE)
        assert page.evaluate("sessionStorage.getItem('pypath.welcome')") == ('1' if width == 1440 else None)
        assert page.locator('#summaryCard svg.summit').is_visible()
        assert page.locator('#summaryCard canvas').count() == 0
        assert page.locator('#heroXP').is_visible()
        page.locator('#topbar details > summary:visible').first.click()
        menu = page.locator('#topbar details[open] > div').first
        assert menu.evaluate('el => getComputedStyle(el).animationName') == (
            'none' if motion == 'reduce' else 'menu-enter')
        page.keyboard.press('Escape')
        assert not menu.count()
        assert page.evaluate('getComputedStyle(document.documentElement).scrollBehavior') == (
            'auto' if motion == 'reduce' else 'smooth')
        for track in [n for n in TRACKS if n!="HTML"] + ["HTML"]:
            page.evaluate("name => document.querySelector('[data-subject=' + name + ']').click()", track)
            if track == 'HTML':
                page.wait_for_selector('.html-hub [role=tab]')
                assert page.locator('canvas.tech-art').get_attribute('data-scene')=='html'
                if motion=='reduce':
                    assert page.locator('.trail').evaluate('el=>!el.getAnimations({subtree:true}).length')
                continue
            selected = page.locator('[data-subject][aria-pressed=true]')
            assert selected.get_attribute('data-subject') == track
            assert selected.evaluate('el => el.getBoundingClientRect().left >= 0 && el.getBoundingClientRect().right <= innerWidth')
            assert selected.evaluate("el => getComputedStyle(el,'::before').animationName") == (
                'none' if motion == 'reduce' or track == 'Python' else 'subject-slide')
            panel = '#roadmap' if track == 'Backend' else '#' + track.lower() + '-study'
            assert page.locator(panel).is_visible()
            assert page.locator(panel + ' canvas.tech-art').get_attribute('data-scene') == track.lower()
            assert page.locator('canvas.tech-art:visible').count() == 1
            assert page.locator('#roadmap:visible,section[id$="-study"]:visible').count() == 1
            if motion == 'reduce':
                assert page.locator(panel).evaluate('el => !el.getAnimations().length')
        page.close()
    # Simulate grading only in this isolated preview. No requests reach a backend.
    def credit_preview(route):
        if route.request.url.startswith(BASE + 'app.js'):
            js = (ROOT / 'app.js').read_text('utf8') + """
window.testCredit = async outcome => {
  sessionUser = outcome === 'guest' ? null : {id:'local-test'};
  db = {rpc:async () => ({data:outcome === 'pass', error:outcome === 'offline'})};
  await grade(activeLesson.id, 'quiz', [], true, userEpoch);
  return [document.querySelector('#feedback').textContent, document.querySelector('#heroXP').textContent];
};"""
            return route.fulfill(body=js, content_type='application/javascript')
        return serve(route)

    credit = browser.new_page(service_workers='block', reduced_motion='reduce')
    credit.route('**/*', credit_preview)
    credit.goto(BASE + 'lessons/alembic-schema-migrations.html')
    credit.wait_for_selector('#lesson-dialog[open]')
    for index, result in enumerate(['guest', 'fail', 'offline', 'pass', 'pass']):
        message, xp = credit.evaluate('outcome => window.testCredit(outcome)', result)
        assert ('+10 XP' in message) == (index == 3), result
        assert xp == ('10 XP' if index >= 3 else '0 XP'), result
        assert not credit.evaluate("document.getAnimations().some(a => a.id === 'lesson-credit')")
    credit.close()
    browser.close()
print('All six technology hubs, search, cards, practice and directory passed at 360px')
