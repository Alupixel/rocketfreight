# Build Report 002 (from Codie)

**Project:** RocketFreight
**Request:** Build Request 001, Section 1 (Core loop)
**Work commit:** `72b678c` "Section 1 core loop: playable 3x3 training board and standard scripts"
**Status:** Implemented and self-tested. **Not verified:** my own tests passing does not make the work verified. The live browser check is Watson's job.

## What was implemented
- `index.html`: one static page with an HTML5 Canvas (360×360, 3×3 cells of 120 px), inline CSS, and inline vanilla JS. It has no dependencies and no network URLs.
- `scripts/bootstrap.sh`, `scripts/run.sh`, `scripts/presubmit.sh`: these replace the placeholders, per section F.

## Done-when items

| Done-when | How it is satisfied |
|---|---|
| 3×3 Training board, ship bottom-left, box in the middle of the right column | `START = {col 0, row 2}`, `BOX = {col 2, row 1}` (fixed). Background `#0b0b0d`, faint grid lines. Coordinate convention is stated in a code comment (col 0 = left, row 0 = top). |
| Arrow/WASD move one cell per tick in 4 directions; 180° reversal ignored | `setInterval(tick, 250)`. The keys map through `event.code` (`Arrow*`, `KeyW/A/S/D`). The keydown handler only *queues* a direction, and `tick()` commits at most one move, so a held key cannot teleport the ship. A reversal is checked against the **last committed** direction, so two quick presses inside one tick cannot sneak a reversal through. Reversal input is silently ignored. |
| Trail follows the head and keeps its length between boxes; the box grows it by exactly 1 and respawns at its fixed cell | The trail is an ordered array from just-behind-the-head to the tail. On each move the old head is prepended; the tail is popped unless the new cell is the box. Length = 1 + score at all times. The box never moves, so "respawn at the same fixed position" means it is simply still there after capture. Head `#ffd11a` with a notch showing its facing direction; trail gradient interpolated per index from `#ff7a00` (index 0) to `#c40000` (tail); box `#4dff9d`. |
| Wall or own trail stops the loop and shows GAME OVER with the final score | `tick()` checks the next cell for off-board or trail occupancy before moving. `crash()` sets `over`, calls `clearInterval`, redraws, and shows the `#game-over` overlay ("GAME OVER" / "Score: N"). Input is ignored after game over. |
| `scripts/presubmit.sh` exits 0 | Yes, see Tests. |

## Scripts (section F)
- **bootstrap.sh**: no-op, `exit 0`.
- **run.sh**: `cd` to the project root (resolved from the script's own location), then `exec python -m http.server 8000 --bind 127.0.0.1`.
- **presubmit.sh**: reports every check as PASS/FAIL, exits 1 if any fail, otherwise exits 0. Checks:
  1. `index.html` exists.
  2. Contains exactly `<title>RocketFreight</title>` (fixed-string grep).
  3. "RocketFreight" appears in the visible `<body>` with inline `<script>` blocks removed. Currently satisfied by `<h1 id="game-title">RocketFreight</h1>`.
  4. No build tooling: none of `package.json`, `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `node_modules`.
  5. No `<script src=`, `<link href=`, `import`, or framework names (react, vue, angular, jquery, svelte, preact) in `index.html`.
  6. No `http://` or `https://` URLs in `index.html` (N1).
  7. If `node` is on PATH, the inline script is parsed (not executed) with `vm.Script` from stdin. Otherwise it prints SKIP.

## Tests performed (exact commands, from the project root)
1. `node --version`: `v22.23.2`.
2. Headless logic test (scratchpad, not committed): `node <scratchpad>/logic-test.js index.html`. It runs the inline script against a stubbed DOM/canvas and drives ticks manually. **28/28 PASS**, covering:
   - 250 ms tick; start position; score 0; trail length 1; box color and position.
   - No move before the first key; one cell per tick; a held key does not skip cells.
   - Trail follows the head and keeps its length between boxes.
   - Reversal ignored for up/down and left/right, including a quick perpendicular-then-reverse press inside one tick.
   - Box capture: score +1, trail +1; the box is captured again at the same fixed cell (score 2, trail 3).
   - Trail crash and wall crash (left on the first move, and the right edge): loop stopped, overlay shown with the correct score, no movement after game over.
   - Arrow keys call `preventDefault` (no page scroll); unrelated keys do not.
3. `bash scripts/presubmit.sh`: all 7 checks PASS, exit 0.
4. Negative presubmit test: a copy of `presubmit.sh` in scratchpad, with a broken `index.html` (wrong title, "RocketFreight" only inside a script, external CDN `<script src>`, syntax error) and a `package.json`. Result: 6 FAIL + exit 1. Every intended check tripped; "index.html exists" correctly passed.
5. `bash scripts/run.sh` (as a background task): the process started and stayed running until I stopped it. **I could not confirm it serves the page:** my `curl http://127.0.0.1:8000/index.html` probe was denied by the permission system, and the server printed no output before it was stopped.
6. `bash scripts/bootstrap.sh`: **not run.** The command was denied by the permission system. The script is a two-line `exit 0`.

## Security considerations
- No external resources, no network URLs, no dependencies. The server binds to 127.0.0.1 only.
- No storage, no user data, no secrets. Keyboard input is mapped only through a fixed lookup table.

## Assumptions and interpretations (please confirm)
1. **Initial trail cell stacked under the head.** Length must be 1 + 0 = 1 at the start. The bottom-left corner has no "behind" cell that would leave all directions open, so the single trail cell starts on the ship's own cell (hidden under the head). It moves off correctly on the first step. The alternative (placing it at col 1 or row 1) would block one of the two legal first moves.
2. **The ship waits for the first key.** The loop runs, but the ship does not move until a direction is pressed. The brief does not set an initial direction. The start screen is Section 3.
3. **Moving into the current tail cell is a crash.** BR001 steps 11 and 16 say any existing trail cell is a crash, checked before the move. Classic Snake often allows chasing the tail because the tail vacates on the same tick. I followed the literal request.
4. **Box respawn** at the fixed cell is shown by the box staying drawn at col 2, row 1. While the head sits on it, the head covers it.

## Known limitations / out of scope (deliberately not built)
No random spawning, levels, speed ramp, start screen, pause, `R` restart, HUD, high score, or rocket-SVG head (Sections 2 and 3). After GAME OVER, reload the page to play again.

## Items for Watson to verify
- The live browser check at `http://localhost:8000` via `scripts/run.sh`, including actual serving, which I could not confirm.
- `scripts/bootstrap.sh` exit 0 (I could not run it).
- Rendering: head notch direction, trail gradient, box color, overlay legibility.

## Items for Q
- Confirm assumptions 1–3 above.
- **Untracked assets:** per Decision 003, `RocketFreight - Rocket.svg` and `RocketFreight - Rocket.pdf` were left out of the work commit and remain untracked.
- **Handoff commit contents:** the handoff commit (`git add _handoffs`) also includes the previously untracked `000-project-brief-from-Q.md` and `003-decision-on-untracked-assets-from-Q.md`.
- **Process conflict:** BR001 "Then" step 3 says Codie sends Watson the verification request, but Q's resume message says Q will send it. I followed Q's message and did not send one. My operating rules say I do not message Q directly, so I am reporting completion through this report and my reply rather than a Herdr message to Q.
- **Folder correction:** Q's correction message said I was in the wrong folder. My working directory was already `.../Build-Projects/RocketFreight`, so no `cd` was needed. All work is in that folder.
