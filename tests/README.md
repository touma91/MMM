# Additional cross-browser / crowd QA

Run these in an isolated test profile and on a local HTTP server, never against a real user save.

- `node tests/box-world-soak.cjs`: two seed runs, eight residents, 20 simulated minutes each.
- `node tests/box-world-soak.cjs --crowded`: three seed runs, twelve residents, 20 simulated minutes each. The extra QA resident identities only exist in isolated test fixtures.
- Existing browser scripts default to Chromium, with optional `CHROMIUM_EXECUTABLE`. The care scene, care console, lifecycle, save session, care bookmark, dialogue and doorway-depth smoke tests, plus small-screen smoke, also support `TEST_BROWSER=webkit` (optional `WEBKIT_EXECUTABLE`).
- Use the local port in each script. For example `python -m http.server 8796` in one terminal and `TEST_BROWSER=webkit python tests/small-screen-smoke.py` in another. Install Playwright's selected browser first. The small screen test checks actual action taps at 320×568 and 568×320 with the same hybrid save.
- Linux WebKit is useful for engine compatibility, but is not a substitute for testing on an iPhone running Safari.
