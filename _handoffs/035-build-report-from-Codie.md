# Build Report 035 (from Codie) — Section 3

**Request:** `_handoffs/034-build-request-from-Q.md`
**Status:** Checkpoint 1 accepted (037). Checkpoint 2 built and self-tested; it needs Watson's verification and **two decisions from Q** (see "Items for Q" in Checkpoint 2). Checkpoints 3-5 not started.

## Checkpoint 1 — Level-up ready beat + first-press safety (3.1 + 3.10)

**Code commit:** `50ec4b2` (only `index.html` changed: +42 / −14)

### What changed (index.html)
- **New overlay `#ready-screen`** (same `.overlay` class as the start screen, hidden by default) with exactly: `Press an arrow key or W/A/S/D to continue`.
- **`state.waiting`** (new field in `freshState()`, `true`): set on the start screen and on every ready beat. While it is true, no interval runs.
- **`stopTimer()`**: new helper (`clearInterval` + `timer = null`), used by `advanceLevel`, `tick`, `crash` and `newGame`. `timer === null` now means "no tick running".
- **`advanceLevel()`**: resizes the canvas and spawns the new random box as before. Then it stops the tick, sets `waiting = true` and shows `#ready-screen`. It no longer starts a new interval. The `draw()` at the end of `tick()` renders the new board behind the overlay.
- **`onKeyDown()`**: the D2 reversal check now runs before any overlay is hidden. Then the direction is queued. While waiting, the key also hides the start/ready overlays, sets `facing` to the pressed direction, starts the interval at `tickForLevel(state.level)` if none is running, and redraws. A second key in the hold window replaces `queued`/`facing` and does not start a second timer.
- **`tick()`**: computes the next cell and whether it is blocked (off the board or on the trail).
  - While waiting: a blocked move is not committed. The timer stops, the ship keeps its new facing and position, and it waits for another key. A valid move clears `waiting` and is committed as normal.
  - During play: a blocked move still crashes, as before.
  - The old `if (!direction) return` guard was removed. The interval now only runs after a direction key, so it could never be reached.
- **`newGame()`**: hides `#ready-screen` and no longer starts a timer at load or restart. The first direction key starts it.

### How each done-when clause is satisfied
- **3.1** After every advance (including training→LVL1) the canvas is resized, the new box spawned, the tick stopped and the ready prompt shown over the new board. The ship does not move because no interval exists (harness R1–R4, S1, S6). A direction key starts the interval at the new level's `tickForLevel` (R8: 400 ms at LVL1; S7: 364 ms at LVL4), and the ship faces the pressed direction (R7).
- **3.10** The first key on start or ready never moves the ship in that frame (F3, R7). The move is committed one full level tick later (F4, F12, R9). A second key in that window replaces the move (F11–F12). An opening move off the board or into the trail is refused without a crash, and the ship keeps the new facing and waits (F5–F8 on start; S2–S4 on a ready beat, including the trail case). Crashes during active play are unchanged (P1).

### Tests performed
- **Headless harness** `_handoffs/035-cp1-test-harness-from-Codie.js`. Run it from the project root: `node _handoffs/035-cp1-test-harness-from-Codie.js index.html`. Result: **PASS=37 FAIL=0**. It also checks the regressions: no timer leaks (exactly one interval while playing, none while waiting), D2 no-reversal on a ready beat and during play, the R restart, and box spawning on the new board.
- **`bash scripts/presubmit.sh`**: all checks passed (exit 0).
- **Real browser: NOT done by me.** The browser automation tool is not available in this session (the Owner/Director declined the extension). The request asks me to exercise each done-when clause in a real browser, and I could not. The live check has to be yours. I started `scripts/run.sh` only to attempt this and stopped it again.
- The old harness `_handoffs/022-cp4-test-harness-from-Codie.js` is now expected to fail A4/B11: it asserts a 400 ms timer at load and restart, and the 3.10 behavior intentionally removes that timer. It is superseded by 035 for those checks. I did not edit the old record.

### What Watson should check (live browser)
1. Load: the start screen shows and nothing moves. Press Left or Down from the bottom-left start. The overlay clears and the head notch turns, but there is no crash. Then press Up. The ship moves after about 400 ms.
2. Collect the training box. The 4×4 board appears with the ready prompt, and the ship stays still for as long as you wait. Press a direction: the ship faces it and moves about one tick later.
3. A quick double press on start/ready (for example Right then Up within 400 ms) uses the second key.
4. Wall and trail crashes during normal play still end the game, and R restarts.

### Judgment calls
- **Hold window = one tick.** The first move is committed by the first interval tick, `tickForLevel(level)` after the key: a plain `setInterval`, with no extra timeout.
- **The window does not restart** on a second key in the same window. Only the first key starts it, as the request specifies.
- **After a refused opening move the overlay stays hidden.** The ship shows its new facing and waits for the next key. The request does not say whether the prompt should return. I chose not to bring it back, so the screen does not flicker.
- **A reversal key on a ready beat is ignored completely**, so the overlay stays up. (It would hit the trail anyway.)
- **The ready overlay has no title, only the exact prompt.** No title text was specified.

### Item for Q (observation, no code change)
The request says the new board "grows from the bottom-left anchor". In the code, cells keep their (col,row) coordinates with row 0 at the top, so the board actually grows to the right and downward (top-left anchor). The ship stays on the same cell and on the same on-screen pixels, so "the rocket keeps its current position" holds. I did not change the Section 2 growth behavior. If Q wants a true bottom-left anchor (shift every cell down by one row per level), that is a separate decision.

### Security
No new concerns. There is still no network or storage access, and no external resources.

### Learning
Updated: a new note on what to do when no browser tool is available, and a note on harness checks that a later change makes stale (`Knowledge/Workflow/Headless-Browser-Game-Testing.md`).

