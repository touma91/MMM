"""Preview-only portrait, real final evolution and legacy fallback checks."""
from playwright.sync_api import sync_playwright
from browser_launch import launch_browser
import os
with sync_playwright() as p:
 b=launch_browser(p)
 pg=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 url=os.environ.get('TEST_URL','http://localhost:8775/')
 pg.goto(url+'?boxworld=preview',wait_until='networkidle');pg.wait_for_function('window.V10?.ready&&GANISASU_CHARACTER_POSES.ready("たけっち")')
 assert pg.evaluate("!!GANISASU_CARE_PORTRAITS.takecchi && pixelSprite('takecchiFinal').includes(GANISASU_CARE_PORTRAITS.takecchi)")
 pg.evaluate("()=>{s.stage=3;s.name='たけっち';s.discovered=['ぶっち','たけっち'];window.render();showView('care')}")
 assert pg.evaluate("document.querySelector('#pet img')?.getAttribute('src')===GANISASU_CARE_PORTRAITS.takecchi")
 assert pg.evaluate("document.querySelector('#evolutions img[alt=たけっち]')?.getAttribute('src')===GANISASU_CARE_PORTRAITS.takecchi")
 if os.environ.get('QA_SCREENSHOT'):
  pg.locator('#petstage').screenshot(path=os.environ['QA_SCREENSHOT'])
 pg.evaluate("()=>showView('book')")
 if os.environ.get('BOOK_SCREENSHOT'):pg.locator('#evolutions').screenshot(path=os.environ['BOOK_SCREENSHOT'])
 pg.goto(url,wait_until='networkidle');pg.wait_for_function('window.V10?.ready')
 assert pg.evaluate("!window.GANISASU_CARE_PORTRAITS && pixelSprite('takecchiFinal').includes(worldAssets.takecchi)")
 assert not errors,errors;print('PASS final portrait, discovered book portrait, preview-only legacy fallback; no page exceptions')
 b.close()
