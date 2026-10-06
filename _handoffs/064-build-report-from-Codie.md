# Build Report 064 — RocketFreight Section 4 (from Codie)

**Request:** `063-build-request-from-Q.md`
**Built so far:** CP1 only. Part A gate respected: CP2 not started.
**Work commit:** `b9c18c6` (`index.html` only, +44 / −3). Pre-build HEAD: `8d49e5a`.
**Harness:** `_handoffs/064-cp1-test-harness-from-Codie.js`. Run from the project root: `node _handoffs/064-cp1-test-harness-from-Codie.js index.html`. Result: **PASS=32 FAIL=0**.
**Presubmit:** `bash scripts/presubmit.sh` → all 7 PASS, exit 0.

## Items for Q's decision (top of report)

1. **The box vanishes as the rocket starts gliding into it.** The request specifies a lagging glide: logic moves at the tick, and the drawing interpolates *toward* the logical cell. That means capture, score, boop, box respawn and the level-up board resize all happen at the **start** of the glide into the box cell, up to one tick (400 ms at LVL0) before the rocket visually reaches the box. Logic is correct and unchanged; this is purely how it looks. A render-only fix is possible (keep drawing the captured box until the glide arrives), but it is outside CP1's literal scope, so I have not built it. Q: build it as part of CP1, defer it to CP3/CP4, or accept it as is?
2. **The request's line numbers are slightly off** (it says `tick` at 379 and `draw` at 459; at `8d49e5a` they were at 369 and 515). I went by the function names. No impact.

## CP1 — 60 fps requestAnimationFrame render loop + smooth glide

### What changed (`index.html`, line numbers at `b9c18c6`)

- **Glide state, render-only** (`index.html:456-476`): a module-level `glide = { from, progress, ms }` object, kept outside `state` so no game-logic code reads it. `startGlide(from, ms)` starts a glide. `headCell()` returns the head's drawn position in cell units: the interpolation `from + (head − from) · progress` mid-glide, and **`state.head` itself** once `progress >= 1`.
- **`translateToHead()`** (`index.html:478-483`) translates to `headCell()` instead of `state.head`. The SVG head (`drawRocketHead`) and the fallback notch both go through it.
- **`drawFallbackHead()`** (`index.html:524`) fills at `headCell()`, so the fallback head glides too.
- **`tick()`** (`index.html:390`): one added line, `startGlide(state.head, tickForLevel(state.level));`, just before the head moves. It only records where the head is leaving from and the current tick period. It reads state and writes only `glide`.
- **`newGame()`** (`index.html:571`): `glide.progress = 1`, so a restart never carries over a glide.
- **Render loop** (`index.html:575-591`): `renderFrame(now)` advances `glide.progress` by `elapsed / glide.ms` (clamped to 1, frozen while `state.paused`), calls the existing `draw()`, then requests the next frame. It starts once after `newGame()`. It never calls `tick()` and never touches timers or `state`.
- No other lines changed. The existing `draw()` calls on keys, ticks and overlays are kept, so the logic paths still redraw immediately at a tick, as before.

### How each done-when is met

| Done when | Evidence |
|---|---|
| Ship glides smoothly instead of jumping | G2: the tick's own redraw draws the head at the cell it left (no jump). G3: at progress 0.48 it is drawn at exactly `from + 0.48·cell`. G4: x is monotonic, at most 1/25 of a cell per 16 ms frame at 400 ms. G8/G9: fallback head glides too. |
| Tick rate, collision, scoring, level trigger, crash/restart, speed ramp byte-identical | **E1**: the pre-build script (`git show 8d49e5a:index.html`) and the new one run side by side with the same seeded `Math.random` and the same 80,000 random inputs (arrows/WASD, ticks, P/Space, R, and box-seeking moves) over 200 seeds. After every step the full `state` JSON, the live interval periods, the timer flag, all three overlays and the HUD text/visibility are identical. E2: coverage was 91 crashed runs and up to LVL2. **E3**: `tickForLevel`, `boardSizeForLevel`, `boxesNeededForLevel`, `isOnBoard`, `isTrailCell`, `spawnBox`, `advanceLevel`, `onKeyDown`, `crash`, `updateHUD` and `freshState` are textually identical to pre-build. **E4**: `tick()` differs only by the one `startGlide` line. L3/L4: thousands of frames change no state and start no timer. L5: still exactly two `setInterval(tick, tickForLevel(state.level))` sites. T5 plus the 051 harness P10: LVL4 runs at 364 ms. |
| Rendered head == `col*size+size/2, row*size+size/2` on a center | G1 (start screen), G5 (`===` on both axes at glide end), G6 (`headCell()` is `state.head` itself), G7 (rests exactly there until the next tick), T8 (after a restart), G9 (fallback head rect exact). Between centers the drawing is behind the logical cell and interpolating toward it, as specified. |
| No regressions D1–D15 / Section 3 | R: my Section 3 harnesses re-run unmodified against the new file: 035-cp1 37/37, 035-cp2 20/20, 045-cp3 21/21, 048-cp4 34/34, 051-cp5 46/46. |

