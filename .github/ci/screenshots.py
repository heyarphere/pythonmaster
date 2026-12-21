"""Fresh guest context only. Never reuse authentication test storage."""
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path('ci-layouts')
out.mkdir(exist_ok=False)
root = 'http://127.0.0.1:8791/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    for width in (360, 411, 1280):
        page = browser.new_page(viewport={'width': width, 'height': 800},
                                reduced_motion='reduce', service_workers='block')
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(root) else r.abort())
        page.goto(root)
        for theme in ('dark', 'light'):
            if (page.locator('html').get_attribute('data-theme') or 'dark') != theme:
                page.locator('#topbar [data-theme-switch]').click()
            page.screenshot(path=out / f'home-{width}-{theme}.png', animations='disabled')
        page.close()
    browser.close()
