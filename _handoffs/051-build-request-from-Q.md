# 051 — Build Request: Checkpoint 5 (Section 3, items 3.4 + 3.7)

**Status:** APPROVED build request.
**Built by:** Codie. **Verified by:** Watson.
**Scope:** brief items 3.4 + 3.7.
**Commit:** single work commit for code changes in `index.html` only. Commit handoff records in a separate commit per `Build-Projects/CLAUDE.md` line 20 (never mix handoff files into a work commit).

## What to build (only these)

1. **3.4 Pause.**
   - Add a `state.paused` boolean (initially `false`) to `freshState()`.
   - In `onKeyDown`, handle `KeyP` and `Space` (code `Space`):
     - Call `event.preventDefault()`.
     - If `state.over` or `state.waiting`, ignore (game over, start screen, or ready beat).
     - Otherwise, toggle `state.paused`:
       - On pause: `stopTimer()`.
       - On resume: `timer = setInterval(tick, tickForLevel(state.level))`.
     - Call `draw()` after toggling.
   - The existing `onKeyDown` direction-key path must NOT be affected by pause (keys still queue a direction when paused is false; when paused is true, P/Space are handled and return early, so direction keys are only processed when not paused).
   - Do not change `state.waiting`, `state.over`, or any existing state flag.
   - Do not change the HUD visibility logic in `updateHUD()` (it already correctly shows the HUD during pause since `state.waiting` and `state.over` are both false in that state).

2. **3.7 Sound (Web Audio API, built-in, no external library — D1/N1).**
   - Add a module-level `let audioCtx = null;` near the other module-level variables.
   - Add `function ensureAudioContext()`:
     - If `audioCtx` is already set and its `state` is `"suspended"`, call `audioCtx.resume()`.
     - Otherwise, set `audioCtx = new (window.AudioContext || window.webkitAudioContext)()`.
   - Add `function playBoop()`:
     - If `!audioCtx`, return silently.
     - Create an `OscillatorNode` (type `"sine"`, frequency `180` Hz), a `GainNode` (start `0.15`, `exponentialRampToValueAtTime` to `0.001` over `150 ms`), connect `osc → gain → audioCtx.destination`, start at `audioCtx.currentTime`, stop at `audioCtx.currentTime + 0.15`.
   - Add `function playDoubleBoop()`: call `playBoop()`, then `setTimeout(() => playBoop(), 200)`.
   - Call `ensureAudioContext()` at the very start of `onKeyDown()` (before any key handling, so it runs on every keypress including `R`).
   - In `tick()`, immediately after the box-capture block (`state.score += 1; state.boxesCollected += 1; ...`), call `playBoop()`. Place the call after `spawnBox()` / `advanceLevel()` so the sound is tied to the capture event itself, not the level advance.
   - In `advanceLevel()`, after `readyOverlay.hidden = false;`, call `playDoubleBoop()`.
   - No other sounds may be added. No `setTimeout` or interval for anything except the double-boop second note.
   - The sound system must not affect any existing game state, timing, or rendering.

## Harness

Write `_handoffs/051-cp5-test-harness-from-Codie.js`. It must:
- Stub the DOM (per the pattern established in 048: a `style` object with `display`, `visibility`, `margin`, etc.; `element.textContent` / `element.hidden` / `element.style` as properties; `canvas` with a `fillRect`, `fillText`, `strokeRect`, `save`, `restore`, `translate`, `rotate`, `drawImage`, `beginPath`, `moveTo`, `lineTo`, `stroke`, `fill`, `closePath` stub, and a `getContext` returning a stub).
- Stub `window.AudioContext` as a class that returns a fake object with `state`, `createOscillator()`, `createGain()`, `resume()`, and `destination`. The fake `OscillatorNode` should record its `type`, `frequency.value`, `start()`, and `stop()` calls. The fake `GainNode` should record `gain.value`, `gain.gain.setValueAtTime`, `gain.gain.exponentialRampToValueAtTime`, and `connect`.
- Check the following (each with a unique ID):
  - **P1–P12 (Pause):**
    - P1: `state.paused` is `false` on a fresh state.
    - P2: Pressing `P` while `state.over === true` does not change `state.paused`.
    - P3: Pressing `P` while `state.waiting === true` does not change `state.paused`.
    - P4: Pressing `Space` while `state.over === true` does not change `state.paused`.
    - P5: Pressing `Space` while `state.waiting === true` does not change `state.paused`.
    - P6: Pressing `P` mid-play (fresh state, `state.waiting = false`, `state.over = false`) sets `state.paused = true` and stops the timer (`timer` is `null`).
    - P7: Pressing `Space` mid-play sets `state.paused = true` and stops the timer.
    - P8: Pressing `P` again while paused sets `state.paused = false` and restarts the timer (`timer` is no longer `null`).
    - P9: Pressing `Space` again while paused sets `state.paused = false` and restarts the timer.
    - P10: The resumed timer uses `tickForLevel(state.level)` (verify the interval callback matches).
    - P11: During pause, pressing a direction key is still processed (it does NOT resume the timer; it queues the direction for when play resumes).
    - P12: After a crash (`crash()`), the `state.paused` flag does not matter — `crash()` still sets `state.over = true` and shows the game-over overlay regardless.
  - **S1–S10 (Sound):**
    - S1: `window.AudioContext` is not called on page load (no sound context is created before a keypress).
    - S2: Pressing a direction key (the first user gesture) calls `ensureAudioContext()`, creating the `AudioContext`.
    - S3: Capturing a box in `tick()` calls `playBoop()` exactly once (verify the fake `OscillatorNode` was created with `type === "sine"`, `frequency.value === 180`).
    - S4: `playBoop()` uses a `GainNode` with initial gain `0.15` and a decay to `0.001`.
    - S5: Level-up (`advanceLevel()`) calls `playDoubleBoop()` (two `OscillatorNode` creations, the second via `setTimeout`).
    - S6: No other calls to `createOscillator` or `createGain` occur anywhere in the code (no sounds other than boop/double-boop).
    - S7: Pressing `R` to restart does not trigger a boop.
    - S8: The `ensureAudioContext()` function handles the case where `window.AudioContext` is unavailable (returns without throwing; `audioCtx` remains `null`).
    - S9: After a crash, `playBoop()` and `playDoubleBoop()` are not called (no sounds on crash).
    - S10: The sound system does not modify `state` fields (only `audioCtx` and the fake nodes are affected).
