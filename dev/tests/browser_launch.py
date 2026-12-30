"""Use one mobile smoke test with either Chromium or WebKit.
The WebKit run is a Linux engine check, not an iOS Safari device test.
"""
import os

def launch_browser(playwright):
    engine = os.environ.get("TEST_BROWSER", "chromium")
    if engine == "webkit":
        return playwright.webkit.launch(
            executable_path=os.environ.get("WEBKIT_EXECUTABLE") or None,
            headless=True,
        )
    if engine != "chromium":
        raise ValueError("TEST_BROWSER must be chromium or webkit")
    return playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,
        args=["--no-sandbox", "--disable-dev-shm-usage"],
    )
