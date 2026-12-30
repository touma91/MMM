"""Mobile entry-point QA for care experience 47 (Chromium or Linux WebKit).
Time acceleration occurs only in this isolated browser context."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_launch import launch_browser

URL=os.environ.get("TEST_URL","http://localhost:8767/?boxworld=preview")
OUT=os.environ.get("CARE_SCREENSHOTS")
if OUT: Path(OUT).mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=launch_browser(p)
    page=browser.new_page(viewport={"width":390,"height":844},device_scale_factor=1,
                          has_touch=True,is_mobile=True)
    page.add_init_script("""(()=>{const t=Date.now.bind(Date);let o=0;
      Date.now=()=>t()+o;window.advanceCareQA=ms=>o+=ms})();""")
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    def view(name):page.locator(f".mainnav-btn[onclick=\"showView('{name}')\"]").tap()
    def tap(name):page.locator(f"button[onclick=\"act('{name}')\"]").tap()
    def advance(ms):page.evaluate("ms=>{advanceCareQA(ms);passive();render()}",ms)
    def shot(name):
        if OUT: page.screenshot(path=str(Path(OUT,name+".png")),full_page=True)
    def bounds():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.evaluate("""()=>[...document.querySelectorAll('.care-console .action:not([hidden])')].every(b=>{
          const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth})""")
    page.goto(URL,wait_until="networkidle")
    page.wait_for_function("window.V10?.ready")
    view("care")
    assert page.locator(".growth-journey .journey-step:visible").count()==3
    assert page.locator(".journey-step.current").inner_text().endswith("たまご")
    assert page.locator("#growthCare").inner_text()=="0 / 2 回"
    assert page.locator("#growthCareDots i").count()==2
    assert page.locator(".action:visible").count()==2
    bounds();shot("egg")
    tap("warm")
    assert page.evaluate("s.care===1")
    assert page.locator(".care-action-feedback b").inner_text().startswith("ぽかぽか")
    assert page.locator(".care-action-prop").is_visible()
    assert page.locator("#growthCareDots i.filled").count()==1
    shot("egg-warm")
    tap("warm")
    assert page.evaluate("s.care===2 && s.stage===0")
    assert page.locator("#growthCareDots i.filled").count()==2
    advance(31000)
    assert page.evaluate("s.stage===1")
    assert page.locator("#petstage").get_attribute("data-reveal")=="hatch"
    page.wait_for_timeout(1300)
    shot("hatch")
    # An interaction during celebration cancels presentation only, not care.
    tap("sleep")
    assert page.evaluate("s.stage===1 && s.care===3")
    assert not page.locator(".growth-celebrate").is_visible()
    assert page.locator(".care-action-feedback b").inner_text().startswith("すやすや")
    assert page.locator("#growthCare").inner_text()=="1 / 5 回"
    for name in ["sleep","bath","bath","sleep"]:tap(name)
    assert page.evaluate("s.care===7 && s.stage===1 && s.growth.identity===null")
    assert page.locator(".action:visible").count()==7
    assert page.locator("#growthCareDots i.filled").count()==5
    page.wait_for_timeout(1500);shot("child")
    page.set_viewport_size({"width":320,"height":720});bounds()
    page.set_viewport_size({"width":390,"height":844})
    # Complete while looking at plaza; show one reveal when returning.
    view("plaza");advance(301000)
    assert page.evaluate('s.stage===3 && s.name==="ぶっち"')
    assert not page.locator(".growth-celebrate").is_visible()
    view("care")
    assert page.locator("#petstage").get_attribute("data-reveal")=="final"
    page.wait_for_timeout(1300)
    assert page.locator(".growth-celebrate strong").inner_text()=="ぶっち だ！"
    shot("final-reveal")
    page.wait_for_timeout(1400)
    assert not page.locator(".growth-celebrate").is_visible()
    assert page.locator("#pet img").get_attribute("src").endswith("/butchi.png")
    assert page.locator(".care-result-badge").inner_text()=="NEW！ 図鑑に登録"
    assert page.locator("#sendResidentArea").is_visible()
    assert not page.locator(".actions").is_visible()
    shot("final")
    view("book");assert not page.locator(".care-console").is_visible()
    view("care");assert not page.locator(".growth-celebrate").is_visible()
    page.reload(wait_until="networkidle")
    view("care")
    assert page.evaluate('s.stage===3 && s.name==="ぶっち"')
    assert not page.locator(".growth-celebrate").is_visible()
    page.locator("#sendResidentArea button").tap()
    assert page.evaluate('s.stage===0 && s.residents.some(r=>r.name==="ぶっち")')
    view("care");assert page.locator("#growthCareDots i").count()==2
    page.emulate_media(reduced_motion="reduce")
    tap("warm")
    assert page.locator(".care-action-prop").evaluate("e=>getComputedStyle(e).animationName")=="none"
    assert page.locator("#pet").evaluate("e=>getComputedStyle(e).animationName")=="none"
    assert not errors,errors
    print("PASS mobile egg/hatch/child/final, repeatable care, deferred one-shot reveal, reload/send/book, reduced motion, 320/390px bounds")
    browser.close()
