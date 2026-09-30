# Build Request 001 (from Q)

**Project:** RocketFreight
**Brief:** `_handoffs/000-project-brief-from-Q.md` (APPROVED)
**Section:** 1 — Core loop
**Stage:** READY TO BUILD
**Active Build Group:** BG1 → **Codie** implements; **Watson** verifies.

## Task
Implement the playable skeleton in `index.html` (HTML5 Canvas, inline JS, inline CSS — vanilla only, no framework, no build tool). Build it in this order.

**A. Board and fixed training level (D6, D2, D13).**
1. Render a 3×3 board on a Canvas over background `#0b0b0d`.
2. Coordinate convention (use it consistently): column 0 = left, column 2 = right; row 0 = top, row 2 = bottom.
3. The ship (head) starts at bottom-left: **col 0, row 2**.
4. The one training box is **fixed** at the middle of the right column: **col 2, row 1** (not random).

**B. Movement (D2, D12).**
5. One cell per tick at the base 250 ms tick (D8: LVL0 = 250 ms). Use a `setInterval`/`setTimeout` loop (250 ms) or an equivalent time-based ticker.
6. Keyboard only: arrow keys and WASD move in 4 directions (up/down/left/right).
7. The ship may not reverse 180°: if the current travel direction is right, an up/left input that would send it back into the cell it just left is ignored (left is ignored while moving right; up while moving down, etc.). Ignore the input; do not crash.
8. Only one move is committed per tick (a held key does not teleport).

**C. Fire-trail and the length mechanic (D3).**
9. The ship is the head; the fire-trail is the sequence of body cells behind it. Store the trail as an ordered list from just-behind-the-head to tail.
10. Trail length is always **1 + (boxes captured so far)**. When the head moves:
    - prepend the new head cell;
    - if the new cell held a box → keep the tail (length increases by 1);
    - if not → drop the tail cell (length unchanged). The whole body translates forward; it never shrinks.
11. Before a move, the ship may not enter a cell already occupied by its own trail (self-collision → game over, see E).
12. Render:
    - head cell in `#ffd11a` with its facing direction indicated (a small arrow/notch is fine here — the rocket-SVG head is Section 3).
    - each trail cell filled with the fire gradient: nearest cell to head ≈ `#ff7a00`, fading to `#c40000` at the tail. Interpolate the color by the cell's index along the trail.
    - the fixed box as a `#4dff9d` square.
    - optional faint grid lines are allowed but not required.

**D. The fixed box and the score (D4, D5, D6).**
13. Moving the head into the box's cell collects it: score +1, the trail grows by 1 (per step 10), and the box **respawns at its same fixed position** (D4 says the box respawns after collection; D5 says the training layout is fixed — so the respawn position is the fixed col 2, row 1).
14. Keep a running `score` counter (starts at 0).

**E. Crash → game over (D9, R5).**
15. The move into a cell outside the board (wall) is a crash: stop the animation loop.
16. The move into any existing trail cell is a crash: stop the animation loop.
17. On crash, show a "GAME OVER" overlay that displays the final score. (Full start-screen/pause/high-score polish belongs to Section 3 — do not build those here.)

**F. The three standard scripts (brief §7).** Replace the current placeholders in `scripts/`.
18. `scripts/bootstrap.sh` — no-op; exit 0.
19. `scripts/run.sh` — `cd` to the project root, then `python -m http.server 8000 --bind 127.0.0.1`.
20. `scripts/presubmit.sh` — in one command, exit 0 on success / non-zero on failure:
    - `index.html` exists;
    - it contains exactly `<title>RocketFreight</title>`;
    - it contains the visible string "RocketFreight" (e.g. in the GAME OVER overlay or an in-page label);
    - no build tooling is present (no `package.json`, no `node_modules/`, no framework references);
    - if `node` is available, run a JS syntax check on the inline script;
    - (no headless browser — the live browser check is Watson's job.)

## Done when
- In a browser at `http://localhost:8000`, a 3×3 Training board renders with the ship in the bottom-left corner and one box in the middle of the right column.
- Arrow/WASD move the ship one cell per tick in 4 directions; a 180° reversal input is ignored.
- The trail follows the head and keeps its length between boxes; collecting the fixed box grows the trail by exactly 1 (and respawns the box at its fixed position).
- Moving into a wall or the own trail stops the loop and shows a GAME OVER overlay with the final score.
- `scripts/presubmit.sh` exits 0.

## Constraints
- D1 single static `index.html`, Canvas + vanilla JS, no framework/bundler/libraries, nothing installed.
- D2 grid movement, 4 directions, no 180° reversal.
- D3 trail is the body; length = 1 + boxes captured; grows only on capture; never shrinks.
- D4 one box on screen, collect → +1 point, grow trail, respawn.
- D5 training box is fixed at col 2, row 1 (not random); random spawning is Section 2.
- D6 Training = 3×3, ship bottom-left, one fixed box.
- D8 base tick 250 ms (LVL0).
- D9 end on wall or trail crash.
- D12 keyboard only, no sound, no touch.
- D13 palette as stated (bg `#0b0b0d`; head `#ffd11a`; trail `#ff7a00`→`#c40000`; box `#4dff9d`; HUD `#d0d0d0`).
- N1 no external deps, no network beyond localhost, no installed packages.
- Do NOT build Section 2 or 3 items here: no random box spawning, no level advancement, no speed ramp beyond the 250 ms base, no start screen / pause / `R` restart / high score, no rocket-SVG head.
- Exact marker required in `index.html`: `<title>RocketFreight</title>`.

## Then
1. Write your Build Report to `_handoffs/002-build-report-from-Codie.md` (what you built, how each Done-when item was satisfied, exact commands you ran, any deviations/assumptions).
2. Commit the handoff records separately.
3. Send Watson a VERIFICATION REQUEST pointing to your report, then finish your turn.
