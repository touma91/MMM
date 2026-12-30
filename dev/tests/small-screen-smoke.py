"""Small viewport portrait/landscape real care controls and lifecycle."""
from playwright.sync_api import sync_playwright
from browser_launch import launch_browser
import os
with sync_playwright() as p:
 b=launch_browser(p)
 pg=b.new_page(viewport={'width':320,'height':568},has_touch=True,is_mobile=True,device_scale_factor=2)
 pg.add_init_script("(()=>{const real=Date.now.bind(Date);let off=0;Date.now=()=>real()+off;window.advanceQA=ms=>off+=ms})()")
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto(os.environ.get('TEST_URL','http://localhost:8796/?boxworld=preview'),wait_until='networkidle');pg.wait_for_function('window.V10?.ready')
 pg.locator(".mainnav-btn[onclick=\"showView('care')\"]").tap()
 def advance(ms):pg.evaluate('ms=>{advanceQA(ms);passive();render()}',ms)
 def tap(a):
  pg.locator(f"button[onclick=\"act('{a}')\"]").tap()
  assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth'),(pg.evaluate('innerWidth'),pg.evaluate('document.documentElement.scrollWidth'))
 tap('warm');advance(2000);tap('voice');advance(30000);assert pg.evaluate('s.stage===1')
 for idx,a in enumerate(['chat','food','study','bath','sleep']):
  advance(46000);tap(a);assert pg.evaluate('s.care')==idx+3
 advance(5*60*1000);assert pg.evaluate('s.stage===2')
 pg.set_viewport_size({'width':568,'height':320})
 for idx,a in enumerate(['chat','food','study','bath','sleep','play']):
  advance(46000);tap(a);assert pg.evaluate('s.care')==idx+8
 advance(15*60*1000);assert pg.evaluate('s.stage===3')
 pg.locator('#sendResidentArea button').tap()
 assert pg.evaluate('s.stage===0 && s.residents.length===1')
 assert not errors,errors
 print('PASS 320x568 portrait and 568x320 landscape actual care buttons, all growth stages and send; no horizontal overflow')
 b.close()
