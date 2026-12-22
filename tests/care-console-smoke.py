"""Actual mobile presentation: original pixel stages, tactile controls and reveal."""
from playwright.sync_api import sync_playwright
import os
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True)
 pg.add_init_script("""(()=>{const real=Date.now.bind(Date);let off=0;Date.now=()=>real()+off;window.advanceQA=ms=>off+=ms})();""")
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 def advance(ms):pg.evaluate("ms=>{advanceQA(ms);passive();render()}",ms)
 def tap(a):pg.locator(f"button[onclick=\"act('{a}')\"]").tap()
 def snap(name):
  if os.environ.get('CARE_SCREENSHOTS'):pg.screenshot(path=str(Path(os.environ['CARE_SCREENSHOTS'],name+'.png')))
 pg.goto('http://localhost:8767/?boxworld=preview',wait_until='networkidle');pg.wait_for_function('V10?.ready')
 pg.locator(".mainnav-btn[onclick=\"showView('care')\"]").tap()
 assert pg.locator('.care-console').count()==1
 assert pg.locator('.journey-step.current').inner_text().endswith('たまご')
 assert pg.locator('#pet img').get_attribute('src')==pg.evaluate('GANISASU_CARE_STAGE_ART.egg')
 assert pg.locator('.action:visible svg').count()==2
 snap('31-egg')
 tap('warm');assert pg.evaluate('s.care===1');assert pg.locator('.care-action-feedback b').inner_text().startswith('ぽかぽか')
 pg.evaluate("act('warm')");assert pg.evaluate('s.care===1')
 advance(2000);tap('voice');advance(30000);assert pg.evaluate('s.stage===1')
 assert pg.locator('#pet img').get_attribute('src')==pg.evaluate('GANISASU_CARE_STAGE_ART.baby')
 assert pg.locator('.journey-step.done').count()==1 and pg.locator('.journey-step.current').inner_text().endswith('幼少期')
 assert pg.locator('.growth-celebrate').is_visible()
 snap('31-hatch')
 pg.wait_for_timeout(1800);assert pg.locator('.action:visible svg').count()==6
 assert pg.evaluate("""()=>[...document.querySelectorAll('.care-console .action:not([hidden])')].every(b=>{const r=b.getBoundingClientRect();return r.right<=innerWidth&&r.left>=0&&r.bottom<=innerHeight+12})""")
 snap('31-child')
 # At narrower mobile widths the UI may scroll vertically, but never clip controls.
 pg.set_viewport_size({'width':320,'height':720});assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert pg.evaluate("""()=>[...document.querySelectorAll('.care-console .action:not([hidden])')].every(b=>{const r=b.getBoundingClientRect();return r.right<=innerWidth&&r.left>=0})""")
 pg.set_viewport_size({'width':390,'height':844})
 for a in ['chat','food','study','bath','sleep']:advance(46000);tap(a)
 advance(5*60*1000);assert pg.evaluate('s.stage===2')
 assert pg.locator('#pet img').get_attribute('src')==pg.evaluate('GANISASU_CARE_STAGE_ART.butchiTeen')
 pg.wait_for_timeout(1800);snap('31-teen')
 assert not errors,errors
 print('PASS original egg/baby/teen artwork; two/six pixel-painted action buttons; action feedback, stage reveal and mobile bounds')
 b.close()