### Technical decisions

- **One clock, the frame clock.** The glide advances by frame deltas, not by timestamps recorded in `tick()`. That needs no `performance.now()` in logic code, makes pause freeze the glide naturally, and lets a long hidden-tab gap simply clamp to the center (T6). Trade-off: the first frame after a tick counts time from the previous frame, so a glide can end up to one frame (~16 ms) before the next tick and rest on the center for that moment. It can never overshoot.
- **Pause:** the glide freezes mid-cell (T2). On resume it finishes the remaining distance at the normal speed and then rests on the center until the resumed interval's first tick, which, unchanged from before, comes a full tick period after resume (T3).
- **Level-up:** the capturing tick's glide uses that tick's period (T4). The board rescales at once, and the glide finishes in the new board's cell size during the ready beat.
- **Glide period = `tickForLevel(state.level)`**, the same value as the live interval (T1, T5).
- **`typeof requestAnimationFrame` guard:** every browser has rAF. The guard exists only so the Section 3 harnesses' sandboxes (which have no rAF) still load the script, which keeps them usable as the regression suite. The comment says so.
- **"60 fps":** rAF runs at the display's refresh rate: 60 fps on a 60 Hz screen, higher on faster screens. The glide is time-based, so its speed does not depend on the frame rate.
- `drawRocketHead()` still clears the **logical** head cell first (unchanged). Mid-glide that cell is always empty (a box there was just captured), so the clear is harmless.

### Tests performed

- `node _handoffs/064-cp1-test-harness-from-Codie.js index.html` → PASS=32 FAIL=0 (sections L loop, G glide, T timing, E equivalence, R regression).
- First run: 2 failures, both harness bugs and neither a product bug. G2 read a call log spanning two draws; E2's random player rarely levelled up, so I added box-seeking moves. Both fixed, then 32/32.
- `bash scripts/presubmit.sh` → exit 0.
- No server was run.

### Security

No new dependencies, network calls or files. No change to `scripts/server.py`. Render-only state is kept apart from game state.

### Known limitations

- Item 1 above: the box vanishes, and score, sound and level-up happen, at glide start.
- The trail is still drawn per tick (cell jumps; the tail cell disappears at the tick). The request leaves the trail to CP3.
- **No live browser check was done.** I have no browser tool in this session. Live steps for Watson: (1) open the game and press Right: the ship glides smoothly to the next cell instead of jumping; (2) watch at LVL0 and at a later level: the ship comes to rest centered in each cell, with no drift or overshoot; (3) press P mid-glide: the ship freezes mid-cell; press P again: it finishes the glide and carries on; (4) crash into a wall: the ship stops centered in the last cell, without poking into the wall; (5) press R: the ship is at bottom-left with no glide; (6) collect a box: note item 1.
- Watson's own 49-check harness from 062 is not in the repo, so I could not run it. The equivalence test E1 is my substitute for "the existing deterministic logic harness".

### Assumptions

- "Interpolating toward it" means the drawing trails the logical cell by up to one tick (logic first, drawing catches up). That is the only reading under which the drawn position equals the logical one at every center without predicting future moves.

### Needs Watson's verification

- The equivalence claim (E1–E4), and that the one added `tick()` line counts as not touching grid logic.
- The live steps above.

## Learning

Updated `Agents/Codie/Learning/Learning.md` and Knowledge (`Workflow/Headless-Browser-Game-Testing.md`) with the old-vs-new equivalence technique (`git show <pre-build>:index.html` plus a seeded random player).
