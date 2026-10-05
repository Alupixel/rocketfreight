# Build Request 034 (from Q)

**Project:** RocketFreight
**Brief:** `_handoffs/000-project-brief-from-Q.md` (APPROVED; Section 3 APPROVED 2026-10-04 per amendment record 033)
**Section:** 3 — Game UX and polish
**Stage:** READY TO BUILD
**Build Group:** BG1 (Codie)
**Checkpoints:** 5 — build them in the numbered order, one at a time, never ahead of the previous checkpoint.

## Checkpoints

### Checkpoint 1 — Level-up ready beat + first-press safety (brief items 3.1 + 3.10)

- **Level-up ready beat (3.1).** When boxes collected reach the level total, load the new larger board and render it, but do NOT resume movement. Concretely: resize the canvas to the new board size, spawn the new random box (D5), stop the tick, and hold the rocket still with the prompt below shown in the existing start-screen overlay style. The prompt text is exactly:

```
Press an arrow key or W/A/S/D to continue
```

- On a direction keypress during the ready beat, movement resumes at the new level's tick speed (`tickForLevel(state.level)`), with the rocket facing the pressed direction.
- The rocket keeps its current position (the new board grows from the bottom-left anchor, so every previous cell is still on the new board).
- **First-press safety (3.10).** On the start screen and on a level-up ready beat, an initial keypress must never move the rocket in the same frame/tick and must never cause a game-over:
  - After the first keypress on start/ready, the rocket faces the pressed direction but holds still for the current level's tick time (`tickForLevel(state.level)`; 400 ms on LVL 0) before the first move is committed. During this window the second direction key may replace the intended first move (the 180-degree no-reversal rule is checked against the last committed direction, as today).
  - A first move that would take the head off the board or into the trail is not committed: the rocket keeps its facing and keeps waiting for a keypress that yields a valid first move.

*Done-when (brief, verbatim):* (3.1) After every level advance (including training→LVL1), the larger board is visible and the rocket does not move until the player presses a key, which then starts play at the new level's speed. (3.10) On the start screen and on a level-up ready-beat, an initial press does not instantly crash the ship; the ready beat (and input delay) gives a moment before movement, so a mistimed first press is not fatal.

### Checkpoint 2 — Rocket-SVG head (brief item 3.3)

- Copy the single source art `RocketFreight - Rocket.svg` from the project root to `assets/rocket.svg` (asset convention from decision 003). The redundant `RocketFreight - Rocket.pdf` is NOT part of this task.
- Load the SVG at runtime (no external library) and draw it as the ship head, centered in the head cell and scaled to fit the cell (choose a scale that keeps the rocket clearly visible, e.g. 70-90% of the cell on each axis). The SVG's native orientation points straight up; rotate the head to face the direction of travel with EXACTLY this mapping:

```
up = 0°,  right = 90°,  down = 180°,  left = 270°
```

- Keep the existing square + facing-notch fallback, used only when the SVG is absent or fails to load (D14).

*Done-when (brief, verbatim):* the ship head is the SVG rocket, rotated to face each travel direction per the 2026-10-04 corrected mapping (up/right/down/left = 0/90/180/270 degrees), with the arrow/square fallback retained only if the SVG is absent.

### Checkpoint 3 — Start-screen visual clarity (brief items 3.2 + 3.8)

- **Brighter grid / cell outlines (3.2).** Brighten the grid lines and cell outlines so the board reads clearly before play and is not too dim on the start screen. The current grid color `rgba(208, 208, 208, 0.08)` is too dim. The overlay's dark tint (rgba 11,11,13, 0.8) also hides the board: reduce the overlay alpha and/or brighten the grid so that the board (grid lines, cell boundaries, box) is clearly visible behind the start and ready-beat overlays. The background color `#0b0b0d` is UNCHANGED.
- **Start-title legibility (3.8).** On the start screen the title text and the box must not overlap and both must be fully legible. The overlay title is currently centered and overlaps the fixed training box at (col 2, row 1) of the 3×3 board. Reposition the overlay title/prompt to avoid the fixed training box (e.g. stack the text toward the top of the canvas).

*Done-when (brief, verbatim):* (3.2) On the start screen and on the ready-beat, grid lines and cell outlines are clearly visible at normal brightness (not the dim start-screen rendering); the background color is unchanged. (3.8) On the start screen, the title text and the box do not overlap; both are fully legible at their rendered positions.

### Checkpoint 4 — HUD, high score, and where-am-I label (brief items 3.5 + 3.6 + 3.9)

