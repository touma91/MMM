"""Real same-origin tabs: stale writes must not roll back care, book or plaza."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 ctx.add_init_script("(()=>{const now=Date.now.bind(Date);let offset=0;Date.now=()=>now()+offset;window.advanceQA=ms=>offset+=ms})()")
 errors=[]
 def boot():
  pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.goto('http://localhost:8798/?boxworld=preview',wait_until='networkidle');pg.wait_for_function('window.V10?.ready')
  return pg
 def care(pg):pg.locator(".mainnav-btn[onclick=\"showView('care')\"]").tap()
 key='uchino_minna_tchi_v01';box='ganisasu_box_world_v1'
 a=boot();care(a);a.evaluate("act('warm')")
 assert a.evaluate('s.care===1 && GANISASU_SAVE_SESSION.owns()')
 z=boot();care(z);z.evaluate("advanceQA(2000);act('voice')")
 z.wait_for_function('s.care===2')
 z.evaluate("()=>{V10Debug.addResident('ぶっち',400,900);V10Debug.save()}")
 def saved(pg):return pg.evaluate("()=>({care:JSON.parse(localStorage.getItem('uchino_minna_tchi_v01')).care,people:JSON.parse(localStorage.getItem('uchino_minna_tchi_v01')).residents.map(x=>x.name),box:JSON.parse(localStorage.getItem('ganisasu_box_world_v1')).residents.map(x=>x.name)})")
 expected=saved(z);assert expected=={'care':2,'people':['ぶっち'],'box':['ぶっち']},expected
 assert not a.evaluate('GANISASU_SAVE_SESSION.owns()') and z.evaluate('GANISASU_SAVE_SESSION.owns()')
 # Direct V10 save and lifecycle pagehide exercise both storage keys.
 a.evaluate("()=>{V10Debug.save();window.dispatchEvent(new Event('pagehide'));localStorage.removeItem('ganisasu_box_world_v1');localStorage.setItem('unrelated-qa','ok');sessionStorage.setItem('fixture','ok')}")
 assert saved(z)==expected
 assert z.evaluate("localStorage.getItem('unrelated-qa')==='ok'") and a.evaluate("sessionStorage.getItem('fixture')==='ok'")
 # Returning to A automatically reloads the newest save before it can accept input.
 a.bring_to_front()
 # Headless Chromium can keep both page visibilities active. A real touch
 # must also force the same reload if no browser focus event was emitted.
 if not a.evaluate('GANISASU_SAVE_SESSION.owns()'):
  a.touchscreen.tap(40,25)
 a.wait_for_function("V10?.ready && GANISASU_SAVE_SESSION.owns() && s.care===2 && s.residents.length===1")
 assert not z.evaluate('GANISASU_SAVE_SESSION.owns()')
 assert saved(a)==expected
 z.close();assert saved(a)==expected
 assert not errors,errors
 print('PASS stale tab cannot autosave, pagehide-save or remove newer data; returning tab loads latest care and both resident saves; unrelated storage unchanged')
 b.close()
