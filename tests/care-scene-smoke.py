"""Isolated mobile growth/room visual-state regression with an accelerated QA clock."""
from playwright.sync_api import sync_playwright
import os
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
 pg.add_init_script("""(()=>{const real=Date.now.bind(Date);Date.now=()=>real()+Number(sessionStorage.getItem('qa-care-clock')||0);window.__advanceCareClock=ms=>sessionStorage.setItem('qa-care-clock',String(Number(sessionStorage.getItem('qa-care-clock')||0)+ms));})();""")
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 def boot(preview=True):
  pg.goto('http://localhost:8767/'+('?boxworld=preview' if preview else ''),wait_until='networkidle')
  pg.wait_for_function('V10?.ready');pg.locator(".mainnav-btn[onclick=\"showView('care')\"]").tap()
 def advance(ms):pg.evaluate("ms=>{__advanceCareClock(ms);passive();render()}",ms)
 def action(a):pg.locator(f"button[onclick=\"act('{a}')\"]").tap()
 def care_stage(types):
  for a in types:advance(46000);action(a)
  pg.evaluate("()=>{const G=GANISASU_CARE_GROWTH,g=s.growth,rule=G.RULES[s.stage];if(rule&&g.stageCare>=rule.care){__advanceCareClock(rule.duration+1);passive();render()}}")
 boot()
 assert pg.locator('#petstage').evaluate("el=>el.classList.contains('care-room')")
 assert pg.locator('#petstage').get_attribute('data-growth-stage')=='0'
 assert pg.locator('#growthProgress').is_visible() and not pg.locator('#stats').is_visible()
 assert pg.locator("button[onclick=\"act('warm')\"]").is_visible() and not pg.locator("button[onclick=\"act('food')\"]").is_visible()
 out=os.environ.get('CARE_SCREENSHOTS')
 if out:pg.screenshot(path=str(Path(out,'egg-care30.png')))
 action('warm')
 assert pg.evaluate('s.care')==1
 assert pg.locator("button[onclick=\"act('warm')\"]").is_disabled()
 pg.evaluate("act('warm')");assert pg.evaluate('s.care')==1
 advance(2000);action('voice')
 assert pg.evaluate('s.care')==2 and pg.evaluate('s.stage')==0
 # Closed-app time advances the stage, but never skips the new stage's own care.
 pg.evaluate("()=>__advanceCareClock(35*60*1000)")
 pg.reload(wait_until='networkidle');pg.wait_for_function('V10?.ready && s.stage===1')
 pg.locator(".mainnav-btn[onclick=\"showView('care')\"]").tap()
 assert pg.evaluate("s.growth.stageCare===0 && GANISASU_CARE_GROWTH.view(s,Date.now()).remaining===0")
 assert pg.locator('#growthTime').inner_text()=='時間クリア ✓'
 pg.evaluate("()=>{Object.assign(s.growth.values,{hunger:24,happy:100,energy:80,clean:80});passive();render()}")
 assert pg.locator('#mood').inner_text()=='おなかがすいてるみたい。'
 assert 'care-suggested' in pg.locator("button[onclick=\"act('food')\"]").get_attribute('class')
 assert pg.locator('#stats .stathead span').first.inner_text()=='満腹度'
 assert pg.locator("button[onclick=\"act('study')\"]").is_visible() and pg.locator("button[onclick=\"act('chat')\"]").is_visible()
 if out:pg.screenshot(path=str(Path(out,'child-care30.png')))
 care_stage(['play','study','play','study','play']);assert pg.evaluate('s.stage===2')
 assert pg.locator('#petname').inner_text()=='たけっち'
 assert pg.evaluate("s.growth.identity==='たけっち' && !s.discovered.includes('たけっち')")
 assert pg.locator('#nickname').is_disabled()
 # Simulate a v1 hybrid teen from the previous release and reload.
 pg.evaluate("()=>{delete s.growth.identity;s.name='たまごっち';save()}")
 pg.reload(wait_until='networkidle');pg.wait_for_function('V10?.ready')
 pg.locator(".mainnav-btn[onclick=\"showView('care')\"]").tap()
 assert pg.locator('#petname').inner_text()=='たけっち'
 assert pg.evaluate("s.stage===2 && s.growth.identity==='たけっち' && s.care===7")
 pg.evaluate("()=>{s.traits.social=100;document.getElementById('nickname').value='別の名前';saveName();render()}")
 assert pg.locator('#petname').inner_text()=='たけっち'
 advance(46000);action('sleep');pg.wait_for_function("document.querySelector('#petstage').dataset.careAction==='sleep'")
 if out:pg.screenshot(path=str(Path(out,'sleep-care30.png')))
 care_stage(['play','study','play','study','play'])
 assert pg.evaluate('s.stage===3 && s.care===13 && s.name==="たけっち"')
 assert pg.locator('#mood').inner_text()=='広場で暮らす準備ができたよ！'
 pg.evaluate("animatePet('idle')")
 assert pg.locator('#pet').get_attribute('data-sprite-key')=='takecchiFinal:たけっち'
 assert pg.locator('#pet img').get_attribute('src')==pg.evaluate('GANISASU_CARE_PORTRAITS.takecchi')
 assert pg.locator('#petstage').get_attribute('data-growth-stage')=='3'
 assert not pg.locator('#growthProgress').is_visible() and pg.locator('#sendResidentArea').is_visible()
 if out:pg.screenshot(path=str(Path(out,'adult-care30.png')))
 pg.reload(wait_until='networkidle');pg.wait_for_function('V10?.ready');assert pg.evaluate('s.care===13 && s.stage===3')
 pg.evaluate("()=>{s.stage=1;s.care=5;s.name='たまごっち';delete s.growth;s.discovered=['以前の記録'];save()}")
 pg.reload(wait_until='networkidle');pg.wait_for_function('V10?.ready')
 pg.locator(".mainnav-btn[onclick=\"showView('care')\"]").tap()
 assert not pg.locator('#growthProgress').is_visible()
 action('food');assert pg.evaluate('s.care===6 && s.stage===1')
 action('food');assert pg.evaluate('s.care===7 && s.stage===2')
 assert pg.evaluate("s.discovered.includes('以前の記録')")
 boot(False);assert not pg.locator('#petstage').evaluate("el=>el.classList.contains('care-room')")
 assert not pg.evaluate('!!window.GANISASU_CARE_SCENE');assert not errors,errors
 print('PASS hybrid egg/time/care gates, closed-app hatch, original portrait, need suggestions, real sleep animation, old partial save and unchanged default mode; no JS errors')
 b.close()
