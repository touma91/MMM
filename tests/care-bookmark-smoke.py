"""Prevent older development bookmarks from invalidating an active hybrid save."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 page.add_init_script("(()=>{const now=Date.now.bind(Date);let offset=0;Date.now=()=>now()+offset;window.advanceQA=ms=>offset+=ms})()")
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 base='http://localhost:8799/'
 def boot(path):
  page.goto(base+path,wait_until='networkidle')
  page.wait_for_function('window.V10?.ready')
 def care():page.locator(".mainnav-btn[onclick=\"showView('care')\"]").tap()
 def tap(type):page.locator(f"button[onclick=\"act('{type}')\"]").tap()
 def advance(ms):page.evaluate('ms=>{advanceQA(ms);passive();render()}',ms)
 # No hybrid save: plain bookmark still shows the original mode.
 boot('');assert not page.evaluate('V10.boxWorldPreview')
 boot('?boxworld=preview');care();tap('warm')
 assert page.evaluate('s.stage===0 && s.care===1 && s.growth.total===1')
 # An older plain URL must preserve the current growth mode and care counter.
 boot('?v=oldBookmark#care');care()
 assert page.evaluate('V10.boxWorldPreview && !!GANISASU_CARE_GROWTH.valid(s)')
 assert 'v=oldBookmark' in page.url and page.url.endswith('#care')
 assert page.evaluate('s.stage===0 && s.care===1 && s.growth.total===1')
 assert page.locator("button[onclick=\"act('voice')\"]").is_visible()
 assert not page.locator("button[onclick=\"act('food')\"]").is_visible()
 advance(2000);tap('voice');advance(30000)
 assert page.evaluate('s.stage===1 && s.care===2 && s.growth.total===2')
 boot('');care()
 assert page.evaluate('V10.boxWorldPreview && s.stage===1 && s.care===2 && !!GANISASU_CARE_GROWTH.valid(s)')
 tap('food');assert page.evaluate('s.care===3 && s.growth.total===3')
 # Existing legacy partial saves must retain their ordinary path.
 page.evaluate("()=>{delete s.growth;s.stage=1;s.care=5;save()}")
 boot('');care();assert not page.evaluate('V10.boxWorldPreview')
 tap('food');assert page.evaluate('s.stage===1 && s.care===6 && !s.growth')
 assert not errors,errors
 print('PASS old bookmark keeps hybrid save/care mode across egg, hatch and reload; untouched legacy save stays legacy')
 b.close()
