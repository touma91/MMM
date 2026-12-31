"""Actual game entry: thirteen approved portraits, isolated showcase and real-save
integrity; all eleven care-evolution routes are available.
Set ROSTER_MOTION_READY=1 to additionally verify all real art motion frames."""
import os
from playwright.sync_api import sync_playwright
from browser_launch import launch_browser
URL=os.environ.get('TEST_URL','http://localhost:8789/?boxworld=preview')
names=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち','とりごん','ひかりん','くろっち']
all_names=names+['つむごん','いおっち','ういっち']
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
 assert pg.evaluate('Array.from(GANISASU_CARE_GROWTH.ELIGIBLE)')==names
 view('book')
 assert pg.locator('#evolutions .evo:not([hidden])').count()==15
 assert pg.locator('#evolutions img.book-roster-portrait').count()==0
 assert pg.locator('#evolutions .book-card-status').all_text_contents().count('育成条件 準備中')==0
 assert pg.locator('#bookcount').inner_text()=='0 / 15 発見'
 assert pg.locator('.book-growth-hint[aria-label="解放条件：？？？"]').count()==3
 assert pg.locator('.book-growth-hint').count()==3
 assert pg.get_by_text('育成のヒント',exact=True).count()==0
 shot('regular-book')
 view('care')
 pg.locator("button[onclick=\"act('warm')\"]").tap()
 pg.locator("button[onclick=\"act('warm')\"]").tap()
 assert pg.evaluate('s.care===2 && s.stage===0')
 pg.evaluate('()=>{advanceRoster(11000);passive();render()}')
 assert pg.evaluate('s.stage===1')
 for a in ['sleep','sleep','bath','bath','sleep']:pg.locator(f"button[onclick=\"act('{a}')\"]").tap()
 pg.evaluate('()=>{advanceRoster(61000);passive();render()}')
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
 assert pg.evaluate('s.residents.map(r=>r.name)')==all_names
 assert pg.evaluate('[...V10.boxWorldEngine.state.residents.values()].map(r=>r.name)')==all_names
 assert pg.evaluate('localStorage!==__nativeStorage')
 pg.wait_for_function('GANISASU_ROSTER.allNames.every(n=>GANISASU_CHARACTER_POSES.ready(n)&&GANISASU_CHARACTER_POSES.directionReady(n)&&GANISASU_CHARACTER_POSES.mealReady(n)&&GANISASU_CHARACTER_POSES.playReady(n))')
 assert pg.locator('.roster-showcase').is_visible()
 shot('all-nine-plaza')
 view('book')
 assert pg.locator('#evolutions img.book-roster-portrait').count()==15
 pg.wait_for_function("Array.from(document.querySelectorAll('#evolutions img.book-roster-portrait')).every(i=>i.complete&&i.naturalHeight===420)")
 shot('all-nine-book')
 for n in all_names:
  pg.locator('#rosterPreviewSelect').select_option(n)
  pg.locator('#rosterPreviewCare').tap()
  assert pg.locator('#petname').inner_text()==n
  assert pg.locator('#pet img').get_attribute('alt')==n
  pg.wait_for_function('document.querySelector("#pet img")?.complete&&document.querySelector("#pet img").naturalHeight===420')
  assert pg.locator('#sendResidentArea').is_visible()
  # Sending an already raised resident must not duplicate them.
  pg.evaluate('sendToPlaza()')
  assert pg.evaluate('s.stage===0 && s.residents.length===15')
 # Showcase recycles without altering real save, including ownership token.
 pg.evaluate('V10Debug.save()')
 assert native()==before
 if os.environ.get('ROSTER_MOTION_READY')=='1':
  motion=pg.evaluate("""()=>Object.fromEntries(GANISASU_ROSTER.allNames.map(n=>{
   const P=GANISASU_CHARACTER_POSES,at=(pose,frame,d='east')=>P.createFrame(n,pose,frame,1,1,d).toDataURL();
   const d={};for(const dir of ['east','south','north'])d[dir]=new Set([at('idle',0,dir),at('walk',1,dir),at('walk',3,dir)]).size;
   d.meal=new Set(Array.from({length:8},(_,i)=>at('eat',i))).size;
   d.play=new Set([at('climb',0),at('climb',1),at('slide',0),at('seat',0),at('mount',0)]).size;
   return [n,d];
  }))""")
  for n,m in motion.items():
   assert m=={'east':3,'south':3,'north':3,'meal':4,'play':5},(n,m)
  print('All 15: distinguishable front/rear/side gait, 4 meal phases, 5 playground/seat/mount poses',flush=True)
 # A reload of showcase re-seeds the disposable world, never real storage.
 pg.reload(wait_until='networkidle');pg.wait_for_function('window.V10?.ready');assert native()==before
 assert pg.evaluate('s.residents.length===15')
 # Return to ordinary game. The real final evolution remains exactly the
 # earlier Butchi state, no people or unlocks from the showcase persisted.
 boot();assert pg.evaluate('s.stage===3 && s.name==="ぶっち" && s.residents.length===0 && s.discovered.length===1')
 assert pg.locator('.roster-showcase').count()==0
 assert not errors,errors
 print('PASS 15 approved portrait assets, all routes/locked book, actual care transition, all 15 demo residents & care views, no save/owner contamination, no JS exceptions',flush=True)
 # Fresh isolated profile: earn all nine by normal care and send them to
 # the plaza. The only accelerated part is time; actions use real controls.
 fresh=b.new_context(viewport={'width':320,'height':640},has_touch=True,is_mobile=True)
 pg=fresh.new_page()
 pg.add_init_script("(()=>{const t=Date.now.bind(Date);let o=0;Date.now=()=>t()+o;window.advanceRoster=ms=>o+=ms})();")
 pg.on('pageerror',lambda e:errors.append(str(e)))
 boot()
 routes=[
  ('ぶっち',['sleep','sleep','bath','bath','sleep']),
  ('たけっち',['play','play','study','study','train']),
  ('ととっち',['sleep','sleep','food','food','sleep']),
  ('かずきっち',['play']*5),
  ('あさかっち',['play','play','food','food','play']),
  ('おふうっち',['food','food','chat','chat','food']),
  ('だいっち',['food']*5),
  ('まゆっち',['play','play','chat','chat','play']),
  ('けつっち',['bath','bath','play','play','train']),
  ('とりごん',['study','study','train','train','study']),
  ('ひかりん',['study','study','bath','bath','bath']),
  ('くろっち',['food','food','train','train','food'])
 ]
 def care(a):pg.locator(f"button[data-growth-action='{a}']").tap()
 def advance(ms):pg.evaluate('ms=>{advanceRoster(ms);passive();render()}',ms)
 for i,(name,actions) in enumerate(routes):
  view('care')
  care('warm');care('voice');advance(11000)
  assert pg.evaluate('s.stage===1')
  assert pg.locator('.action:visible svg').count()==7
  assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert pg.locator('[data-console-action=train]').is_visible()
  for a in actions:care(a)
  assert pg.evaluate('s.name==="たまごっち"')
  advance(61000)
  assert pg.locator('#petname').inner_text()==name
  assert pg.locator('#pet img').get_attribute('alt')==name
  pg.locator('#sendResidentArea button').tap()
  assert pg.evaluate('s.residents.length')==i+1
  assert pg.evaluate('s.stage===0')
  assert pg.evaluate('s.discovered.length')==i+1
  if i==2:
   pg.locator('#constructionColumn[open]').wait_for(state='visible')
   pg.locator('#constructionColumn .town-column-close').tap()
 assert pg.evaluate('s.world.unlockedEggs.includes("つむごん") && s.world.unlockedEggs.includes("いおっち")')
 view('book');assert pg.locator('#bookcount').inner_text()=='12 / 15 発見'
 for i,(egg,name) in enumerate([('tsumugon','つむごん'),('iocchi','いおっち'),('uicchi','ういっち')]):
  view('care')
  pg.locator("#v9EggPicker button").filter(has_text=name).tap()
  care('warm');care('voice');advance(11000)
  for a in ['food','bath','chat','sleep','study']:care(a)
  advance(61000);assert pg.locator('#petname').inner_text()==name
  assert pg.locator('#pet img').get_attribute('src').endswith('/'+egg+'.png')
  pg.locator('#sendResidentArea button').tap()
  assert pg.evaluate('s.residents.length')==13+i
  assert pg.evaluate('s.discovered.length')==13+i
 assert pg.evaluate('s.residents.length===15 && s.discovered.length===15')
 pg.reload(wait_until='networkidle');pg.wait_for_function('window.V10?.ready')
 assert pg.evaluate('s.residents.length===15 && s.discovered.length===15')
 assert not errors,errors
 print('PASS fresh normal save: all twelve earned, all three special eggs unlocked, fifteen discoveries survive reload',flush=True)
 fresh.close()
 b.close()
