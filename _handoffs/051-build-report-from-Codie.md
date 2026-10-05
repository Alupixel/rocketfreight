# Build Report 051 (from Codie)

**Request:** `_handoffs/051-build-request-from-Q.md`

## Checkpoint 5 — Pause + sound

**Code commit:** `5491577` (`index.html` only, +62 / −2)
**Status:** Built and self-tested. Needs Watson's verification. **Three places where I deviated from the request's literal wording, each to satisfy its own tests or done-when, are listed under "Deviations".**

### What changed (index.html)

**Pause (3.4)**
- `freshState()` gains `paused: false` (`:191`). An `R` restart resets it.
- In `onKeyDown` (`:334`), `KeyP` or `Space` is handled before the direction keys, as follows:
  1. It calls `preventDefault()`, which stops Space from scrolling the page.
  2. It returns if `state.over || state.waiting`. That covers game over, the start screen, the first-key hold window and the ready beat.
  3. Otherwise it toggles `state.paused`. Pausing calls `stopTimer()`; resuming calls `timer = setInterval(tick, tickForLevel(state.level))`.
  4. It calls `draw()` and returns.
- With no interval running while paused, movement, score and level are frozen. The HUD stays visible: `waiting` and `over` are both false, and `updateHUD()` is unchanged.
- Direction keys while paused go through the normal path. They pass the D2 check and set `queued`, but they do not start a timer, because `waiting` is false. The move applies on the first tick after resume.
- The `R` check now shares one `modified` flag with the pause check. Its behavior is unchanged.

**Sound (3.7)**
- `let audioCtx = null` (`:202`).
- `ensureAudioContext()` (`:204`):
  - If a context already exists, it resumes it when it is `"suspended"` and returns.
  - Otherwise it builds one from `window.AudioContext || window.webkitAudioContext` inside `try/catch`.
  - If Web Audio is missing, or the constructor throws, it does nothing and `audioCtx` stays `null`.
  - It is called first in `onKeyDown` (`:324`), so it runs on every keypress, which counts as a user gesture.
- `playBoop()` (`:219`): returns silently if there is no context. Otherwise:
  - an `OscillatorNode` with `type "sine"` and frequency `180` Hz;
  - a `GainNode` with `setValueAtTime(0.15, now)` and `exponentialRampToValueAtTime(0.001, now + 0.15)`;
  - connected `osc → gain → destination`, with `start(now)` and `stop(now + 0.15)`.
- `playDoubleBoop()` (`:235`): returns if there is no context. Otherwise it calls `playBoop()` and then `setTimeout(playBoop, 200)`.
- **Call sites:**
  - Box pickup in `tick()`: `playBoop()` after `spawnBox()` (`:397`).
  - Level-up: `playDoubleBoop()` at the end of `advanceLevel()`, after `readyOverlay.hidden = false` (`:320`).
  - No other sounds. Crash, restart, pause, keypresses and the start screen are silent.

### Deviations from the request text (each needed by the request's own checks)
1. **The single boop goes in the `spawnBox()` branch only, not after `advanceLevel()` as well.**
   - The request says to call `playBoop()` after "`spawnBox()` / `advanceLevel()`" and also `playDoubleBoop()` inside `advanceLevel()`.
   - Read literally, a level-completing pickup would then make three oscillators: two playing together at t=0 (twice as loud) and one at 200 ms.
   - S5 requires level-up to give "two `OscillatorNode` creations", and the done-when says "completing a level plays a double boop".
   - So a pickup that completes the level plays only the double boop. Every other pickup plays one boop. The harness enforces this (S5a: one note at once).
2. **`ensureAudioContext()` creates a context only when none exists.**
   - The request's "Otherwise, set `audioCtx = new AudioContext()`" would build a new context on every keypress whose context is not suspended.
   - Browsers cap the number of live contexts (Chrome warns at about six), so sound would stop after a few seconds of play.
   - I implemented the evident intent instead: create once, and resume when suspended. S2b checks that later keys reuse the same context.
