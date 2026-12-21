"""Real Chromium mobile touch gestures in a fresh preview save.
Start local HTTP server on 8775. CHROMIUM_EXECUTABLE is optional.
"""
from playwright.sync_api import sync_playwright
import os, math
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto('http://localhost:8775/?boxworld=preview',wait_until='networkidle')
 pg.wait_for_function('V10?.ready&&V10.boxWorldEngine')
 def view(v):pg.locator(f".mainnav-btn[onclick=\"showView('{v}')\"]").tap();pg.wait_for_timeout(400)
 view('plaza')
 pg.evaluate("""()=>{V10Debug.addResident('ぶっち',400,900);const e=V10.boxWorldEngine,r=e.state.residents.values().next().value;e.simulation.resetToIdle(r,1e8);r.wx=400;r.wy=900;e.camera.centerOn(400,900);e.camera.zoomAt(1.5);V10Debug.render()}""")
 def snapshot():return pg.evaluate('V10.boxWorldEngine.camera.snapshot()')
 def modal():return pg.evaluate("document.querySelector('#residentModal').classList.contains('open')")
 def pt():
  return pg.evaluate("""()=>{const e=V10.boxWorldEngine,r=e.state.residents.values().next().value,c=document.querySelector('#plazaCanvas'),p=e.camera.worldToScreen(r.wx,r.wy-15),q=c.getBoundingClientRect();return {x:q.left+p.x*q.width/c.width,y:q.top+p.y*q.height/c.height}}""")
 def near(a,b,t=.1):return abs(a-b)<t
 cdp=pg.context.new_cdp_session(pg)
 def touch(kind,points):
  cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,x,y in points]})
  pg.wait_for_timeout(80)
 def tap_with_jitter(x,y):
  touch('touchStart',[(1,x,y)])
  touch('touchMove',[(1,x+3,y+2)])
  touch('touchEnd',[])
 x,y=pt().values();before=snapshot()
 tap_with_jitter(x,y)
 assert modal(),'3 CSS pixel tremor incorrectly treated as a pan'
 assert snapshot()==before,'tap must not move the town'
 pg.evaluate("document.querySelector('#residentModal').classList.remove('open')")
 # A deliberate drag moves by the full delta, including the initial slop.
 touch('touchStart',[(1,x,y)])
 touch('touchMove',[(1,x+3,y+2)])
 touch('touchMove',[(1,x+30,y+20)])
 touch('touchEnd',[])
 after=snapshot()
 rect=pg.locator('#plazaCanvas').bounding_box()
 assert near(after['x'],max(0,before['x']-30*before['viewportWidth']/rect['width']/before['scale']),.5),(before,after)
 assert near(before['y']-after['y'],20*before['viewportHeight']/rect['height']/before['scale'],.5),(before,after)
 assert not modal()
 # Shrinking much below fit must stop at the same setting as reset and minus.
 pg.locator('#zoomReset').tap()
 x=rect['x']+rect['width']/2;y=rect['y']+rect['height']/2
 fit=snapshot()['scale'];touch('touchStart',[(1,x-90,y),(2,x+90,y)])
 touch('touchMove',[(1,x-20,y),(2,x+20,y)])
 touch('touchEnd',[])
 assert near(snapshot()['scale'],fit,.001)
 pg.locator('#zoomOut').tap();assert near(snapshot()['scale'],fit,.001)
 if os.environ.get('TOUCH_SCREENSHOT'):pg.screenshot(path=os.environ['TOUCH_SCREENSHOT'])
 # Pinch, lift one finger, then continue with the other. No jump/no tap.
 touch('touchStart',[(1,x-40,y),(2,x+40,y)])
 touch('touchMove',[(1,x-75,y),(2,x+75,y)])
 zoom=snapshot();assert zoom['scale']>fit*1.6
 touch('touchEnd',[(1,x-75,y)])
 release=snapshot()
 touch('touchMove',[(2,x+72,y+2)])
 assert snapshot()==release
 touch('touchMove',[(2,x+45,y+18)])
 after=snapshot()
 assert near(after["x"]-release["x"],30*release['viewportWidth']/rect['width']/release['scale'],.5),(release,after)
 touch('touchEnd',[]);assert not modal()
 assert pg.evaluate('V10.boxWorldInput.activePointers')==0
 # Cancelled pointer capture must not leave a stuck touch or block next tap.
 touch('touchStart',[(1,x,y)]);touch('touchCancel',[])
 assert pg.evaluate('V10.boxWorldInput.activePointers')==0
 pg.evaluate('V10.boxWorldEngine.camera.centerOn(400,900);V10Debug.render()')
 x,y=pt().values();tap_with_jitter(x,y);assert modal()
 pg.evaluate("document.querySelector('#residentModal').classList.remove('open')")
 # Switching away and back does not recalculate fit using fake hidden dimensions.
 before=snapshot();view('care');view('plaza');after=snapshot()
 for key in ['x','y','scale']:assert near(before[key],after[key],.01),(before,after)
 # Empty margins don't open expansion or other panels.
 pg.evaluate('v10TapWorld(-25,1250);v10TapWorld(825,1250)')
 assert not pg.evaluate("document.querySelector('#expansionModal').classList.contains('open')")
 assert not errors,errors
 print('PASS: real jitter tap, full-distance drag, pinch floor, pinch-to-pan, cancellation, tab switch and margin taps; no JS errors')
 b.close()