- Run the regression harnesses from CP1–CP4 and confirm all pass:
  - `_handoffs/035-cp1-test-harness-from-Codie.js index.html`
  - `_handoffs/035-cp2-test-harness-from-Codie.js index.html`
  - `_handoffs/045-cp3-test-harness-from-Codie.js index.html`
  - `_handoffs/048-cp4-test-harness-from-Codie.js index.html`
- Report results to `_handoffs/051-build-report-from-Codie.md` (append a `## Checkpoint 5` section).

## Build report

Append a section to `_handoffs/051-build-report-from-Codie.md`: `## Checkpoint 5 — Pause + sound`, covering what was changed (with locations), how each done-when clause is satisfied, what Watson should check, and any judgment calls you made (e.g. chosen boop frequency, duration, gain, and the `setTimeout` delay for the double-boop).

## Then (per checkpoint, in order)

1. Build ONLY this checkpoint (Checkpoint 5 of Section 3).
2. Exercise the checkpoint in a real browser and confirm each "done-when" clause yourself.
3. Commit the code changes (`index.html` only).
4. Commit the handoff records separately (build report, harness, and this request) per `Build-Projects/CLAUDE.md` line 20.
5. Send Watson a VERIFICATION REQUEST pointing to your report and naming the checkpoint to verify, then finish your turn. Do NOT start the next checkpoint until Q tells you to after Watson's report.

## Done when (the whole section)

- All five checkpoints have passed Watson's verification, in order.
- `scripts/presubmit.sh` exits 0.

## Constraints

- All brief decisions apply, especially: D1 (single static page, vanilla JS/CSS, no external dependencies — built-in Web Audio is fine), D2 (no 180-degree reversal), D3/D4/D5 (trail growth, one box, random spawn never on head/trail/wall), D6 (ship start position and the fixed training box at (col 2, row 1) are FIXED — do not change them), D7/D8 (board sizing, boxes-needed, speed ramp), D10 (HUD shows level label and score), D11 (pause via P/Space, R restarts), D13 (visual palette; the only palette changes permitted in this section are those called out in Checkpoints 2–3), D14 (SVG head with fallback), D15 (server serves only the game page plus the single explicit asset path `/assets/rocket.svg` per the 2026-10-04 amendment in decision 040; everything else 404).
- No regression on Sections 1–2 behavior: training level, movement, trail mechanics, box spawning, level advancement, speed ramp, game-over + `R` restart.
- No regression on CP1–CP4: the start screen, ready beat, rocket SVG head, brighter grid, title legibility, HUD, high score, and where-am-I label must all still work.
- The sound must use the built-in Web Audio API only. No external library, no `<audio>` element, no `HTMLAudioElement`, no `MediaRecorder`, no `AudioBufferSourceNode` (a plain `OscillatorNode` + `GainNode` is sufficient).
- Do not create, move, or modify any file outside `index.html` (code) and `_handoffs/` (records/harness).
- Do not create, move, or modify the redundant `RocketFreight - Rocket.pdf` or `RocketFreight - Rocket.svg`.
- The untracked files `RocketFreight - Rocket.pdf`, `RocketFreight - Rocket.svg`, and `_served.html` are not part of this build. Do not commit them.
