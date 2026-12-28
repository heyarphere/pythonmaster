"""Arcade only. For an independently approved, disposable, isolated Linux runner.
This script checks preconditions. It does not configure networking or install anything.
"""
from pathlib import Path
import re
import sys
import socket

def main():
    if sys.platform != 'linux' or {name for _, name in socket.if_nameindex()} != {'lo'}:
        raise SystemExit('Requires an approved isolated Linux runner with only loopback.')
    from playwright.sync_api import sync_playwright
    path=Path(sys.argv[1]).resolve()
    if path.name!='PyPath-Arcade-v2.html':
        raise SystemExit('Expected the standalone arcade review file')
    page_text=path.read_text(encoding='utf8')
    if 'data-offline' not in page_text or re.search(r'https?://|<iframe|<script[^>]+src=',page_text,re.I):
        raise SystemExit('Review the input before proceeding')
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome')
        for width in (320,360,390,474,768,1280):
            context=browser.new_context(offline=True,service_workers='block',
                reduced_motion='reduce' if width in (320,474,1280) else 'no-preference',
                viewport={'width':width,'height':800})
            blocked=[]
            errors=[]
            def deny(route):
                blocked.append(True)
                route.abort()
            context.route('**/*',deny)
            page=context.new_page()
            page.set_default_timeout(4000)
            page.on('pageerror',lambda error: errors.append(True))
            page.set_content(page_text)
            def fits():
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                assert page.evaluate("""Array.from(document.querySelectorAll('button,pre,a')).every(e=>{
                    const r=e.getBoundingClientRect();
                    return !r.width || (r.left>=-1 && r.right<=innerWidth+1)
                })""")
            fits()
            page.screenshot(path=f'games-{width}.png',full_page=True)
            page.locator('#signal summary').press('Enter')
            editor=page.locator('#source')
            editor.wait_for()
            for step,(target,key,value) in enumerate([('coach','seat','B7'),('spot','berth','C4'),('place','seat_code','A9')]):
                page.locator('#test-code').click()
                assert not page.locator('#verdict').inner_text().startswith('3/3')
                page.locator('#clue').click()
                editor.fill('<label for="append">Seat</label><input id="append" name="append"><button>Try</button>')
                page.locator('#test-code').click()
                assert page.locator('#verdict').inner_text().startswith('0/3')
                editor.fill('<input>')
                page.locator('#test-code').click()
                assert 'Include one label' in page.locator('#verdict').inner_text()
                code=f'<label for="{target}">Seat</label>\n<input id="{target}" name="{key}" value="{value}">\n<button type="button">Preview</button>'
                editor.fill(code)
                page.locator('#test-code').click()
                assert page.locator('#verdict').inner_text().startswith('3/3')
                page.locator('#pass-host label').click()
                assert page.locator('#pass-host input').evaluate('e=>e.getRootNode().activeElement===e')
                assert value in page.locator('#packet').inner_text()
                fits()
                if step==0:
                    page.screenshot(path=f'workshop-{width}.png',full_page=True,animations='disabled')
                if step<2:
                    page.locator('#forward').click()
            assert page.locator('#reward').is_visible()
            with page.expect_download() as download:
                page.locator('#export-ticket').click()
            content=download.value.path().read_text()
            assert 'value="A9"' in content and '<script' not in content
            page.locator('#repeat').click()
            assert not page.locator('#reward').is_visible()
            page.locator('#signal summary').press('Enter')
            page.locator('#night summary').press('Enter')
            fits()
            page.locator('#test-trip').click()
            assert page.locator('#ticket-status').inner_text().startswith('0/4')
            for stage,(field,name,seat) in enumerate([('seat','seat','B7'),('berth','seat_code','C4'),('place','reservation','A9')]):
                page.locator('#label-for').select_option(field)
                page.locator('#field-name').select_option(name)
                page.locator('#button-type').select_option('button')
                page.locator('#seat-label').click()
                assert page.locator('#'+field).evaluate('e=>document.activeElement===e')
                page.locator('#'+field).fill(seat)
                page.locator('#preview-pass').press('Enter')
                assert page.locator('#ticket-status').inner_text().startswith('4/4')
                assert page.locator('#payload').inner_text()=='{"'+name+'":"'+seat+'"}'
                fits()
                if not stage:
                    page.screenshot(path=f'train-{width}.png',full_page=True)
                page.locator('#next-trip').click()
            page.locator('#night summary').press('Enter')
            for key in ('html','css','javascript','python','sql','backend'):
                page.locator('#'+key).press('Enter')
                page.locator('#topic').wait_for()
                assert page.locator('#topic').evaluate('e=>document.activeElement===e')
                rounds=page.evaluate('k=>window.arcade[k].rounds',key)
                for review in (False,True):
                    for index,r in enumerate(rounds):
                        assert page.locator('#topic').inner_text()==r['topic']
                        fits()
                        if index==0 and not review:
                            page.screenshot(path=f'{key}-{width}.png',full_page=True)
                        def answer(i):
                            text=r['choices'][i][0]
                            buttons=page.locator('#choices button')
                            labels=[x.partition('·')[2].strip() for x in buttons.all_text_contents()]
                            assert labels.count(text)==1
                            buttons.nth(labels.index(text)).press('Enter')
                        if not review:
                            answer((r['correct']+1)%3)
                            assert page.locator('#next').is_hidden()
                        answer(r['correct'])
                        page.locator('#advance').press('Enter')
                        fits()
                        page.locator('#next').press('Enter')
                    if not review:
                        page.locator('#revise').press('Enter')
                assert page.locator('#revise').is_hidden()
                page.locator('#again').press('Enter')
                page.locator('#choose').press('Enter')
                assert page.locator('#menu').is_visible()
            assert not blocked and not errors
            print('Arcade checks complete',width,flush=True)
            context.close()
        browser.close()

if __name__=='__main__':
    main()
