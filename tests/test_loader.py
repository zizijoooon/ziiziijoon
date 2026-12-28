"""Exercise the loader without relying on an actual slow connection."""
import os
from playwright.sync_api import sync_playwright

base = os.environ.get('BASE_URL', 'http://127.0.0.1:8322/').rstrip('/') + '/'
with sync_playwright() as p:
    browser = p.chromium.launch(args=['--no-sandbox'])
    for width, height in [(1440, 900), (390, 844), (320, 650)]:
        context = browser.new_context(viewport={'width': width, 'height': height})
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(base, wait_until='domcontentloaded')
        assert page.locator('.loader').is_visible()
        assert page.locator('.loader-title').inner_text() == 'خوش اومدی'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('.loader').wait_for(state='hidden', timeout=5000)
        assert page.locator('h1').is_visible() and not errors
        print(f'Loader works at {width}px: PASS')
        context.close()
    context = browser.new_context()
    context.route('**/script.js', lambda route: route.abort())
    page = context.new_page()
    page.goto(base, wait_until='domcontentloaded')
    page.locator('.loader').wait_for(state='hidden', timeout=5000)
    assert page.locator('h1').is_visible()
    print('Blocked script cannot trap loader: PASS')
    context.close()
    for settings in ({'java_script_enabled': False}, {'reduced_motion': 'reduce'}):
        context = browser.new_context(**settings)
        page = context.new_page()
        page.goto(base)
        page.locator('.loader').wait_for(state='hidden', timeout=3000)
        assert page.locator('h1').is_visible()
        context.close()
    print('No JS and reduced motion: PASS')
    browser.close()
