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


def code_checks(browser):
    page=browser.new_page(service_workers='block',reduced_motion='reduce')
    page.route('**/*',serve)
    page.goto(BASE+'games/code/')
    page.wait_for_selector('.card')
    assert page.locator('.card').count()==6
    # Exercise geometry even on runners with no GPU.
    counts=page.evaluate("""async ()=>{
        const {model}=await import('./worlds.js')
        const points=[[-2,0],[0,0],[2,0]]
        return ['html','css','javascript','sql','backend'].map(id=>{
            const states=[false,true].map(win=>{
                const mesh=[]
                model((x,y,z,w,h,d,color)=>{
                    if(![x,y,z,w,h,d,...color].every(Number.isFinite)||Math.min(w,h,d)<=0)
                        throw Error('invalid vertex')
                    mesh.push([x,y,z,w,h,d,color])
                },{id,win,parts:[win,win,win],guns:points,targets:points},1)
                return JSON.stringify(mesh)
            })
            return states[0]!==states[1]
        })
    }""")
    assert counts==[True]*5
    for width in (320,390,768,1024,1440):
        page.set_viewport_size({'width':width,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for subject,count in [('python',3),('html',3),('css',3),('javascript',3),('backend',4)]:
        page.locator('a[href="#'+subject+'"]').press('Enter')
        page.wait_for_selector('#editor')
        assert page.get_by_role('textbox',name='Your code').get_attribute('aria-describedby')=='goal'
        assert page.get_by_role('region',name='Game result and text map').count()==1
        assert page.locator('#feedback').get_attribute('aria-atomic')=='true'
        if subject=='python':
            page.set_viewport_size({'width':390,'height':820})
            for width in (320,375,390,474):
                page.set_viewport_size({'width':width,'height':740})
                assert page.locator('#world').evaluate("""world=>{
                    const output=document.querySelector('#output')
                    const board=document.querySelector('#stage .board').getBoundingClientRect()
                    const stage=document.querySelector('#stage').getBoundingClientRect()
                    return world.scrollHeight<=world.clientHeight+1 &&
                      output.scrollHeight<=output.clientHeight+1 &&
                      board.top>=stage.top && board.bottom<=stage.bottom &&
                      getComputedStyle(world).position!=='sticky' &&
                      document.documentElement.scrollWidth<=innerWidth
                }"""),width
            page.get_by_role('button',name='Go to code').click()
            assert page.locator('#editor').evaluate("e=>document.activeElement===e")
            page.get_by_role('button',name='Hide stage').press('Enter')
            assert not page.locator('#stage').is_visible()
            page.get_by_role('button',name='Show stage').press('Enter')
            assert page.locator('#stage').is_visible()
            page.locator('details:has(#measure) summary').click()
            page.click('#measure')
            assert 'reduced motion' in page.inner_text('#measurement')
            page.click('#timing')
            assert 'reduced motion' in page.inner_text('#timing-result')
            assert page.evaluate("""async()=>{
                const {summarize}=await import('./timing.js')
                const stats=summarize([0,16,32,72])
                return stats.p95===40 && stats.long===1 && Math.round(stats.rate)===42 && !summarize([])
            }""")
            page.emulate_media(reduced_motion='no-preference')
            page.click('#timing')
            page.wait_for_function("document.querySelector('#timing-result').textContent.includes('callbacks/s')",timeout=17000)
            page.select_option('#duration','60')
            page.click('#timing')
            page.get_by_role('button',name='Stop sample').press('Enter')
            assert 'stopped' in page.inner_text('#timing-result')
            assert page.locator('#measure').is_enabled()
            page.emulate_media(reduced_motion='reduce')
            page.locator('#device-check summary').click()
        for i in range(count):
            page.select_option('#levels',str(i))
            if i==0:
                starter=page.input_value('#editor')
                page.locator('#versions summary').press('Enter')
                assert page.locator('#swap').is_disabled()
                page.click('#pin')
                page.fill('#editor','draft text')
                assert 'draft text' in page.inner_text('#changes')
                page.click('#swap')
                assert page.input_value('#editor')==starter
                assert 'draft text' in page.inner_text('#changes')
                page.locator('#versions summary').press('Enter')
            else:
                assert page.locator('#swap').is_disabled()
            for width in (320,820,1366):
                page.set_viewport_size({'width':width,'height':800})
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if subject=='python':
                page.locator('#practice summary').click()
                page.click('#prepare')
                assert 'def at_door()' in page.input_value('#script')
                assert page.input_value('#editor') in page.input_value('#script')
                with page.expect_download() as export:
                    page.click('#save')
                import ast
                ast.parse(export.value.path().read_text('utf8'))
                page.locator('#practice summary').click()
                page.wait_for_function("document.querySelector('#stage .board') && (!document.querySelector('.dungeon-view') || document.querySelector('.dungeon-view[data-ready]'))")
            else:
                page.locator('#practice summary').click()
                page.click('#prepare')
                assert page.input_value('#editor') in page.input_value('#script')
                assert page.inner_text('#save').endswith('.txt')
                if subject=='backend':
                    import ast
                    ast.parse(page.input_value('#script'))
                page.locator('#practice summary').click()
            page.fill('#editor','wrong')
            page.click('#run')
            page.wait_for_selector('#feedback.bad',timeout=3000)
            if subject=='python' and i==1:
                page.click('#menu')
                page.locator('#retries button').first.click()
                page.wait_for_selector('#editor')
                assert page.input_value('#levels')=='1'
                assert page.locator('#tips').get_attribute('open') is not None
                page.fill('#editor','steps = 3\n'+page.text_content('#solution').replace('range(3)','range(steps)'))
            else:
                page.fill('#editor',page.text_content('#solution'))
            page.click('#run')
            if subject=='javascript' and i==2:
                page.click('#lock')
            page.wait_for_selector('#feedback.good',timeout=3000)
            page.wait_for_function("""id=>{
                const canvas=document.querySelector('.dungeon-view');
                return !canvas || (canvas.dataset.ready && canvas.dataset.world===id)
            }""",arg=subject)
            page.set_viewport_size({'width':390,'height':820})
            assert not page.locator('.dungeon-view').is_visible()
            assert page.locator('#stage > div').first.is_visible()
        page.click('#menu')
        page.wait_for_selector('.card')
    assert page.inner_text('#xp')=='1600 XP'
    page.close()


def skyline_checks(browser):
    page=browser.new_page(service_workers='block',reduced_motion='reduce')
    page.route('**/*',serve)
    page.goto(BASE+'games/skyline.html')
    for width in (320,390,768,1366):
        page.set_viewport_size({'width':width,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for code,reason in [('west()','grid'),('south()','tower'),('print(1)','Line 1')]:
        page.fill('#code',code)
        page.click('#run')
        assert reason in page.inner_text('#status')
    page.reload()
    assert 'First delivery' in page.inner_text('#revision')
    for index,path in enumerate(['ee','eess','eseseses','sseeeenn','eeeewwsssseewwww']):
        page.select_option('#sector',str(index))
        moves={'e':'east()', 's':'south()', 'w':'west()', 'n':'north()'}
        code='\n'.join(moves[c] for c in path)
        if index==2:
            code='for i in range(4):\n    east()\n    south()'
        page.fill('#code',code)
        page.locator('#run').press('Enter')
        assert 'Delivered!' in page.inner_text('#status')
        assert page.locator('#trace li').count()==len(path)
    page.reload()
    assert '5 / 5' in page.inner_text('#revision')
    page.close()


def landing_checks(p):
    # Keep the dashboard module unavailable so a transient first-paint regression is observable.
    p.route('**/dashboard.js*',lambda route:route.abort())
    p.goto(BASE)
    assert p.locator('#home-hubs').is_visible()
    assert not p.locator('#dashboard').is_visible()
    p.unroute('**/dashboard.js*')
    p.reload()
    p.wait_for_selector('.home-card')
    for width in [320, 360, 474, 768, 1366]:
        p.set_viewport_size({'width':width,'height':800})
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        assert p.locator('#main > section:visible').count()==1
        assert p.locator('.home-card:visible').count()==6
        columns=p.locator('.home-grid').evaluate("el=>getComputedStyle(el).gridTemplateColumns.split(' ').length")
        assert columns==(3 if width>930 else 2 if width>570 else 1)
        assert not p.locator('#resources:visible, #roadmap:visible, .subject-path:visible').count()
    assert p.locator('[data-island]').count()==6
    p.emulate_media(reduced_motion='no-preference')
    p.wait_for_selector('.launch-deck[data-waves]',state='detached',timeout=5000)
    p.locator('.launch-deck').hover(position={'x':850,'y':140})
    p.wait_for_selector('.launch-deck[data-waves="active"]')
    assert p.locator('.water').evaluate("""c=>{
        const rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data
        return rgba.some((v,i)=>i%4===3 && v>0)
    }""")
    p.wait_for_selector('.launch-deck[data-waves]',state='detached',timeout=5000)
    p.locator('[data-hub="python"]').focus()
    assert p.locator('[data-island="python"].lit').count()==1
    p.mouse.move(1,1)
    p.emulate_media(reduced_motion='reduce')
    p.wait_for_selector('.water',state='hidden')
    p.locator('.launch-deck').hover(position={'x':850,'y':140})
    assert not p.locator('.launch-deck[data-waves]').count()
    switch = p.get_by_role('button', name='Water ripples')
    assert switch.get_attribute('aria-pressed') == 'false'
    switch.focus()
    p.keyboard.press('Space')
    p.wait_for_selector('.launch-deck[data-waves="active"]')
    p.keyboard.press('Enter')
    p.wait_for_selector('.water', state='hidden')
    assert not p.locator('.launch-deck[data-waves]').count()
    p.emulate_media(reduced_motion='no-preference')
    for name in TRACKS:
        path='technologies/'+name.lower()+'/'
        p.locator('[data-hub="'+name.lower()+'"]').press('Enter')
        p.wait_for_url(BASE+path)
        p.wait_for_selector('.topic-map[open] .trace-box select')
        assert p.locator('#youtube a.course').count()==2,name
        assert p.locator('.topic-map select').evaluate("""el=>{
            const map=el.closest('details')
            return Array.from(el.options).every((o,i)=>{
                el.selectedIndex=i
                el.dispatchEvent(new Event('change'))
                const steps=map.querySelectorAll('.trace-steps li span')
                return steps.length===3 && [...steps].every(s=>s.textContent.trim()) &&
                    map.querySelector('a.tech-link').href.startsWith('https://www.youtube.com/watch?v=')
            })
        }"""),name
        roots=p.locator('.map-roots button')
        assert roots.count()==8
        total=0
        for root in roots.all():
            root.press('Enter')
            total+=p.locator('.topic-leaves button').count()
        assert p.locator(".topic-map option").count()==total
        assert total==(74 if name=='Backend' else 32)
        if name=='CSS':
            p.locator('.topic-leaves button').first.press('Enter')
            assert p.locator('.py-stage').last.locator('.py-note').first.get_attribute('open') is not None
        p.locator('.topic-map > summary').press('Enter')
        assert p.locator('h1').inner_text().startswith(name)
        p.locator('header .brand').click()
        p.wait_for_selector('.home-card')
    for query,context in [('variables','Backend · Lesson'),('DOM rendering','JavaScript · Lesson'),
                          ('Document structure','HTML · Lesson')]:
        p.click('#search-all')
        p.fill('#lookup-input',query)
        assert context in p.inner_text('#matches'),query
        if query=='Document structure':
            p.locator('#matches a[href$="#lesson-1-1"]').click()
            p.wait_for_selector('#markup')
            assert p.inner_text('#work-title')==query
        else:
            p.keyboard.press('Escape')
    p.goto(BASE+'#dashboard')


def recovery_checks(browser):
    page=browser.new_page(service_workers='block')
    page.route('**/*',serve)
    page.goto(BASE+'lessons/transactions.html')
    page.click('#challenge summary')
    untouched=page.input_value('#python')
    for _ in range(2):
        page.click('#grade')
        page.wait_for_function("document.querySelector('#score').textContent.includes('retry')",timeout=7000)
        assert page.input_value('#python')==untouched
    # A deliberately idle local worker and a controlled clock simulate a stalled runtime.
    page.route('**/python-worker.js*',lambda r:r.fulfill(content_type='application/javascript',body='self.onmessage=()=>{}'))
    page.clock.install()
    page.click('#grade')
    assert 'Running checks' in page.inner_text('#score')
    page.clock.fast_forward(61000)
    assert 'timed out' in page.inner_text('#score')
    assert page.input_value('#python')==untouched
    page.close()


def embedded_checks(browser):
    p=browser.new_page(service_workers='block',viewport={'width':520,'height':900},reduced_motion='reduce')
    p.set_default_timeout(8000)
    p.route('**/*',serve)
    p.route(BASE+'embedded',lambda r:r.fulfill(content_type='text/html',
        body='<iframe style="position:fixed;inset:0;border:0" width="450" height="760" sandbox="allow-scripts" src="/technologies/html/"></iframe>'))
    p.goto(BASE+'embedded')
    f=p.frame_locator('iframe')
    f.locator('.html-hub[data-ready=true]').wait_for()
    def embedded_click(selector):
        item=f.locator(selector)
        item.evaluate("el=>el.scrollIntoView({behavior:'instant',block:'center'})")
        point=item.evaluate("""el=>{
            const r=el.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
            return [x,y,el.contains(document.elementFromPoint(x,y))];
        }""")
        assert point[2]
        frame=p.locator('iframe').bounding_box()
        x,y=frame['x']+point[0],frame['y']+point[1]
        # Wait for the out-of-process frame to commit its scroll before input.
        for _ in range(20):
            p.mouse.move(x-1,y)
            p.mouse.move(x,y)
            if item.evaluate("el=>el.matches(':hover')"):
                break
            p.wait_for_timeout(50)
        assert item.evaluate("el=>el.matches(':hover')")
        p.mouse.click(x,y)
    embedded_click('#stop-1 summary')
    f.locator('#stop-1[open]').wait_for()
    embedded_click('#lesson-1-1')
    assert f.locator('#practice').is_visible()
    f.locator('#markup').wait_for(state='visible',timeout=5000)
    assert f.locator('#work-title').inner_text()=='Document structure'
    embedded_click('#tab-html-projects')
    embedded_click('#build-1')
    f.locator('#markup').wait_for(state='visible',timeout=5000)
    assert f.locator('#work-title').inner_text()=='Recipe notebook'
    p.close()
    p=browser.new_page(java_script_enabled=False,service_workers='block')
    p.route('**/*',serve)
    p.goto(BASE+'technologies/html/')
    # Exercise native details and link navigation without script-dependent pointer timing.
    p.locator('#stop-1 summary').press('Enter')
    p.locator('#stop-1[open] #lesson-1-1').wait_for(state='visible')
    p.locator('#lesson-1-1').press('Enter')
    p.wait_for_url(BASE+'technologies/html/#lesson-1-1')
    assert p.locator('.fallback:visible').count()==1
    assert 'Welcome' in p.inner_text('.fallback:visible')
    p.close()


def html_checks(p):
    url = BASE + 'technologies/html/'
    p.wait_for_url(url + '**')
    p.wait_for_selector('[role="tab"]')
    assert p.inner_text('h1') == 'HTML learning platform'
    assert p.locator('[role="tab"]').all_text_contents() == [
        'Roadmap', 'Videos', 'Projects', 'Games', 'Documentation', 'Certificates']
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
    assert p.locator('#trace li').count()==3
    p.locator('#trace-next').press('Enter')
    assert 'Step 2' in p.inner_text('#trace-status')
    assert 'Meet on Friday' in p.inner_text('#example-result h1')
    p.fill('#markup','<p>Welcome</p>')
    p.click('#check-html')
    assert 'paragraph' in p.inner_text('#feedback')
    p.fill('#markup','<h2>Welcome</h2>')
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
    p.click('#tab-html-projects')
    p.locator('#build-1').press('Enter')
    assert p.is_visible('#markup')
    p.fill('#markup','<a href="#ingredients">Jump</a><ul id="ingredients"><li>Tea</li></ul><ol><li>Boil</li></ol>')
    p.click('#check-html')
    assert p.locator('#milestones [data-done=true]').count()==3
    for i in range(1,9):
        for j in range(1,5):
            p.goto(url+f'#lesson-{i}-{j}')
            p.wait_for_selector('#markup')
            assert p.locator('#trace li').count()==3
            assert p.inner_text('#concept') and p.inner_text('#challenge')
            assert p.locator('#lesson-report a').count()==1
            p.click('#reset-html')
            p.click('#check-html')
            assert 'Try again' in p.inner_text('#feedback'), (i,j)
        p.goto(url+f'#build-{i}')
        assert p.inner_text('#assignment')=='Project milestones'
        p.click('#reset-html')
        p.click('#check-html')
        assert 'milestones' in p.inner_text('#feedback')
    p.goto(BASE+'?track=HTML#starter')
    p.wait_for_url(url+'#lesson-1-1')
    p.goto(BASE+'#html-videos')
    p.wait_for_url(url+'#html-videos')
    assert p.locator('#youtube').is_visible()
    p.set_viewport_size({'width':360,'height':800})
    p.goto(BASE+'#dashboard')


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', args=['--disable-background-networking'])
    for width,motion in [(360,'reduce'),(1280,'no-preference')]:
        lab=browser.new_page(viewport={'width':width,'height':800},service_workers='block',reduced_motion=motion)
        lab.route('**/*',serve)
        lab.add_init_script("""Object.defineProperty(window,'speechSynthesis',{value:{
            getVoices:()=>[{localService:true,name:'Demo',lang:'en-US'},{localService:true,name:'Hindi',lang:'hi-IN'}],
            addEventListener(){},cancel(){},speak(u){window.spoken=u}
        }}); window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}}""")
        lab.goto(BASE+'visual-lab/')
        for key,result in [('python','Nova'),('sql','42 · Mira'),('backend','401 · No session'),('html','Submit event'),('javascript','★ Saved'),('css','Edges aligned')]:
            lab.click('nav a[href="#'+key+'"]')
            lab.wait_for_selector('nav a[aria-current][href="#'+key+'"]')
            lab.click('#play')
            lab.click('#play')
            lab.select_option('#language','hi')
            lab.click('#voice')
            assert lab.evaluate("window.spoken.lang==='hi-IN' && window.spoken.text.length>10")
            lab.evaluate('window.spoken.onend()')
            lab.wait_for_function("document.querySelector('#counter').textContent.includes('02 / 04')")
            lab.click('#voice')
            lab.select_option('#language','en')
            lab.click('#voice')
            assert lab.evaluate("window.spoken.lang==='en-US'")
            lab.click('#voice')
            assert lab.inner_text('#takeaway')
            lab.click('#back')
            lab.click('#next')
            assert '02 / 04' in lab.inner_text('#counter')
            lab.click('#back')
            assert lab.get_attribute('#practice','href')=='../games/code/#'+key
            for i in range(4):
                lab.locator('#branches button').nth(i).press('Enter')
                assert lab.locator('#diagram svg').is_visible()
                assert lab.locator('#branches button').nth(i).get_attribute('aria-pressed')=='true'
                assert lab.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if motion=='reduce':
                assert lab.locator('#diagram').evaluate('el=>!el.getAnimations({subtree:true}).length')
            lab.click('#check')
            assert 'Try again' in lab.inner_text('#feedback')
            lab.select_option('#choice',index=1)
            lab.click('#check')
            assert result in lab.inner_text('#diagram')
            assert 'Correct.' in lab.inner_text('#feedback')
            assert lab.evaluate('document.documentElement.scrollWidth<=innerWidth')
            lab.click('#reset')
            assert '01 / 04' in lab.inner_text('#counter')
            lab.click('#play')
        lab.goto(BASE+'classroom/#python/1')
        for slug in ['python','sql','backend','html','css','javascript']:
            lab.select_option('#subject',slug)
            lab.wait_for_function("slug=>document.querySelector('#hub').getAttribute('href')==='../technologies/'+slug+'/'",arg=slug)
            assert lab.locator('#list button').count()==(74 if slug=='backend' else 32)
            title=lab.inner_text('h1')
            lab.click('#steps button:last-child')
            assert lab.locator('#record p').count()==3
            lab.click('#advance')
            lab.wait_for_function("title=>document.querySelector('h1').textContent!==title",arg=title)
            assert lab.locator('#record p').count()==1
            assert lab.inner_text('h1')==lab.inner_text('#notes h2')
            assert lab.inner_text('code').strip()
            assert lab.evaluate('document.documentElement.scrollWidth<=innerWidth')
        lab.close()
    p = browser.new_page(viewport={'width':360, 'height':800}, service_workers='block')
    p.route('**/*', serve)
    p.set_default_timeout(6000)
    errors = []
    p.on('pageerror', lambda _: errors.append('script error'))
    code_checks(browser)
    skyline_checks(browser)
    phone=browser.new_page(viewport={'width':390,'height':844},has_touch=True,service_workers='block')
    phone.route('**/*',serve)
    phone.goto(BASE)
    phone.wait_for_function("document.querySelector('.water').clientHeight>0 && document.querySelector('[data-island]').dataset.x")
    phone.locator('.launch-deck').tap(position={'x':150,'y':360})
    phone.wait_for_selector('.launch-deck[data-waves="active"]')
    phone.locator('.flight-link').tap()
    phone.wait_for_url(BASE+'games/code/')
    phone.locator('a[href="#python"]').tap()
    phone.wait_for_selector('#mission-brief')
    assert phone.inner_text('#mission-brief span')==phone.inner_text('#goal')
    phone.locator('#back-editor').tap()
    assert phone.locator('#editor').evaluate("el=>document.activeElement===el")
    original_size=phone.viewport_size
    phone.set_viewport_size({'width':360,'height':380})
    phone.wait_for_function("()=>innerHeight===380 && document.querySelector('#stage').offsetHeight<145")
    phone.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))")
    bounds=phone.evaluate("""()=>{
        const map=document.querySelector('#stage').getBoundingClientRect()
        const code=document.querySelector('#editor').getBoundingClientRect()
        return [map.top,map.bottom,code.top,code.bottom,document.querySelectorAll('.board b').length]
    }""")
    assert phone.locator('#live-map').count()==0
    assert -1<=bounds[0]<=1 and bounds[1]>=130
    assert bounds[1]<=bounds[2]+1
    assert bounds[3]<=381
    assert bounds[4]==36
    phone.fill('#editor','move_right()\nopen()')
    phone.locator('#run').tap()
    phone.wait_for_function("()=>document.querySelector('#output').innerText.includes('Hero B1') && document.querySelector('#stage .board b:nth-child(2).hero')!==null")
    phone.wait_for_selector('#feedback.bad')
    phone.set_viewport_size(original_size)
    phone.fill('#editor','movmove_right()')
    phone.locator('#run').tap()
    phone.wait_for_selector('#feedback.bad')
    phone.wait_for_selector('#stage-status:visible')
    assert phone.inner_text('#stage-status')==phone.inner_text('#feedback')
    phone.locator('#back-editor').tap()
    phone.fill('#editor',phone.text_content('#solution'))
    phone.locator('#run').tap()
    phone.wait_for_selector('#feedback.good')
    assert phone.inner_text('#stage-status')==phone.inner_text('#feedback')
    phone.set_viewport_size({'width':740,'height':375})
    assert phone.evaluate("document.documentElement.scrollWidth<=innerWidth")
    phone.close()
    landing_checks(p)
    p.goto(BASE+'#dashboard')
    p.evaluate('window.scrollTo(0,document.documentElement.scrollHeight)')
    p.wait_for_selector('#to-top:visible')
    p.locator('footer a[href="privacy.html"]').click(trial=True)
    recovery_checks(browser)
    for track in ['Backend','Python','Backend','SQL','Backend','JavaScript','Backend','HTML','Backend','CSS']:
        p.goto(BASE+'#dashboard')
        assert p.locator('#dashboard #summaryCard').is_visible()
        assert not p.locator('#trackName:visible,#learnNow:visible,#practiceNow:visible,#openHub:visible').count()
        p.click(f'[data-subject="{track}"]')
        p.wait_for_url(BASE+'technologies/'+track.lower()+'/**')
        if track == 'HTML':
            html_checks(p)
            embedded_checks(browser)
            continue
        assert p.inner_text('h1')==track+' learning platform'
        p.goto(BASE+'?track='+track)
        p.wait_for_selector('#dashboard[data-track="'+track+'"]')
        assert p.locator('#dashboard').get_attribute('data-track')==track
        assert p.text_content('#trackName')==track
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
            p.wait_for_selector('.subject-path:visible .py-extra[open] li:nth-child(8)')
            assert path.locator('.py-extra[open] li').count()==8
            assert p.text_content('#trackName')==track
    for name in TRACKS:
        slug = name.lower()
        p.goto(BASE+'#dashboard')
        assert p.get_attribute(f'[data-subject="{name}"]','href') == f'technologies/{slug}/'
        # The app loads its course and library before binding search.
        p.wait_for_function("typeof document.querySelector('#search-all')?.onclick === 'function'")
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
        assert options.count()==6
        assert p.locator('#games a[href="../../games/code/#'+slug+'"]').count()==1
        assert p.inner_text('h1') == name+' learning platform'
        for card in options.all():
            target = card.get_attribute('href')
            card.focus()
            p.keyboard.press('Enter')
            p.wait_for_url('**/' + target)
            assert p.locator(target).is_visible()
            assert p.locator('.tech [role=tabpanel]:visible').count()==1
        options.first.click()
        if name in ('CSS','JavaScript','Backend'):
            p.fill('#demo-value',{'CSS':'2','JavaScript':'10','Backend':'9'}[name])
            p.click('#demo-run')
            assert {'CSS':'3 rows','JavaScript':'90.00','Backend':'404'}[name] in p.inner_text('#demo-result')
        if name!='HTML':
            options.first.press('ArrowRight')
            assert p.locator('#youtube').is_visible()
            options.first.click()
            assert p.locator('#practice a[href*="games/"]').count()==1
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
        p.goto(BASE+'#dashboard')
    p.goto(BASE+'?track=Python')
    p.wait_for_selector('#dashboard[data-track="Python"]')
    assert p.locator('#python-study .py-stage:visible').count()==8
    p.fill('#py-search','closures')
    assert p.locator('.py-stage:visible').count()==1
    p.click('[data-example]:visible')
    p.wait_for_function("document.querySelector('#source').value.includes('def scale')")
    assert p.url==BASE+'?track=Python'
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
    p.goto(BASE+'?track=SQL')
    p.wait_for_selector('#dashboard[data-track="SQL"]')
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
    p.goto(BASE+'?track=Backend')
    p.wait_for_selector('#dashboard[data-track="Backend"]')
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
        page.wait_for_selector('.home-card')
        page.goto(BASE+'#dashboard')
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
            page.goto(BASE+'#dashboard')
            link=page.locator(f'[data-subject="{track}"]')
            link.focus()
            link.press('Enter')
            page.wait_for_url(BASE+'technologies/'+track.lower()+'/**')
            if track == 'HTML':
                page.wait_for_selector('.html-hub [role=tab]')
                assert page.locator('canvas.tech-art').get_attribute('data-scene')=='html'
                if motion=='reduce':
                    assert page.locator('.trail').evaluate('el=>!el.getAnimations({subtree:true}).length')
                continue
            assert page.inner_text('h1')==track+' learning platform'
            page.goto(BASE+'?track='+track)
            page.wait_for_selector('#dashboard[data-track="'+track+'"]')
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
