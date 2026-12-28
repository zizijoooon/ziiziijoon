from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import os
BASE=os.environ.get('BASE_URL','http://127.0.0.1:8322/').rstrip('/')+'/'
PAGES=['index.html','about.html','projects.html','contact.html','circle.html','python.html']
with sync_playwright() as p:
 browser=p.chromium.launch(args=['--no-sandbox'])
 for width,height in [(1440,900),(390,844),(320,700)]:
  context=browser.new_context(viewport={'width':width,'height':height},permissions=['clipboard-read','clipboard-write'])
  page=context.new_page();errors=[];bad=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 and urlparse(r.url).netloc==urlparse(BASE).netloc else None)
  for path in PAGES:
   page.goto(BASE+path,wait_until='networkidle',timeout=30000);page.locator('.loader').wait_for(state='hidden',timeout=5000)
   assert page.locator('h1').count()==1,(width,path)
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,path,page.evaluate('document.documentElement.scrollWidth'))
   assert page.locator('.nav a[aria-current="page"]').count()==1,(width,path)
   assert page.locator('canvas').evaluate('(e)=>e.width>0'),(width,path)
   for img in page.locator('img').all():
    assert img.evaluate('(i)=>i.complete && i.naturalWidth > 0'),(width,path,img.get_attribute('src'))
   if path in ('index.html','projects.html'):
    assert page.locator('.project-card').count()==2
    assert page.locator('.project-card .app-icon').count()==2
    assert page.locator('.project-card .myket-badge').count()==2
   if path in ('circle.html','python.html'):
    expected='com.amirkeshvari.circledrawing' if path=='circle.html' else 'com.pydo.codess'
    assert page.locator('.detail-info .myket-badge').get_attribute('href')=='https://myket.ir/app/'+expected
   if path=='contact.html': assert page.locator('.contact-icon img').count()==4
   if path in ('index.html','contact.html','circle.html') and width!=320:page.screenshot(path=f'/home/user/new-{path[:-5]}-{width}.png',full_page=True)
  page.goto(BASE+'contact.html',wait_until='networkidle');page.locator('.loader').wait_for(state='hidden')
  page.locator('[data-copy="@Dr_am1r"]').click();assert page.evaluate('navigator.clipboard.readText()')=='@Dr_am1r'
  page.locator('[data-copy="@Doctor_PiTeR"]').click();assert page.evaluate('navigator.clipboard.readText()')=='@Doctor_PiTeR'
  if width==390:
   page.locator('.menu-toggle').click();assert page.locator('.menu-toggle').get_attribute('aria-expanded')=='true';page.locator('.nav a[href="projects.html"]').click();assert page.url.endswith('projects.html');assert page.locator('.project-card').count()==2
  assert not errors and not bad,(errors,bad)
  print('all pages, navigation, copy, responsive',width,'PASS');context.close()
 # Unassisted access without JavaScript, including all essential links.
 context=browser.new_context(java_script_enabled=False,viewport={'width':1280,'height':800});page=context.new_page();page.goto(BASE+'index.html');assert not page.locator('.loader').is_visible();assert page.locator('.project-card').count()==2;context.close()
 context=browser.new_context(reduced_motion='reduce');page=context.new_page();page.goto(BASE+'index.html');page.locator('.loader').wait_for(state='hidden');context.close();print('no-JS and reduced-motion PASS');browser.close()
