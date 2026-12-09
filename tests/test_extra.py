from playwright.sync_api import sync_playwright
import time
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox'])
 c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True); page=c.new_page(); page.goto('http://127.0.0.1:8322/');page.locator('#soundButton').click();assert page.locator('#soundButton').get_attribute('aria-label')=='فعال کردن صدا';page.locator('#soundButton').click();assert page.locator('#soundButton').get_attribute('aria-label')=='قطع صدا'
 page.wait_for_function('gameSnapshot().modelReady',timeout=30000);page.locator('#startBtn').click(); page.keyboard.down('ArrowRight');used=set();start=time.monotonic()
 while time.monotonic()-start<25:
  s=page.evaluate('gameSnapshot()');x=s['x']
  if s['state']=='fail':break
  for i,ob in enumerate([500,860]):
   if i not in used and x>(s['hazards'][0]['x']-130 if ob==860 else ob-110) and s['grounded']:page.keyboard.press('Space');used.add(i)
  page.wait_for_timeout(30)
 assert s['state']=='fail',s;assert page.locator('#failScreen').is_visible();page.keyboard.up('ArrowRight');page.locator('#retryBtn').click();assert page.evaluate('gameSnapshot().state')=='play';print('Gap -> fail and retry PASS')
 # Get same failure then exercise the home button.
 page.keyboard.down('ArrowRight');used=set();start=time.monotonic()
 while time.monotonic()-start<25:
  s=page.evaluate('gameSnapshot()');x=s['x']
  if s['state']=='fail':break
  for i,ob in enumerate([500,860]):
   if i not in used and x>(s['hazards'][0]['x']-130 if ob==860 else ob-110) and s['grounded']:page.keyboard.press('Space');used.add(i)
  page.wait_for_timeout(30)
 assert s['state']=='fail';page.keyboard.up('ArrowRight');page.locator('#failHome').click();assert page.locator('#startScreen').is_visible();print('Return to home PASS')
 # Service worker has installed and cached all assets; actual offline navigation should load and run.
 page.wait_for_function("navigator.serviceWorker.controller !== null",timeout=10000)
 page.wait_for_function("caches.open('zeynab-journey-v4').then(c=>c.keys()).then(x=>x.length>=6)")
 c.set_offline(True);page.reload(wait_until='load');page.wait_for_function('gameSnapshot().modelReady',timeout=30000);page.locator('#startBtn').click();assert page.evaluate('gameSnapshot().state')=='play';print('Offline reload and start PASS')
 b.close()
