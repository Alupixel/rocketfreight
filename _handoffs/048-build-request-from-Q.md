# 048 — Build Request: Checkpoint 4 (Section 3, items 3.5 + 3.6 + 3.9)

**Status:** APPROVED build request.
**Built by:** Codie. **Verified by:** Watson.
**Scope decided by the Owner/Director in the approved brief (items 3.5, 3.6, 3.9).** CP1 (level-up ready beat, 3.1), CP2 (rocket-SVG head + rotation, 3.3), and CP3 (start-screen visual clarity, 3.2 + 3.8 + 3.11) are built and verified (decision 047). CP4 is next.

## Current code (for reference — change what follows)

`index.html` (post-CP3, ~426 lines):

- `#game-title` (line 72): `<h1 id="game-title">RocketFreight</h1>`
- `#score-readout` (line 73): `<div id="score-readout">Score: 0</div>` — currently shows only score, no level.
- `#stage` (line 74): contains `<canvas id="board" width="360" height="360">` plus three overlays (`#start-screen`, `#ready-screen`, `#game-over`).
- `state.score` — starts at 0 in `newGame`, increments on box capture.
- `updateScoreReadout()` (line ~314) — sets `scoreReadout.textContent = \`Score: ${state.score}\``.
- `finalScoreText` (line 157) — set on game over to show final score in the game-over overlay.
- **No `localStorage` code exists anywhere in the file.**
- **No level display ("LVL n") exists anywhere** — not in the DOM, not on the canvas.
- Canvas is 360×360 fixed; `cellSize() = CANVAS_SIZE / state.cols` per level (CP3).
- `advanceLevel()` calls `updateScoreReadout()` (line ~417).
- Board drawn from (0,0), top-left; `drawGrid`, `fillCell`, `drawRocketHead` all use `cellSize()` for pixel mapping.
- Box/trail insets and rocket scale are proportional to the cell (CP3).

## The three changes (exactly these, nothing else)

### 1. Level + score HUD — persistent, in real time (item 3.5)

- Required format is exactly: `"LVL" + " " + number` and `"Score:" + number`, with any separator between the two parts. Example: `LVL 2 · Score: 7`.
- This HUD must be **persistent during active play** (visible only during play, not on start screen, ready-beat, or game-over). It shows the current level and live score, **updating in real time** on every box capture and every level advance.
- You may repurpose the existing `#score-readout` div or add a new element. During active play, the persistent element must show the combined `"LVL n · Score: m"` text and it must update.
- Update the `updateScoreReadout()` function (or create a new `updateHUD()`) to set the combined text. Ensure it is called:
  - On every box capture (alongside or replacing the current `updateScoreReadout()` call, line ~320).
  - On every level advance (`advanceLevel()`, which already calls `updateScoreReadout()` at line ~417 — make the HUD text correct there).
  - On start of play (`newGame()`).

### 2. localStorage high score (item 3.6)

- **Storage key:** choose one (e.g. `rocketfreight-best`). A single string key in `localStorage`.
- **Display:** show the high score in at least one of the start screen, the game-over screen, or the HUD. Recommended: the game-over screen (next to the final score) and/or the start screen.
- **Update:** when a run's final score exceeds the stored high score, update `localStorage`.
- **Persist:** the stored value must survive a page reload. On page load, read the stored value and display it.
- **Edge case:** if `localStorage` is unavailable (private browsing, etc.), do not crash — fall back to no high score display.

### 3. Where-am-I label on the canvas (item 3.9)

- A **distinct** "where-am-I" indicator, **separate from** the numeric LVL/score HUD in item 3.5. It must be rendered **on the canvas inside the board area** (e.g. a board corner or edge), in a visually distinct style (small, muted text).
- **Content:** show the current level in the label text. Example: `LVL 2` or `LVL 2 — 5×5` (including board size is allowed). Level 0 may be labeled `Training`.
- **Position:** fixed location relative to the board (e.g. bottom-right corner of the canvas, offset by a small inset from the edge). Must scale with cell size (proportional, not absolute pixels) so it remains legible from 3×3 to 12×12.
- **Style:** small font (proportional to `cellSize`, e.g. `Math.max(8, cellSize * 0.2)` px), muted color (dim grid color or semi-transparent white), so it does not dominate the board.
- Draw it in the `draw()` function, after the grid and box (on top). Use `ctx.font` and `ctx.fillText`.
- Must update whenever the level changes (draw it in `draw()` so it refreshes with every frame).

## Harness (Node, deterministic)

Add a CP4 test harness covering:

- **HUD format and live update:**
  - After a box pickup, the HUD text matches the regex `/^LVL \d+.*Score: \d+$/`.
  - After a level advance, the level number in the HUD matches the new level and the score matches the current score.
  - The HUD is visible (non-empty) during active play and not required on start/game-over.
- **localStorage high score:**
  - On a simulated run ending with score > 0, `localStorage.getItem(<key>)` returns a numeric string equal to the final score.
  - On a simulated reload (reset state, re-read), the stored value is read back and displayed.
  - Beating the stored value updates it; a lower score does not change the stored value.
  - If `localStorage` is `undefined` (simulated), the game does not crash and the HUD still works.
- **Where-am-I label:**
  - The canvas `draw()` produces a `fillText` call containing the current level (e.g. `LVL 3`, or `Training` for LVL 0).
  - The label is at a fixed canvas position (assert the `fillText` x/y parameters).
  - The label font size scales with `cellSize` (assert the `ctx.font` string contains a px value proportional to the current cell size, e.g. ≥ 8 px at 12×12).
- **Regression:** all CP3 items still pass — canvas fixed at 360×360 across levels 0..11, cell sizes correct, grid alpha > 0.15, title/box non-overlap.

## Build report

Write the report to `_handoffs/048-build-report-from-Codie.md`:
- The exact HUD element and update logic (where in the code, what it sets, when it is called).
- The `localStorage` key chosen, the read/write/display code locations, and the edge-case handling.
- The where-am-I label rendering (position, font size expression, color, and where in `draw()` it is drawn).
- The harness result (X/0), the commit hash, and `presubmit.sh` exit 0.

## Commit

Per `Build-Projects/CLAUDE.md` line 20: commit code changes (`index.html`) in a single work commit (e.g. "CP4: level+score HUD; localStorage high score; where-am-I label on canvas"). **After** writing the build report, commit all `_handoffs/` records (build report, harness) in a separate `git add _handoffs && git commit -m "Record handoffs for request 048"` commit. **Never mix handoff files into a work commit.**

## Verification handoff

Send Watson a VERIFICATION REQUEST pointing to your report, then finish your turn.
