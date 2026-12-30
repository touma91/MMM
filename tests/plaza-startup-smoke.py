"""Cold/reload visual QA with an intentionally held atlas request.
Run against a local development server (TEST_URL, default localhost:8795).
This is a desktop engine mobile-emulation test, not a real iPhone Safari test.
"""
from playwright.sync_api import sync_playwright
from browser_launch import launch_browser
from pathlib import Path
import os

url = os.environ.get("TEST_URL", "http://localhost:8795/?boxworld=preview")
out = Path(os.environ.get("PLAZA_STARTUP_SCREENSHOTS", "/tmp/plaza-startup-55"))
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = launch_browser(p)
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    held = []
    page.route("**/js/assets/group-district-52/*.webp*", lambda route: held.append(route))
    for attempt in ("cold", "reload"):
        if attempt == "cold":
            page.goto(url, wait_until="domcontentloaded")
        else:
            page.reload(wait_until="domcontentloaded")
        page.wait_for_function("window.V10 && document.documentElement.dataset.plazaStartup==='loading'")
        assert held, "Expected a deliberately delayed district asset"
        assert page.locator("#plazaStartupStatus").is_visible()
        assert not page.locator("#plazaCanvas").is_visible()
        assert not page.locator("#zoomIn").is_visible()
        page.wait_for_timeout(750)
        # The old canvas must not secretly paint, either.
        assert page.evaluate("""()=>document.getElementById('plazaCanvas').getContext('2d')
            .getImageData(600,600,1,1).data[3]===0""")
        page.screenshot(path=str(out/(attempt+"-waiting.png")), timeout=60000)
        while held:
            held.pop().continue_()
        page.wait_for_function("V10.boxWorldEngine && document.documentElement.dataset.plazaStartup==='ready'", timeout=60000)
        assert not page.locator("#plazaStartupStatus").is_visible()
        assert page.locator("#plazaCanvas").is_visible()
        assert page.locator("#zoomIn").is_visible()
        page.screenshot(path=str(out/(attempt+"-ready.png")), timeout=60000)
        assert not errors, errors
    browser.close()
print("PASS: cold and reload cover under a deliberately delayed district, first modern frame, no old canvas paints")
