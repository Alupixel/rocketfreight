# Build Report 045 (from Codie) — Checkpoint 3: fixed canvas + scaled cells (3.11), brighter grid (3.2), start title (3.8)

**Request:** `_handoffs/045-build-request-from-Q.md`
**Code commit:** `b50da3b` (`index.html` only, +52 / −23)
**Status:** Built and self-tested. Needs Watson's verification.

## 1. Fixed square canvas and scaled cells (3.11)
- `const CELL = 120` was replaced by `const CANVAS_SIZE = 360`. The canvas is set once, right after it is looked up (`canvas.width = canvas.height = CANVAS_SIZE`, on two lines), and is never changed again. The HTML attributes were already `360`.
- `resizeBoard()` was deleted, along with both of its calls: one in `advanceLevel()` and one in `newGame()`.
- A new `cellSize()` returns `CANVAS_SIZE / state.cols`. Boards are always square, so `cols === rows`.
- Every place `CELL` was used now goes through `cellSize()`:
  - `fillCell()`: the cell position and size.
  - `drawGrid()`: line positions; line ends are now `CANVAS_SIZE`.
  - `drawRocketHead()`: `size = cellSize() * ROCKET_SCALE`, and the head-centre translate.
  - `drawFallbackHead()`: the notch size `cellSize() * 0.22`, and the head-centre translate.
  - `draw()`: the background is filled with `fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)`.
- A new `translateToHead()` holds the head-centre translate that was duplicated in the two head functions.
- **Insets are now proportional.** `fillCell(cell, color, inset)` takes a fraction of the cell:
  - `BODY_INSET = 0.05` for the trail and the fallback head (6 px on a 120 px cell, as before);
  - `BOX_INSET = 0.25` for the box (30 px on a 120 px cell, as before);
  - the rocket's cell clear stays at 0.
  - At 12×12 (30 px cells) the box is 15 px and the trail 27 px. With the old absolute 30 px inset the box would have had zero size.
- LVL0 (3×3) renders exactly as before at 120 px cells, apart from the CP3 changes below.
- The board always fills the 360 px canvas. The `#stage` flex layout centers that canvas horizontally, so the whole board stays centered and fully visible from 3×3 to 12×12.

## 2. Brighter grid (3.2)
- `COLORS.grid` changed from `rgba(208, 208, 208, 0.08)` to **`rgba(208, 208, 208, 0.35)`**. The line width is still 1 px.
- **Outer border added.** `drawGrid()` now draws lines `0..cols` (it used to draw `1..cols-1`), so every cell has a full outline, including the board edge.
  - Line positions are rounded to whole pixels, plus 0.5, so they stay crisp at fractional cell sizes such as 51.43 or 32.73 px.
  - The last line is placed at `CANVAS_SIZE - 1 + 0.5 = 359.5` so it stays on the canvas.
- **The start and ready overlays now use a lighter tint, `rgba(11, 11, 13, 0.4)`.** Before, they used the shared `.overlay` 0.8. The game-over overlay keeps 0.8.
  - Both lighter overlays get `text-shadow: 0 0 4px #0b0b0d`, so the prompt stays legible when it sits over trail cells.
  - Why: the request requires the grid to be visible on the start screen and the ready beat. Under the 0.8 tint even a brighter grid would barely show. On a 0–255 scale against the background's 11, the grid behind the tint goes from about 14 to about 52.
  - The original 034 CP3 brief allows reducing the overlay alpha. I still list it here as a judgment call, because 045 says "exactly these".
- The background is unchanged: `#0b0b0d` for both the canvas and the page.

## 3. Start-title legibility (3.8)
- Changed in the `#start-screen` rule only: `justify-content: flex-start; padding-top: 16px; line-height: 1.25`.
- The title and prompt now stack from the top, inside row 0 of the 3×3 board.
- The training box stays at (2,1). Its cell starts at y=120 and the drawn box at y=150.
- The overlay keeps `inset: 0` over the canvas. The ready and game-over overlays keep their centered layout.

