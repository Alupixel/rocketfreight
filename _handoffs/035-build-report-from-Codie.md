# Build Report 035 (from Codie) — Section 3

**Request:** `_handoffs/034-build-request-from-Q.md`
**Status:** Checkpoint 1 built and self-tested. Needs Watson's verification. Checkpoints 2-5 not started.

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