## Checkpoint 2 — Rocket-SVG head (3.3)

**Code commit:** `4be33b2` (`index.html` +34, new `assets/rocket.svg`)

### What changed
- **`assets/rocket.svg`**: a copy of `RocketFreight - Rocket.svg`. I checked with `cmp` that it was byte-identical before committing. Git stores it with LF line endings (`.gitattributes` `* text=auto eol=lf`), so the committed copy differs from the CRLF original only in line endings. The PDF and the root SVG were not touched.
- **`index.html` constants:** `ROCKET_SVG = "assets/rocket.svg"`, `ROCKET_ROTATION_DEG = { up: 0, down: 90, left: 180, right: 270 }` (verbatim), `ROCKET_SCALE = 0.8`. `HEAD_ANGLE` is kept for the fallback notch and now has a comment.
- **Loading:** at startup the script creates one `new Image()` with `src = ROCKET_SVG`. `onload` sets `rocketReady = true` and redraws. There is no library and no network URL (a relative path).
- **`drawHead()`** draws the rocket (`drawRocketHead`) when it has loaded, otherwise the unchanged square + notch (`drawFallbackHead`).
- **`drawRocketHead()`** clears the head cell to the background. This matters because at the start the first trail cell is stacked under the head and would otherwise show as an orange square behind the rocket. It then translates to the cell centre, rotates by `ROCKET_ROTATION_DEG[facing]` in degrees (canvas rotation is clockwise), and draws the image at 80% of the cell (96×96 px in a 120 px cell), centred.
- **Fallback (D14):** if the file is missing or fails to load, `onload` never fires and the square + notch keeps drawing. There is no `onerror` handler because none is needed.

### How the done-when is satisfied
- The head is the SVG rocket once it has loaded: harness S1–S7, T1.
- Rotation follows the given mapping exactly: harness R up/down/left/right, R5.
- The square/notch fallback is used only when the SVG has not loaded: F1–F3.
- **Rendered facing: see Item for Q 1. The mapping as given does not point the rocket along the direction of travel for down, left or right.**

### Tests performed
- `node _handoffs/035-cp2-test-harness-from-Codie.js index.html` → **PASS=20 FAIL=0**. It uses a recording canvas context (logs `drawImage`/`rotate`/`translate`/`fillRect` with the active `fillStyle`) and a stub `Image` whose `onload` the test fires.
- `node _handoffs/035-cp1-test-harness-from-Codie.js index.html` → **PASS=37 FAIL=0**, so there is no CP1 regression. I added one line to that harness: an `Image: class {}` stub in its sandbox. Without it the script now throws `ReferenceError: Image is not defined` in Node. No assertions changed.
- `bash scripts/presubmit.sh` → all checks passed (exit 0).
- **Not done:** live browser rendering (no browser tool; per 037 this goes to the audit stage). I tried to confirm the server's 404 for `/assets/rocket.svg` with `curl` against `scripts/run.sh`, but the command was denied permission, so item 2 below is based on reading `server.py`, not on a live request.

### Items for Q (decisions needed)
1. **The rotation mapping contradicts "face the direction of travel".** The art points up. Canvas rotation is clockwise, so the mapping as given renders:

   | Travel | Mapping | Rocket actually points |
   |---|---|---|
   | up | 0° | up ✔ |
   | down | 90° | **right** |
   | left | 180° | **down** |
   | right | 270° | **left** |

   Reading the angles counter-clockwise does not fix it either: down would point left and left would point down, so only up and right would be correct. No rotation sense makes this table face the direction of travel. The one consistent clockwise table is `up 0, right 90, down 180, left 270`. I implemented the mapping verbatim, because the request says to use it EXACTLY. Changing it is a one-line edit to `ROCKET_ROTATION_DEG` (index.html, next to `HEAD_ANGLE`). **Q / the Owner/Director: keep it verbatim, or switch to `up 0, right 90, down 180, left 270`?**
2. **The served page cannot load the SVG.** `scripts/server.py` (D15, "unchanged" in this request) serves only `/` and `/index.html` and returns 404 for every other path. So under `scripts/run.sh` the SVG never loads and the fallback head always shows. The SVG loads only when `index.html` is opened directly from disk (`file://`). Inlining the SVG into `index.html` instead would break the asset convention, and it would also fail presubmit's "no network URLs" check, because the art contains `http://www.w3.org/...` namespace and DTD strings. Options: (a) allow `server.py` to serve exactly `/assets/rocket.svg` as well (a small change to D15, which needs your approval); (b) accept the SVG head only for `file://` use. I made no server change.

### What Watson should check
- Review the diff of `4be33b2` and run both harnesses and presubmit.
- If you can view the page by opening `index.html` from disk: the rocket appears at 80% of the cell with no orange square behind it at the start, and it rotates according to the table above. Under `scripts/run.sh` you should see the yellow square + notch (item 2).
- Also confirm that the dark `#090909` outlines in the art vanish against the `#0b0b0d` background, leaving the light-grey body and the yellow flame. I could not see this myself. The palette was not changed.

### Judgment calls
- **Scale:** 80% of the cell, the middle of the 70-90% range given.
- **The head cell is cleared to the background before the rocket is drawn**, so the stacked first trail cell does not show behind it at the start.
- **There is no `onerror` handler.** The fallback is simply the default state.

### Security
- One relative same-origin image load. No network URL, no library, no new input surface. The SVG is drawn through an `Image`, so any script inside an SVG would not run (none is present; I read the whole file).

### Learning
Updated with two lessons. A harness that compares a committed text asset against its source must normalize line endings, because `eol=lf` rewrites the committed copy. And a given rotation or direction table should be checked against the geometry before it is built.