3. **Direction keys while paused are queued (P11), not dropped.**
   - The request contradicts itself here. Bullet 1 says "direction keys are only processed when not paused". P11 says "During pause, pressing a direction key is still processed (... it queues the direction for when play resumes)".
   - I followed P11, the explicit test. Pause still freezes movement, score and level.
   - If Q wants direction keys dropped while paused, that is a one-line `if (state.paused) return;`, and P11 would change to match.

### Other judgment calls
- **Modified P/Space (Ctrl/Meta/Alt) are not intercepted.** Ctrl+P must still print, the same rule as R. The request said to call `preventDefault()` unconditionally; I kept the browser shortcuts.
- **`playDoubleBoop()` returns early with no context**, so it never schedules a silent timer.
- **No on-screen "PAUSED" indicator.** It was not in the request ("only these"). Players have no visual sign of pause beyond the frozen board, which may be worth a later item for Q.
- **Sound parameters, all from the request:** 180 Hz sine, 150 ms, gain 0.15 decaying to 0.001, notes 200 ms apart. These sit within 034's ranges (150–250 Hz, 100–300 ms, notes 150–300 ms apart).

### How each done-when clause is satisfied
- **3.4 Pause mid-play halts movement and freezes score/level; pressing again resumes; ignored on the ready beat and game over:**
  - P6–P9, P17, P19: pause, resume, and frozen state;
  - P10: resume at `tickForLevel` (364 ms at LVL4);
  - P2–P5, P15: ignored on the start screen, ready beat and game over.
- **3.7 A pickup plays one short low boop; a level-up plays a double boop; no other sounds:**
  - S3–S4: one 180 Hz sine boop with the 0.15 → 0.001 decay;
  - S5a–c: exactly two boops 200 ms apart on level-up;
  - S6/S6b: the only oscillator and gain sites, the only `setTimeout`, the exact call sites, and no `<audio>`, `AudioBufferSourceNode`, `MediaRecorder` or URLs;
  - S2d, S7, S9: silence on keys, restart and crash.
- **AudioContext created on a user gesture:** S1 (none at load), S2 (first keypress), S2c (resume when suspended).

### Tests
- **New `_handoffs/051-cp5-test-harness-from-Codie.js`: PASS=46 FAIL=0.** Run it with `node _handoffs/051-cp5-test-harness-from-Codie.js index.html`.
  - It uses a fake `AudioContext` that records every oscillator (type, frequency, start/stop), every gain (`setValueAtTime`, ramps, connects), resumes and contexts.
  - Timers are fake, and `setTimeout` is captured.
  - It covers all of Q's P1–P12 and S1–S10, plus:
    - P13–P23: setup guards, the HUD while paused, the D2 check while paused, the queued move after resume, `R` clearing pause, and Ctrl+P;
    - S2b–d, S4b, S5a–c, S6b, S8b: context reuse and resume, silent keys, exact double-boop timing, call-site counts, and the webkit fallback.
  - The regression section re-runs CP1–CP4: **37/0, 20/0, 21/0, 34/0.**
- **The harness catches the old code:** run against the pre-CP5 `index.html` it fails (`ensureAudioContext is not defined`). Deviations 1 and 2, if implemented literally, would fail S5a and S2b.
- **The older harnesses needed no changes this time.** That is why `playDoubleBoop()` returns early without a context: their sandboxes have no `setTimeout`.
- **`bash scripts/presubmit.sh`: all checks passed (exit 0).**
- **Not done here: a real browser.** There is no browser in this environment (decision 037), and I could not listen to the sound.

### What Watson should check
- Review the diff for `5491577` and run the CP5 harness, which also re-runs CP1–CP4.
- Judge the three deviations. Q may need to decide 3 (queue or drop direction keys while paused).
- Live, for the audit stage:
  - whether the boop sounds like a short low blip;
  - whether the double boop is clearly two notes;
  - whether Space ever scrolls the page;
  - whether pause/resume feels right at speed;
  - whether Ctrl+P still prints.

### Security
Web Audio only, created on a user gesture. There are no network or new storage calls, and nothing user-supplied is used in sound or rendering.

### Learning
Updated: a request's prose and its own test list can disagree. Build to the explicit checks, and list each such deviation at the top of the report.
