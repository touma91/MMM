"""Actual game entry: nine approved portraits, isolated showcase and real-save
integrity; pending character choices never added to ordinary care evolution.
Set ROSTER_MOTION_READY=1 to additionally verify all real art motion frames."""
import os
from playwright.sync_api import sync_playwright
from browser_launch import launch_browser
URL=os.environ.get('TEST_URL','http://localhost:8789/?boxworld=preview')
names=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち']
out=os.environ.get('ROSTER_SCREENSHOT_DIR')
if out:os.makedirs(out,exist_ok=True)
with sync_playwright() as p:
 b=launch_browser(p)
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1)
 pg=ctx.new_page()
 pg.add_init_script("""(()=>{try{window.__nativeStorage=window.localStorage}catch(e){}const t=Date.now.bind(Date);let o=0;Date.now=()=>t()+o;window.advanceRoster=ms=>o+=ms})();""")
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 def boot(demo=False):
  pg.goto(URL+('&roster=showcase' if demo else ''),wait_until='networkidle')
  pg.wait_for_function('window.V10?.ready && V10.boxWorldEngine')
 def view(v):pg.locator(f".mainnav-btn[onclick=\"showView('{v}')\"]").tap()
 def shot(name):
  if out:pg.screenshot(path=os.path.join(out,name+'.png'),full_page=True)
 def native():
  return pg.evaluate("""()=>Object.fromEntries(['uchino_minna_tchi_v01','ganisasu_box_world_v1','ganisasu_active_save_session_v1'].map(k=>[k,__nativeStorage.getItem(k)]))""")
 boot()
 assert pg.evaluate('Array.from(GANISASU_CARE_GROWTH.OFFICIAL)')==names
 assert pg.evaluate('Array.from(GANISASU_CARE_GROWTH.ELIGIBLE)')==names[:2]
 view('book')
 assert pg.locator('#evolutions .evo:not([hidden])').count()==9
 assert pg.locator('#evolutions img.book-roster-portrait').count()==0
 assert pg.locator('#evolutions .book-card-status').all_text_contents().count('育成条件 準備中')==7
 assert pg.locator('#bookcount').inner_text()=='0 / 9 発見'
 shot('regular-book')
 view('care')
 pg.locator("button[onclick=\"act('warm')\"]").tap()
 pg.locator("button[onclick=\"act('warm')\"]").tap()
 assert pg.evaluate('s.care===2 && s.stage===0')
 pg.evaluate('()=>{advanceRoster(31000);passive();render()}')
 assert pg.evaluate('s.stage===1')
 for _ in range(5):pg.locator("button[onclick=\"act('chat')\"]").tap()
 pg.evaluate('()=>{advanceRoster(301000);passive();render()}')
 assert pg.evaluate('s.stage===3 && s.name==="ぶっち" && s.care===7')
 pg.wait_for_function('document.querySelector("#pet img")?.complete')
 assert pg.locator('#pet img').get_attribute('src').endswith('/butchi.png')
 shot('normal-care')
 pg.evaluate('V10Debug.save()')
 # Navigate away once to allow original pagehide save, then load demo. Its
 # page cannot touch the original native storage including owner key.
 pg.goto('about:blank')
 boot(True)
 assert pg.evaluate('Boolean(window.GANISASU_ROSTER_DEMO)')
 before=native()
 assert before['uchino_minna_tchi_v01'] and '"name":"ぶっち"' in before['uchino_minna_tchi_v01']
 assert pg.evaluate('s.residents.map(r=>r.name)')==names
 assert pg.evaluate('[...V10.boxWorldEngine.state.residents.values()].map(r=>r.name)')==names
 assert pg.evaluate('localStorage!==__nativeStorage')
 pg.wait_for_function('GANISASU_ROSTER.names.every(n=>GANISASU_CHARACTER_POSES.ready(n)&&GANISASU_CHARACTER_POSES.directionReady(n)&&GANISASU_CHARACTER_POSES.mealReady(n)&&GANISASU_CHARACTER_POSES.playReady(n))')
 assert pg.locator('.roster-showcase').is_visible()
 shot('all-nine-plaza')
 view('book')
 assert pg.locator('#evolutions img.book-roster-portrait').count()==9
 pg.wait_for_function("Array.from(document.querySelectorAll('#evolutions img.book-roster-portrait')).every(i=>i.complete&&i.naturalHeight===420)")
 shot('all-nine-book')
 for n in names:
  pg.locator('#rosterPreviewSelect').select_option(n)
  pg.locator('#rosterPreviewCare').tap()
  assert pg.locator('#petname').inner_text()==n
  assert pg.locator('#pet img').get_attribute('alt')==n
  pg.wait_for_function('document.querySelector("#pet img")?.complete&&document.querySelector("#pet img").naturalHeight===420')
  assert pg.locator('#sendResidentArea').is_visible()
  # Sending an already raised resident must not duplicate them.
  pg.evaluate('sendToPlaza()')
  assert pg.evaluate('s.stage===0 && s.residents.length===9')
 # Showcase recycles without altering real save, including ownership token.
 pg.evaluate('V10Debug.save()')
 assert native()==before
 if os.environ.get('ROSTER_MOTION_READY')=='1':
  motion=pg.evaluate("""()=>Object.fromEntries(GANISASU_ROSTER.names.map(n=>{
   const P=GANISASU_CHARACTER_POSES,at=(pose,frame,d='east')=>P.createFrame(n,pose,frame,1,1,d).toDataURL();
   const d={};for(const dir of ['east','south','north'])d[dir]=new Set([at('idle',0,dir),at('walk',1,dir),at('walk',3,dir)]).size;
   d.meal=new Set(Array.from({length:8},(_,i)=>at('eat',i))).size;
   d.play=new Set([at('climb',0),at('climb',1),at('slide',0),at('seat',0),at('mount',0)]).size;
   return [n,d];
  }))""")
  for n,m in motion.items():
   assert m=={'east':3,'south':3,'north':3,'meal':4,'play':5},(n,m)
  print('All 9: distinguishable front/rear/side gait, 4 meal phases, 5 playground/seat/mount poses',flush=True)
 # A reload of showcase re-seeds the disposable world, never real storage.
 pg.reload(wait_until='networkidle');pg.wait_for_function('window.V10?.ready');assert native()==before
 assert pg.evaluate('s.residents.length===9')
 # Return to ordinary game. The real final evolution remains exactly the
 # earlier Butchi state, no people or unlocks from the showcase persisted.
 boot();assert pg.evaluate('s.stage===3 && s.name==="ぶっち" && s.residents.length===0 && s.discovered.length===1')
 assert pg.locator('.roster-showcase').count()==0
 assert not errors,errors
 print('PASS 9 approved portrait assets, pending growth/locked book, actual care transition, all 9 demo residents & care views, no save/owner contamination, no JS exceptions',flush=True)
 b.close()