## Harness and tests
- **New `_handoffs/045-cp3-test-harness-from-Codie.js`: PASS=21 FAIL=0.** Run it with `node _handoffs/045-cp3-test-harness-from-Codie.js index.html`.
  - **Canvas:** 360×360 at load (the stub starts at the browser default 300×150), after a real training→LVL1 level-up, after `advanceLevel()` for every level 0..11, and after `newGame()` (C1–C6).
  - **Cell size:** `cellSize()` equals `360 / boardSizeForLevel(level)` and the expected list (120, 90, 72, 60, 51.43, 45, 40, 36, 32.73, 30) at every level, and `cols * cellSize === 360` (K1, F1).
  - **Grid at every level:** `board+1` vertical and `board+1` horizontal lines from 0.5 to 359.5, each within 0.5 px of `i * cellSize`, all stroked with `COLORS.grid` (G1).
  - **Fit and proportions:** every filled rectangle lies inside the canvas (F2). The box is 50% of the cell and at least 15 px; the trail is 90% (E1). At 12×12 the rocket is 24 px and centred on its cell (E2).
  - **Brightness:** grid alpha 0.35 > 0.15 (B1). The background is unchanged (B2). The start and ready tint is lighter than the game-over tint (B3). The grid behind that tint is at least 3× its old brightness (B4).
  - **3.8 (T1–T5):** fonts cannot be measured in Node, so the check bounds the title stack from the CSS values instead:
    - each line is counted as `font-size × line-height`;
    - typical case, one line each: **87 px**, which is < 120 (the box's cell);
    - worst case, title and prompt each wrapped to two lines: **142 px**, which is < 150 (the drawn box).
    - The checks also confirm that the box is still fixed at (2,1) and that the overlay keeps `inset: 0`.
    - **This depends on the font rendering within its line box. The real visual check is live, and per 037 it is deferred to the audit stage.**
- **The harness catches the old code:** run against the pre-CP3 `index.html` it fails, with `ReferenceError: cellSize is not defined`.
- **CP1 harness: 37/0.** I updated one assertion: R1 used to expect a 480×480 canvas at LVL1 and now expects 360×360 with `cols === 4`. That is the intended 3.11 change.
- **CP2 harness: 20/0, unchanged.** At 3×3 the cell is still 120 px, so its pixel assertions still hold.
- **`bash scripts/presubmit.sh`: all checks passed (exit 0).**

## Deviation from the request: commit split
045 asks for one commit containing `index.html` plus the new harness. The harness lives in `_handoffs/`, like the earlier harnesses, and the project's `CLAUDE.md` says: "Never mix handoff files into a work commit." I followed `CLAUDE.md`:
- the code commit `b50da3b` contains `index.html` only;
- the harness, the R1 update to the CP1 harness, and this report are in the records commit.

If Q wants harnesses committed with the code in future, they would need a home outside `_handoffs/`. That is Q's call.

## Judgment calls
- Grid alpha 0.35, and start/ready tint 0.4. The request's example was "~0.2". I went higher because the grid must still read through the start and ready tint.
- Text halo on the start and ready overlays.
- The start title stack uses `padding-top: 16px` and `line-height: 1.25`. The title keeps 28 px.
- Rounding to whole pixels gives a 1 px variation in cell outlines at fractional sizes. Filled cells use the exact fractional size.
- At 12×12 the cells are 30 px, so the rocket is 24 px. That follows directly from the Owner/Director's fixed-360 decision. Watson and the audit stage may want to judge whether this is readable.

## Security
No change to input, network, or storage. The canvas is a fixed size and no external resources were added.

## Learning
Updated: `TaskStop` on a backgrounded `scripts/run.sh` may leave the Python server running on Windows. This is the likely source of the stale port-8000 process that Watson found in 042, so I won't start long-running servers without saying so.
