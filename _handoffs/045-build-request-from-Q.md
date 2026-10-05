# 045 — Build Request: Checkpoint 3 (Section 3, items 3.2 + 3.8 + 3.11)

**Status:** APPROVED build request. One commit.
**Built by:** Codie. **Verified by:** Watson.
**Scope decided by the Owner/Director — no re-investigation needed.** CP1 (level-up ready beat, 3.1) and CP2 (rocket-SVG head + rotation, 3.3; fixed in 041) are built and verified (decision 043). CP3 is next. It covers three things:
- **3.2 Brighter grid / cell outlines** (brief item 3.2)
- **3.8 Start-title legibility** (brief item 3.8)
- **3.11 Board centered and fully visible at every level** (NEW, decided by the Owner/Director; added to the brief as item 3.11, handoff 000).

The new 3.11 item is the Owner's decision; implement the approach below verbatim.

## Current code (for reference — change what follows)

- `index.html`: `const CELL = 120;` (fixed cell size).
- `resizeBoard()` (line ~203): `canvas.width = state.cols * CELL; canvas.height = state.rows * CELL;` — the **canvas resizes to the board**, so at 12×12 it becomes 1440×1440 and overflows the viewport. It is called from `newGame()` and `advanceLevel()`.
- Board is drawn from **(0,0), top-left anchored**, no centering offset (`drawGrid`, `fillCell`, `drawRocketHead`, `drawFallbackHead`, `draw` all use `col * CELL` / `row * CELL`).
- `COLORS.grid = "rgba(208, 208, 208, 0.08)"` — too dim for the start screen.
- Start overlay: `.overlay-title` "ROCKETFREIGHT" (28px), centered; it overlaps the fixed training box (col 2, row 1 — middle of the right column) on the 3×3 start screen.
- Boxes/trail insets are absolute pixels: box `inset 30`, trail `inset 6`; rocket `ROCKET_SCALE = 0.8 * CELL`.

## The three changes (exactly these, nothing else)

### 1. Fixed square canvas + cell size scales with board size (item 3.11)
- Add `const CANVAS_SIZE = 360;` (a fixed square; 360 keeps the 3×3 look identical — 360/3 = 120 = current CELL).
- **Stop resizing the canvas to the board.** The canvas must be a fixed square of CANVAS_SIZE at all times. Set it once (e.g. in `newGame` / at load) and never change it in `advanceLevel`. The whole grid must fit inside it and stay centered.
- Replace the fixed `CELL` with a **per-level cell size**: `cellSize = CANVAS_SIZE / state.cols` (boards are square, cols === rows, so one uniform value). Add a `cellSize()` helper and use it in every cell→pixel mapping (`drawGrid`, `fillCell`, `drawRocketHead`, `drawFallbackHead`, and `draw`'s `fillRect` background).
- Because `cellSize = CANVAS_SIZE / boardSize`, the board **exactly fills** the fixed square canvas and is therefore centered on the page (the existing flex layout centers `#stage` horizontally). No part of the grid is ever cropped, from 3×3 to 12×12.
- **Keep element sizing proportional to the cell:** derive insets and the rocket scale from cell size (not absolute pixels), so the box/trail/rocket shrink with the cell. An absolute `inset 30` must not vanish the box when a cell is 30px wide (12×12).
- Keep a 1px grid line width (visible at every cell size).

### 2. Brighter grid / cell outlines (item 3.2)
- Raise the grid line opacity so grid lines and cell outlines are **clearly legible at normal brightness** (e.g. raise the alpha from 0.08 to ~0.2). Draw the board's outer border clearly too, so every cell's outline reads.
- The brighter grid must be visible on the **start screen and ready-beat**, not only during play.
- **Do NOT change the background color** — it stays `#0b0b0d`.

### 3. Start-title legibility (item 3.8)
- Fix the start-screen layout so the title and its prompt line **do not overlap** the fixed training box, and **both are legible**.
- Change the **start-screen side only** — the training box must stay at col 2 / row 1 (fixed D5/D6 layout; the harness depends on it). E.g. move the title toward the top of the overlay and/or reduce its width/size so it clears the box. Keep the overlay `inset:0` over the canvas.

## Harness (Node, deterministic)
Add a CP3 test harness covering:
- Canvas is a **fixed square**: `width === height === CANVAS_SIZE`, and it does **not** change on `newGame()` or `advanceLevel()` — assert it stays 360×360 across levels 0..11.
- `cellSize(level) === CANVAS_SIZE / boardSizeForLevel(level)` for each level 0..11 (3→120, 4→90, 5→72, 6→60, 7→≈51.43, 8→45, 9→40, 10→36, 11→≈32.73, 12→30).
- The board **fills** the canvas: the last cell's edge reaches CANVAS_SIZE (i.e. `cols * cellSize ≈ CANVAS_SIZE`), proving the whole grid is visible and centered with no cropping.
- The grid stroke opacity is above a legibility threshold (alpha > 0.15), and the background is still `#0b0b0d`.
- (3.8) A deterministic check that the start-screen title and the fixed training box (cell col 2, row 1 → pixel x in [2*cellSize, 3*cellSize], y in [1*cellSize, 2*cellSize]) **do not overlap**. If the overlap is purely visual and not deterministically measurable in Node, document that explicitly and Watson verifies it live (deferred to the audit stage per decision 037).

## Build report
Write the report to `_handoffs/045-build-report-from-Codie.md`: the exact `CANVAS_SIZE` + cell-size change and every place `CELL` was replaced, the new grid color, the start-screen layout change, confirmation the canvas stays 360×360 across levels, the harness result (X/0), the commit hash, and `presubmit.sh` exit 0.

## Commit
Single commit (code: `index.html` + the new harness file) with a clear message (e.g. "CP3: fixed square canvas + scaled cells; brighter grid; start-title legibility"). Then commit the handoff records separately.

## Verification handoff
Send Watson a VERIFICATION REQUEST pointing to your report, then finish your turn.
