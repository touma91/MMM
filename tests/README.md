# Additional cross-browser / crowd QA

Run these in an isolated test profile and on a local HTTP server, never against a real user save.

- `node tests/box-world-soak.cjs`: two seed runs, eight residents, 20 simulated minutes each.
- `node tests/box-world-soak.cjs --crowded`: three seed runs, twelve residents, 20 simulated minutes each. The extra QA resident identities only exist in isolated test fixtures.
- Existing browser scripts default to Chromium, with optional `CHROMIUM_EXECUTABLE`. The care scene, care console, lifecycle, save session, care bookmark, dialogue and doorway-depth smoke tests, plus small-screen, live-plaza, ambient scene, character direction and poses, meal motion and visibility, playground, plaza layout, rides and portrait smoke, also support `TEST_BROWSER=webkit` (optional `WEBKIT_EXECUTABLE`).
- Use the local port in each script. For example `python -m http.server 8796` in one terminal and `TEST_BROWSER=webkit python tests/small-screen-smoke.py` in another. Install Playwright's selected browser first. The small screen test checks actual action taps at 320×568 and 568×320 with the same hybrid save.
- Linux WebKit is useful for engine compatibility, but is not a substitute for testing on an iPhone running Safari.

- `python -m http.server 8795` and `python tests/live-plaza-smoke.py`: about two real minutes (no accelerated clock) with eight fixture residents, real navigation to care, food court and onsen, return to plaza and reload. Confirms continuous simulation in every scene, eight residents move, no offscreen plaza drawing, unchanged resident IDs, and no JS exceptions. `TEST_BROWSER=webkit` works with the same script.

## Roster V45
- `node tests/roster-growth.cjs`, `node tests/roster-demo-storage.cjs`: all nine actual evolution routes, exhaustive 16,807 five-action sequences, optional training, old-save migration and hidden egg, disposable showcase isolation.
- `node tests/roster-motion-canvas.cjs` and `node tests/roster-world-canvas.cjs` (optional `@napi-rs/canvas` package): actual art frames and silhouette coverage, world rendering, nine-resident navigation/dialogue and save round-trip. Set `QA_DIR` for review images.
- `ROSTER_MOTION_READY=1 python tests/roster-showcase-smoke.py`: current browser care/book/plaza test (v38+ no cooldown/adolescence) with native-storage isolation verification. Server port 8789; optional TEST_URL. Older care scene/lifecycle/portrait tests contain historical pre-v38 journey assertions; use this updated smoke for the current flow.