- **Level + score HUD (3.5).** A persistent HUD during active play showing the current level as `LVL n` and the running score as `Score: m`, updating in real time (every capture and every level advance). The required format is exactly "LVL" + space + number and "Score:" + number; the separator between the two parts is your choice. Example:

```
LVL 2 · Score: 7
```

- **`localStorage` high score (3.6).** Persist the high score in `localStorage` (choose the storage key, e.g. `rocketfreight-best`), display it on the start screen and/or the game-over screen (and/or the HUD), and update the stored value when it is beaten. The stored value must survive a page reload.
- **Level / where-am-I label (3.9).** A distinct "where-am-I" indicator (separate from the numeric LVL/score HUD above) showing the player's current level/context, rendered on the canvas inside the board area (e.g. a board corner or edge). Include the level in the label text (e.g. `LVL 2`; including the board size, e.g. `LVL 2 — 5×5`, is allowed). Use a visually distinct style (e.g. small, muted text). Labeling level 0 "Training" is allowed.

*Done-when (brief, verbatim):* (3.5) During active play, a persistent HUD shows the current level and the live score, updating in real time. (3.6) After a run, the high score survives a page reload; it is shown on the HUD and/or the start/game-over screen; beating it updates the stored value. (3.9) A distinct "where-am-I" indicator (separate from the numeric level+score HUD in 3.5) shows the player's current level/context on the board or screen.

### Checkpoint 5 — Pause + sound (brief items 3.4 + 3.7)

- **Pause (3.4).** `P` or Space toggles pause (D11). Mid-play, `P`/Space halts movement and freezes score/level; pressing again resumes. Pressing `P`/Space is ignored when the game is over, on a level-up ready-beat, or on the start screen. Resumption continues at the current level's tick speed.
- **Sound (3.7).** Use the browser Web Audio API (built-in; no external library — D1/N1):
  - Box pickup: one short low boop — sine wave, low pitch in the ~150-250 Hz range, 100-300 ms duration with a decaying amplitude; tune it to sound like a short low blip.
  - Level-up (the ready beat): a double boop — two of the same boops, ~150-300 ms apart.
  - No other sounds play.
  - Create/resume the AudioContext on a user gesture (e.g. the first keypress) so browsers do not block audio.

*Done-when (brief, verbatim):* (3.4) Pressing `P`/Space mid-play halts movement and freezes score/level; pressing again resumes play; pausing while on a ready-beat or game-over screen is ignored. (3.7) Picking up a box plays one short low boop; completing a level (ready-beat) plays a double boop; no other sounds play.

## Then (per checkpoint, in order)

1. Build ONLY the current checkpoint (start at Checkpoint 1; do not build ahead of it).
2. Exercise the checkpoint in a real browser and confirm each "done-when" clause yourself.
3. Commit the code changes.
4. Append a section to your build report, `_handoffs/035-build-report-from-Codie.md`: `## Checkpoint N — <name>`, covering what was changed (with locations), how each done-when clause is satisfied, what Watson should check, and any judgment calls you made (e.g. chosen brightness value, scale, timing).
5. Commit the handoff file separately.
6. Send Watson a VERIFICATION REQUEST pointing to your report and naming the checkpoint to verify, then finish your turn. Do NOT start the next checkpoint until Q tells you to after Watson's report.

## Done when (the whole section)

- All five checkpoints have passed Watson's verification, in order.
- `scripts/presubmit.sh` exits 0.

## Constraints

- All brief decisions apply, especially: D1 (single static page, vanilla JS/CSS, no external dependencies — built-in Web Audio is fine), D2 (no 180-degree reversal), D3/D4/D5 (trail growth, one box, random spawn never on head/trail/wall), D6 (ship start position and the fixed training box at (col 2, row 1) are FIXED — do not change them), D7/D8 (board sizing, boxes-needed, speed ramp), D10 (HUD shows level label and score), D11 (pause via P/Space, R restarts), D13 (visual palette; the only palette changes permitted in this section are those called out in Checkpoints 2-3), D14 (SVG head with fallback), D15 (server serves only the game page plus the single explicit asset path /assets/rocket.svg per the 2026-10-04 amendment in decision 040; everything else 404).
- No regression on Sections 1-2 behavior: training level, movement, trail mechanics, box spawning, level advancement, speed ramp, game-over + `R` restart.
- Exact text in the code blocks above must be used verbatim.
- Do not create, move, or modify the redundant PDF; the only asset file this build creates is `assets/rocket.svg`.
