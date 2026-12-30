"""Mobile browser regression for the new living-room preview.
Run with isolated context, e.g. TEST_URL=https://.../?boxworld=preview&v=living-room-56
The accelerated clock is test-only and never touches real user saves."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_launch import launch_browser
URL=os.environ.get("TEST_URL","http://localhost:8767/?boxworld=preview")
OUT=os.environ.get("CARE_SCREENSHOTS")
if OUT: Path(OUT).mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=launch_browser(p)
 page=b.new_page(viewport={"width":390,"height":844},device_scale_factor=1,has_touch=True,is_mobile=True)
 page.add_init_script("""(()=>{const t=Date.now.bind(Date);let offset=0;Date.now=()=>t()+offset;window.advanceCareQA=ms=>offset+=ms})();""")
 errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
 def view(name):page.locator(f".mainnav-btn[onclick=\"showView('{name}')\"]").tap()
 def act(name):page.locator(f"button[onclick=\"act('{name}')\"]").tap()
 def advance(ms):page.evaluate("ms=>{advanceCareQA(ms);passive();render()}",ms)
 def shot(name):
  if OUT:page.screenshot(path=str(Path(OUT,name+".png")),full_page=True)
 def scene():return page.locator("#petstage").get_attribute("data-living-scene")
 def bounds():
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
  assert page.evaluate("""()=>[...document.querySelectorAll('.care-console .action:not([hidden])')].every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth})""")
 page.goto(URL,wait_until="networkidle");page.wait_for_function("window.V10?.ready")
 view("care");assert scene()=="nursery";bounds();shot("egg")
 act("warm");act("voice");assert page.evaluate("s.care===2 && s.stage===0")
 advance(31000);assert page.evaluate("s.stage===1");page.wait_for_timeout(2700)
 assert page.locator(".action:visible").count()==7
 for action,room in [("food","kitchen"),("bath","bathroom"),("sleep","bedroom"),("play","playroom"),("study","playroom"),("train","playroom"),("chat","playroom")]:
  before=page.evaluate("s.care")
  act(action);assert scene()==room;assert page.evaluate("s.care")==before+1
  assert page.locator(".care-living-front").is_visible();page.wait_for_timeout(650);shot(action)
  assert page.locator(".action:visible").count()==7
 before=page.evaluate("s.care");page.locator(".care-room-home").tap();assert scene()=="nursery";assert page.evaluate("s.care")==before
 for width in [320,375,390,430]:
  page.set_viewport_size({"width":width,"height":844});bounds()
 # Identity remains unrevealed until the growth clock elapses.
 assert page.evaluate("s.stage===1 && s.growth.identity===null")
 act("bath");act("sleep");act("sleep")
 view("plaza");advance(301000);assert page.evaluate("s.stage===3")
 view("care");assert scene()=="nursery";assert page.locator("#petstage").get_attribute("data-reveal")=="final"
 page.wait_for_timeout(2700);shot("final")
 assert page.locator("#sendResidentArea").is_visible();assert not page.locator(".actions").is_visible()
 view("book");assert not page.locator(".care-console").is_visible()
 view("care");assert not page.locator(".growth-celebrate").is_visible()
 page.reload(wait_until="networkidle");view("care");assert page.evaluate("s.stage===3")
 assert scene()=="nursery";page.locator("#sendResidentArea button").tap();view("care");assert page.evaluate("s.stage===0");assert scene()=="nursery"
 page.emulate_media(reduced_motion="reduce");act("warm");assert page.locator("#pet").evaluate("e=>getComputedStyle(e).animationName")=="none"
 assert not errors,errors
 print("PASS living rooms, action animations, room return, no cooldown, responsive bounds, deferred final reveal, reload/send/book, reduced motion")
 b.close()
