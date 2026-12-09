from playwright.sync_api import sync_playwright
import time
URL='http://127.0.0.1:8322/'
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox'])
 for width,height in [(320,700),(390,844),(768,1024),(1440,900)]:
  page=b.new_page(viewport={'width':width,'height':height}, device_scale_factor=1)
  errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(URL);page.wait_for_timeout(600);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'overflow at {width}'
  assert page.locator('#startBtn').is_visible();page.screenshot(path=f'/tmp/zeynab-{width}.png');assert not errs,errs;page.close()
 page=b.new_page(viewport={'width':1280,'height':800});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.goto(URL);page.wait_for_function("gameSnapshot().modelReady",timeout=30000);assert page.evaluate("gameSnapshot().renderer")=='3d';page.locator('#startBtn').click();page.keyboard.down('ArrowRight')
 # Jump before obstacles and gaps, checking only read-only player positions; no state manipulation.
 thresholds=[(500,75),(720,80),(895,75),(1180,75),(1550,75),(1830,80),(2050,75),(2390,75),(2700,80),(2860,75),(3305,75),(3600,80)]
 hazard_index={720:0,1830:1,2700:2,3600:3}
 used=set();start=time.monotonic(); maximum=0
 while time.monotonic()-start<75:
  s=page.evaluate('gameSnapshot()'); x=s['x']; maximum=max(maximum,x)
  if s['state'] in ['win','fail']:
   print('terminal:',s);break
  for i,(ob,lead) in enumerate(thresholds):
   if i not in used and x>=(s['hazards'][hazard_index[ob]]['x'] if ob in hazard_index else ob)-lead and s['grounded']:
    page.keyboard.press('Space');used.add(i);break
  page.wait_for_timeout(24)
 else: raise AssertionError(f'timeout max {maximum} state {s}')
 assert s['state']=='win',f'failed at {s}, used {used}';assert page.locator('#winScreen h2').inner_text()=='آفرین پسر مامان برنده شدی';assert s['score']>0
 page.locator('#playAgain').click();assert page.evaluate('gameSnapshot().state')=='play';page.keyboard.up('ArrowRight');page.wait_for_timeout(100);page.keyboard.press('Space');page.wait_for_timeout(90);assert page.evaluate('gameSnapshot().y')<376
 page.keyboard.down('ArrowRight');page.wait_for_timeout(1200);page.keyboard.up('ArrowRight');assert page.evaluate('gameSnapshot().x')>120
 assert not errs,errs;print('Desktop movement/jump/obstacles/full win/replay PASS')
 # mobile touch must move and jump, with actual pointer events.
 m=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);m.goto(URL);m.locator('#startBtn').click();right=m.locator('[data-key=right]').bounding_box();x=right['x']+right['width']/2;y=right['y']+right['height']/2
 # CDP touch input keeps contact held, not synthetic click.
 cdp=m.context.new_cdp_session(m);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});m.wait_for_timeout(600);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});assert m.evaluate('gameSnapshot().x')>130
 jump=m.locator('[data-key=jump]').bounding_box();cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':jump['x']+jump['width']/2,'y':jump['y']+jump['height']/2}]});m.wait_for_timeout(100);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});assert m.evaluate('gameSnapshot().y')<376;print('Mobile touch movement/jump PASS')
 b.close()
