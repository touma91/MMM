"""Optional browser smoke test using an isolated temporary profile.
Run against a local HTTP server only: python -m http.server 8767
Install Python Playwright and its Chromium, or set CHROMIUM_EXECUTABLE.
Never run against the real user save or production browser.
"""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1)
 ctx.add_init_script("""(()=>{const real=Date.now.bind(Date);Date.now=()=>real()+Number(sessionStorage.getItem('qa-care-clock')||0);window.__advanceCareClock=ms=>sessionStorage.setItem('qa-care-clock',String(Number(sessionStorage.getItem('qa-care-clock')||0)+ms));})();""")
 pg=ctx.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 URL='http://localhost:8767/?boxworld=preview'
 def boot(url=URL):
  pg.goto(url,wait_until='networkidle');pg.wait_for_function('window.V10?.ready && V10.boxWorldEngine',timeout=60000)
 def reload():
  pg.reload(wait_until='networkidle');pg.wait_for_function('window.V10?.ready && V10.boxWorldEngine',timeout=60000)
 def view(v):pg.locator(f".mainnav-btn[onclick=\"showView('{v}')\"]").tap()
 def action(a):
  if pg.evaluate("!!window.GANISASU_CARE_GROWTH?.valid(s)"):
   stage=pg.evaluate('s.stage')
   if stage==0:a='warm' if pg.evaluate('s.growth.stageCare===0') else 'voice'
   pg.evaluate("()=>{__advanceCareClock(46000);passive();render()}")
   pg.locator(f"button[onclick=\"act('{a}')\"]").tap()
   pg.evaluate("()=>{const G=GANISASU_CARE_GROWTH,g=s.growth,rule=G.RULES[s.stage];if(rule&&g.stageCare>=rule.care){__advanceCareClock(rule.duration+1);passive();render()}}")
  else:pg.locator(f"button[onclick=\"act('{a}')\"]").tap()
 def state():return pg.evaluate("()=>({stage:s.stage,name:s.name,care:s.care,ids:s.residents.map(r=>[r.id,r.name]),preview:[...V10.boxWorldEngine.state.residents.values()].map(r=>[r.id,r.name]),count:document.getElementById('residentCount').textContent,book:s.discovered,egg:s.world.selectedEgg,unlocks:s.world.unlockedEggs,sentinel:s.inventory.qaSentinel||0,buildings:s.world.builtBuildings.length})")
 def care(actions,expected,check_stages=False):
  view('care')
  for i,a in enumerate(actions,1):
   action(a)
   if check_stages and i in [2,7]:
    assert pg.evaluate('s.stage')=={2:1,7:2}[i]
    assert pg.locator('#pet').get_attribute('data-sprite-key')=={2:'baby',7:'butchiTeen'}[i]
    if i==7:assert pg.locator('#petname').inner_text()==expected
  assert pg.evaluate("s.stage") == 3
  assert pg.evaluate("s.name") == expected,state()
  print('evolved',expected,state()['book'],pg.locator('#pet').get_attribute('data-sprite-key'),flush=True)
 def send(expected_count):
  pg.locator('#sendResidentArea button').tap()
  d=state();assert d['stage']==0 and len(d['ids'])==expected_count and d['ids']==d['preview'] and d['count']==f'住人 {expected_count}人',d
  print('sent',d,flush=True)
 boot()
 assert pg.evaluate("Object.values(V10.boxWorldEngineSelfTest).every(Boolean) && V10.assetCount===40")
 assert pg.locator('#residentCount').inner_text()=='住人 0人'
 legacy_butchi=['play']*4+['food']*4+['sleep']*5
 butchi=['warm','voice']+['chat','food','chat','food','sleep']+['chat','food','chat','food','bath','sleep']
 take=['play']*5+['food']*2+['sleep']*6
 care(butchi,'ぶっち',True); assert pg.locator('#pet').get_attribute('data-sprite-key')=='butchiFinal:ぶっち'
 pg.evaluate("()=>{s.inventory.qaSentinel=7;V10Debug.save()}")
 send(1);first=state()['ids'][0][0];reload();assert state()['ids'][0][0]==first and state()['sentinel']==7
 care(butchi,'ぶっち');send(1);assert state()['ids'][0][0]==first
 care(take,'たけっち');assert pg.evaluate("document.querySelector('#pet img').getAttribute('src')===GANISASU_CARE_PORTRAITS.takecchi && worldAssets.takecchi!==GANISASU_CARE_PORTRAITS.takecchi")
 assert pg.evaluate("document.querySelector('#evolutions img[alt=たけっち]')?.getAttribute('src')===GANISASU_CARE_PORTRAITS.takecchi")
 reload();assert pg.evaluate("document.querySelector('#pet img').getAttribute('src')===GANISASU_CARE_PORTRAITS.takecchi");view('care')
 if os.environ.get('QA_SCREENSHOT'):pg.screenshot(path=os.environ['QA_SCREENSHOT'],full_page=False)
 send(2);second=state()['ids'][1][0];reload();assert state()['ids'][1][0]==second
 # Known legacy residents are an isolated fixture for the existing hidden-egg condition.
 pg.evaluate("()=>{V10Debug.addResident('だいっち',350,770);V10Debug.addResident('まゆっち',450,770);V10Debug.save()}")
 pg.wait_for_function("()=>s.world.unlockedEggs.includes('つむごん')")
 view('care');pg.locator("button[onclick=\"v9SelectEgg('tsumugon')\"]").tap()
 # First actions, then reload mid-raising; chosen egg must survive.
 action('food');action('food');assert state()['stage']==1
 pg.evaluate("()=>v9SelectEgg('normal')");assert state()['egg']=='tsumugon'
 reload();assert state()['stage']==1 and state()['egg']=='tsumugon'
 view('care')
 for _ in range(11):action('food')
 assert state()['name']=='つむごん' and pg.locator('#pet').get_attribute('data-sprite-key')=='unillustratedFinal:つむごん'
 send(5);assert state()['egg']=='normal' and state()['sentinel']==7
 # Real touch profile and camera buttons.
 pg.evaluate("""()=>{const e=V10.boxWorldEngine,r=e.state.residents.values().next().value;e.simulation.resetToIdle(r,1e8);r.wx=400;r.wy=900;e.camera.centerOn(400,900);V10Debug.render()}""")
 pg.wait_for_timeout(500)
 pt=pg.evaluate("""()=>{const e=V10.boxWorldEngine,r=e.state.residents.values().next().value,c=document.getElementById('plazaCanvas'),p=e.camera.worldToScreen(r.wx,r.wy-15),q=c.getBoundingClientRect();return {x:q.left+p.x*q.width/c.width,y:q.top+p.y*q.height/c.height}}""")
 pg.touchscreen.tap(pt['x'],pt['y']);pg.wait_for_function("document.getElementById('residentModal').classList.contains('open')")
 pg.evaluate("document.getElementById('residentModal').classList.remove('open')")
 view('care');pg.wait_for_timeout(700)
 pg.evaluate("""()=>{window.__counts={render:0,sync:0};const e=V10.boxWorldEngine,render=e.renderer.render,sync=V10.boxWorldSync.sync;e.renderer.render=(...a)=>{__counts.render++;return render(...a)};V10.boxWorldSync.sync=(...a)=>{__counts.sync++;return sync(...a)}}""")
 pg.wait_for_timeout(3000);counts=pg.evaluate('__counts');assert counts['render']==0 and counts['sync']<=10,counts
 print('hidden map 3 sec',counts,flush=True)
 view('plaza');pg.wait_for_timeout(500);assert pg.evaluate('__counts.render')>0
 pg.evaluate("()=>v9OpenLot('lotWest')");pg.locator('#v91ExpandAction').tap()
 pg.evaluate("()=>v9OpenLot('lotWest')");pg.locator("#buildChoices button[onclick=\"v9Build('architectOffice')\"]").tap()
 assert state()['buildings']==1;reload();assert state()['buildings']==1 and len(state()['ids'])==5 and state()['sentinel']==7 and len(state()['book'])==3
 print('reload final',state(),flush=True)
 # Reset dialog cancellation must preserve data; accepted reset clears both
 # storage layers and survives an actual reload.
 pg.once('dialog',lambda d:d.dismiss());pg.evaluate('resetGame()');assert len(state()['ids'])==5
 pg.once('dialog',lambda d:d.accept())
 pg.evaluate('resetGame()')
 pg.wait_for_function("window.V10?.ready && V10.boxWorldEngine && s.residents.length===0 && V10.boxWorldEngine.state.residents.size===0",timeout=60000)
 assert state()['book']==[] and state()['sentinel']==0 and state()['buildings']==0 and state()['unlocks']==[]
 reload();assert state()['ids']==[] and state()['preview']==[] and state()['book']==[]
 print('reset preview persisted',state(),flush=True)
 assert not errors,errors
 # Default legacy mode still raises, sends and reloads.
 boot('http://localhost:8767/')
 assert not pg.evaluate('V10.boxWorldPreview')
 assert pg.evaluate("!window.GANISASU_CARE_PORTRAITS && pixelSprite('takecchiFinal').includes(worldAssets.takecchi)")
 care(legacy_butchi,'ぶっち');pg.locator('#sendResidentArea button').tap();assert len(state()['ids'])==1
 reload();assert len(state()['ids'])==1 and state()['book']==['ぶっち']
 pg.once('dialog',lambda d:d.accept());pg.evaluate('resetGame()');pg.wait_for_function("window.V10?.ready && s.residents.length===0")
 assert state()['book']==[] and state()['ids']==[]
 print('default mode reset and reload PASS, errors',errors,flush=True)
 assert not errors
 b.close()
