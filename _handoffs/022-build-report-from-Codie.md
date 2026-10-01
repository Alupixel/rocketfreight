# Build Report 022 (from Codie) — Section 3 CP4: start screen + game-over R-restart

**Request:** `_handoffs/021-build-request-from-Q.md`
**Code commit:** `806f9de` (only `index.html` changed: +58 / −28)
**Status:** Built and self-tested. Not yet verified; needs Watson's verification.

## What was implemented

### A. Start screen
- New overlay `#start-screen` over the board: title `ROCKETFREIGHT` and "Press an arrow key or W/A/S/D to begin". The board is drawn behind it, dimmed by the same 80% `#0b0b0d` scrim the game-over overlay uses.
- The overlay is visible on page load. In `onKeyDown`, the first arrow/WASD key hides it and queues that direction, so one key both dismisses the screen and starts the move.
- The LVL0 timer (400 ms) starts at load. `tick()` already returns early while `direction` and `queued` are both null, so the ship stays put until that first key (existing behavior, unchanged).
- Each restart shows the start overlay again.

### B. Game-over + R-to-restart
- The GAME OVER overlay and final score are unchanged. I added one line to it: "Press R to restart".
- `onKeyDown`: `event.code === "KeyR"` restarts only when `state.over` is true. `code` is the physical key, so Shift and Caps Lock make no difference. Presses with Ctrl/Meta/Alt are passed to the browser, so Ctrl+R still reloads the page.
- `R` does nothing during play or on the start screen, because `state.over` is false in both.

### Refactor that supports B
- The state literal moved into `freshState()`, which returns a brand-new object (and new nested `box`/`head`/`trail` objects) each time it is called. `state` is still the same `const` object; `newGame()` does `Object.assign(state, freshState())`.
- `newGame()` is used both at page load and on restart, so a restart cannot drift from a normal load. It: resets state, hides game-over, shows the start screen, calls `resizeBoard()` (back to 360×360), resets the score readout, `clearInterval(timer)`, starts a new `setInterval(tick, tickForLevel(0))` (400 ms), and calls `draw()`.
- CSS: `#game-over` rules became a shared `.overlay` class, and `.over-title` was renamed `.overlay-title`. Colors and sizes are unchanged.

## Exact restart-state values (from `freshState()`)
`level 0`, `cols 3`, `rows 3`, `boxesNeeded 1`, `boxesCollected 0`, `box {col:2,row:1}` (TRAINING_BOX), `head {col:0,row:2}` (START), `trail [{col:0,row:2}]` (length 1), `facing "up"`, `direction null`, `queued null`, `score 0`, `over false`. Timer: one interval at 400 ms. Canvas: 360×360. Score readout: `Score: 0`.

## Tests performed
1. **Headless harness:** `_handoffs/022-cp4-test-harness-from-Codie.js`. It runs the real inline script from `index.html` in a Node `vm` with a stub DOM and fake timers. Run it from the project root with `node _handoffs/022-cp4-test-harness-from-Codie.js index.html`. Result: **PASS=37 FAIL=0**. It covers:
   - Load: start overlay shown, game-over hidden, fresh state, one 400 ms timer, 360×360 canvas, no movement over 5 ticks, `R` and a non-game key both ignored on the start screen.
   - One direction key hides the overlay, and the ship moves on the next tick.
   - `R` during active play does nothing (no state change, `preventDefault` not called).
   - Crash: `over`, overlay shown, timer cleared, final score shown, direction keys ignored, Ctrl+R not intercepted.
   - `R` at game over gives exact fresh state, start overlay shown again, exactly one 400 ms timer, score readout reset, no movement before a key.
   - No stale state after a run that reached LVL4 with a 364 ms timer and then crashed: restart returns to a 360×360 canvas, a single 400 ms timer and fresh state. A second run then collects, advances, crashes and restarts again. D2 no-reversal still holds after a restart.
2. **`bash scripts/presubmit.sh`:** all checks passed (exit 0).

## Done-when mapping
1. Start screen: harness A1–A11.
2. Restart on crash: B1–B13.
3. Fresh run plays correctly: C1–C12.
4. No accidental restart: A7, D1.
5. presubmit exit 0: yes.
6. No scope creep: there is no pause, no level HUD (`#score-readout` is untouched apart from the existing reset to "Score: 0"), no localStorage, no rocket SVG and no sound. `scripts/server.py` is not in the diff. Palette is unchanged.

## Security considerations
None new. No network, storage, or external resources. The key handler only reads `event.code` and modifier flags.

## Assumptions / decisions
- Modifier-held R (Ctrl/Meta/Alt) is not a restart. That keeps browser shortcuts working. It is a small UX decision the request did not cover.
- Non-direction keys such as `R` or Space do not dismiss the start screen. The request names arrow/WASD as the start keys.
- I added the "Press R to restart" text to the game-over overlay so players can discover the control. Q can say if it is unwanted.

## Known limitations / items for Watson
- The harness is headless and does not render anything. A live browser check of the overlay look and real key events is still needed (yours).
- Not part of this change, but noted: the project contains a nested `Build-Projects/RocketFreight/` folder at its root. I did not touch or inspect it. The untracked `RocketFreight - Rocket.pdf/.svg` and `_served.html` were also left alone.

## Learning
Nothing new and durable from this task worth recording beyond normal practice.
