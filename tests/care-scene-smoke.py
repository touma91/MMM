"""Isolated mobile care room visual-state regression, without changing growth."""
from playwright.sync_api import sync_playwright
import os
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 def boot(preview=True):
  pg.goto('http://localhost:8767/'+('?boxworld=preview' if preview else ''),wait_until='networkidle')
  pg.wait_for_function('V10?.ready');pg.locator(".mainnav-btn[onclick=\"showView('care')\"]").tap()
 boot()
 assert pg.locator('#petstage').evaluate("el=>el.classList.contains('care-room')")
 assert pg.locator('#petstage').get_attribute('data-growth-stage')=='0'
 out=os.environ.get('CARE_SCREENSHOTS')
 if out:pg.screenshot(path=str(Path(out,'egg-care.png')))
 pg.locator("button[onclick=\"act('food')\"]").tap()
 assert pg.evaluate('s.care')==1;pg.wait_for_function("document.querySelector('#petstage').dataset.careAction==='eat'")
 pg.locator("button[onclick=\"act('food')\"]").tap()
 assert pg.evaluate('s.care')==2 and pg.evaluate('s.stage')==1
 pg.evaluate("()=>{s.stats.hunger=24;s.stats.happy=100;s.stats.energy=80;s.stats.clean=80;window.render()}")
 assert pg.locator('#mood').inner_text()=='おなかがすいてるみたい。'
 assert 'care-suggested' in pg.locator("button[onclick=\"act('food')\"]").get_attribute('class')
 assert pg.locator('#stats .stathead span').first.inner_text()=='満腹度'
 for action in ['play']*5+['sleep']*6:pg.locator(f"button[onclick=\"act('{action}')\"]").tap()
 assert pg.evaluate('s.stage===3 && s.age===3 && s.care===13 && s.name==="たけっち"')
 assert pg.locator('#mood').inner_text()=='広場で暮らす準備ができたよ！'
 pg.evaluate("animatePet('idle')")
 assert pg.locator('#pet').get_attribute('data-sprite-key')=='takecchiFinal:たけっち'
 assert pg.locator('#pet img').get_attribute('src')==pg.evaluate('GANISASU_CARE_PORTRAITS.takecchi')
 assert pg.locator('#petstage').get_attribute('data-growth-stage')=='3'
 pg.wait_for_timeout(150)
 if out:pg.screenshot(path=str(Path(out,'adult-care.png')))
 pg.locator("button[onclick=\"act('sleep')\"]").tap();pg.wait_for_function("document.querySelector('#petstage').dataset.careAction==='sleep'")
 if out:pg.screenshot(path=str(Path(out,'sleep-care.png')))
 pg.reload(wait_until='networkidle');pg.wait_for_function('V10?.ready');assert pg.evaluate('s.care')==13
 boot(False);assert not pg.locator('#petstage').evaluate("el=>el.classList.contains('care-room')")
 assert not pg.evaluate('!!window.GANISASU_CARE_SCENE');assert not errors,errors
 print('PASS room preview, stage-specific scale, original portrait, correct urgent need and suggestions, action feedback, save reload and unchanged default mode; no JS errors')
 b.close()
