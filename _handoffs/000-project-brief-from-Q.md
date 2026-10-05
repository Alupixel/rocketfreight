# Project Brief 000 (from Q)

**Project:** RocketFreight
**Status:** APPROVED by the Owner/Director on 2026-09-30
<!-- When approved, Q changes this line to: APPROVED by the Owner/Director on <date> -->

**Section 3 scope status:** APPROVED by the Owner/Director on 2026-10-04 (scope amendment, handoff 033). All 10 Section 3 items are in scope; sound is now in scope (D12 "No sound" superseded, O3 approved). The 2026-10-01 deferral of the remaining Section 3 items is lifted. Section 3 is being built check-as-you-go. Full scope: Section 8, item 3; amendment record: handoff 033 (`033-section-3-scope-amendment-from-Q.md`).

## 1. Purpose
RocketFreight is a small browser-based game on the classic Snake/Worm template, played entirely on localhost in a browser. The player controls a rocket-ship head on a grid map; the growing fire-trail behind it is the body that lengthens as the player collects boxes (squares). Each box adds points and lengthens the trail. After enough boxes the player advances to a bigger level. The game ends when the ship crashes into its own trail or the wall.

## 2. Users
- **Owner/Director / player:** opens the page in a browser at http://localhost:8000 and plays. Keyboard (arrow keys or WASD). No accounts, credentials, or sessions.
- **Watson:** runs the project's scripts as the verification target and starts the server.
- **Builders (Codie / Webster):** build and deliver the deliverables listed below.

## 3. Scope
- **In scope:** one page (`index.html`, Canvas + inline JS/CSS) implementing the full game: grid movement, fire-trail growth, boxes and points, level progression, speed ramp, game-over and start screens, pause, HUD, and local high-score. Served locally.
- **Out of scope (for now):** any backend, database, or server-side logic; touch/mobile controls; multiple players; a win screen (the game is endless and ends only by crash); any framework or build tool; any other project. (Sound was removed from this list on 2026-10-04 — it is now in scope for Section 3, item 7.)

## 4. Decisions from the grilling session
One line per settled decision, with the reason. Nothing here may be an assumption.

| # | Decision | Reason |
|---|----------|--------|
| D1 | Product is a single static page (`index.html`) on a grid, rendered with HTML5 Canvas and vanilla JavaScript; no frameworks, no build tools, no external libraries. | Keeps the test small, fully self-contained and dependency-free, in the style of the ecosystem template. |
| D2 | Movement is grid-based, one cell per tick, in 4 directions (up/down/left/right); the ship may not reverse 180° into the cell it just left. | Mirrors classic Snake; makes wall and self-collision exact, deterministic checks. |
| D3 | The body is the fire-trail: the ship is the head; the trail is the sequence of trail cells behind it. Its length is always 1 + (boxes captured so far, cumulative, carried across levels). It grows by exactly one cell **only when a box is captured** — between boxes the body keeps a constant length as the whole body translates forward (the head gains the new cell; the cell the tail just occupied becomes free). The body **never shrinks**. | This is the confirmed mechanic (classic Snake/Worm): the fire-trail is the body and it lengthens only on box capture. |
| D4 | Boxes are squares, one on screen at a time; collecting a box (moving into its cell) adds 1 point and grows the trail; the box then respawns in a new random empty cell. | Matches the described core loop; keeps spawn logic simple. |
| D5 | Box spawns are always a random empty cell — never on the ship head, the trail, or the same cell twice; training level's box is a fixed layout. | Ensures a fair, always-solvable spawn; training level is a fixed tutorial position. |
| D6 | Level 0 ("Training") is a 3×3 board with 1 box (fixed, middle of the right column) and the ship starting on the bottom-left corner. | A deliberate learning loop: teach move, collect, and don't-into-trail in a few turns. |
| D7 | Real levels scale board and load: LVL1 is 4×4 needing 3 boxes; each level after that is +1 board size and +1 required box (LVL2 = 5×5/4, LVL3 = 6×6/5, etc.). Board caps at 12×12; beyond that the board stays 12×12 and only boxes needed and speed keep rising. | Gives a long, steadily harder ramp with a bounded board size; no win screen needed. |
| D8 | Speed ramps +10% every 4 levels, from a 400 ms base tick (retuned from 250 ms per the Owner/Director's Section 1 audit ruling, 2026-09-30): tick = round(400 / 1.10^floor(level/4)), e.g. LVL0-3 = 400 ms, LVL4-7 = 364 ms, LVL8-11 = 331 ms, LVL12+ = 301 ms … | A clean, predictable difficulty curve expressed as a formula the builder can implement exactly. |
| D9 | The game ends when the ship head moves into a wall (outside the board) or into any trail cell. There is no win screen. | Matches the described end condition; endless until crash. |
| D10 | HUD shows the level label (`LVL 0`, `LVL 1`, …) and the running score. | Gives the player state at a glance without extra screens. |
| D11 | Start screen (press a key to begin), game-over screen showing final score with `R` to restart, and pause via `P` or Space. High score is persisted per browser in `localStorage`. | Standard, low-scope game UX; restartable so the test can be exercised repeatedly. |
| D12 | Keyboard only (arrows or WASD). No touch controls. Sound: short low boop on box pickup and double boop on level-up (in Section 3 scope, item 7, per the 2026-10-04 approval of O3). | Keeps scope small for a localhost game. (The 2026-10-04 approval of O3 superseded the prior "No sound" clause.) |
| D13 | Visual palette: background `#0b0b0d`; ship head `#ffd11a` (with facing direction); fire trail gradient `#ff7a00` (near head) → `#c40000` (tail); boxes `#4dff9d`; HUD text `#d0d0d0`. | Consistent readable look; trail gradient gives the "fire" feel. |
| D14 | An optional rocket SVG asset (`assets/rocket.svg`) is used for the ship head (rotated to face its direction); if not present, a simple arrow/square is rendered. | The Owner/Director will supply the SVG; the game must work with or without it. |
| D15 | Served by a small standard-library-only server script (`scripts/server.py`, Python 3 `http.server`), bound to `127.0.0.1:8000`, serving ONLY the game page (`index.html`, i.e. GET `/` and `/index.html` return it) plus the single explicit asset path `/assets/rocket.svg` (GET returns the rocket SVG, needed for the item 3.3 rocket head), and 404 for every other path — no directory listing, no access to the project tree or `.git`; no external network access; nothing installed. (2026-10-04 amendment per CP2 decision 040: exactly one asset path is permitted; all decision-015 security properties preserved.) The server must be reachable only on 127.0.0.1 (never all interfaces) and must serve only the game page, not the project tree (Owner/Director Section 1 audit ruling, item 3; option (b), approved 2026-09-30). | Local-only, self-contained, consistent with the ecosystem template (explicit localhost-only bind plus single-page serving). |

## 5. Requirements
### Functional
- **R1.** A 3×3 Training level renders with the ship on the bottom-left corner and one box on the middle of the right column; moving the ship with the keyboard repositions the head and extends the trail.
- **R2.** The ship moves one cell per tick in 4 directions and cannot reverse 180°; the trail follows the head; the trail length equals the number of boxes collected this level (carrying over across levels), and the tail drops when no box is collected.
- **R3.** Moving into a box collects it: score +1, trail grows by 1, and a new box spawns in a random empty cell (not on the head, trail, or wall).
- **R4.** Reaching the level's box total advances to the next level with a bigger board (capped at 12×12), the same boxes-needed +1 rule, and the speed ramp; the trail and score carry over.
- **R5.** The game ends when the ship head moves into a wall or its own trail, showing a game-over screen with the final score and `R` to restart.
- **R6.** The HUD shows the level label and the current score; a start screen precedes play and `R` restarts from a crash.
- **R7.** Pause (`P` or Space) and resume; high score persists in `localStorage`.
- **R8.** The ship head renders with facing direction, using the rocket SVG if present and a fallback otherwise; the trail renders with the fire gradient; boxes render as green squares.
- **R9.** Presubmit checks (R1–R8 are the product's behavioral contract; the script checks below are the automated gate) — see section 7.

### Non-functional (security, privacy, performance, accessibility)
- **N1.** No external dependencies, no network access beyond localhost, no installed packages. The only runtime is the page and the Python standard-library static server.
- **N2.** Runs in a modern browser with no build step; loads and plays from a single served file.
- **N3.** The product is read-only local state (score, high score); no user data leaves the browser (localStorage only), no secrets, no credentials.

## 6. Technology
Single HTML file (`index.html`) using HTML5 Canvas, vanilla JavaScript, and inline CSS. A small standard-library-only Python 3 `http.server` script (`scripts/server.py`) for serving, bound to `127.0.0.1:8000`, serving only `index.html` (404 for all other paths). Optional asset `assets/rocket.svg` (if supplied). Nothing else is installed, configured, or built. No framework, no bundler, no linter.

## 7. Standard scripts
What each script must do for this project (Watson and the builders rely on these).
- `scripts/bootstrap.sh` — installs dependencies (run by Watson): none needed; the script is a no-op and exits 0.
- `scripts/run.sh` — starts the product locally: `cd`s to the project root and starts the small standard-library-only server (`scripts/server.py`) that serves only `index.html` on `127.0.0.1:8000`, returning 404 for every other path.
- `scripts/presubmit.sh` — every automated check in one command: confirm `index.html` exists and contains the required markers (`<title>RocketFreight</title>` and the visible string "RocketFreight"); confirm no build tooling is present (no `package.json`, no `node_modules/`, no framework references); if `node` is available, run a JS syntax check on the inline script; exit 0 on success, non-zero on failure. (No headless browser — the live browser check is Watson's job.)

## 8. Build plan
Ordered sections. Each becomes one build request, built by the active Build Group, verified by Watson.

**Owner/Director scope decision (2026-10-01, recorded by Q; lifted 2026-10-04):** Immediately after Section 2 checkpoints 1-3 (random box spawning, level progression, speed ramp) pass Watson's re-verification, the start screen and the game-over-with-R-restart (Section 3 items D11, R5, R6) are built first as the opening checkpoint of Section 3. **Lifted 2026-10-04 (handoff 033):** the deferral of the remaining Section 3 items (pause, level+score HUD, localStorage high score, rocket-SVG head) is lifted; those items plus the newly added Section 3 items (level-up ready beat, brighter grid, start-title legibility, level/where-am-I label, first-press safety, sound) are all in scope. Section 3 is now being built check-as-you-go (Checkpoints 1–5 in build request 034). The 2026-10-01 "opening items first" ordering is retained. This reorders only the Section 3 build; it does not change any D1-D15.

1. **Section 1 — Core loop:** the playable skeleton. A 3×3 Training level; keyboard movement (4 directions, no reversal); the head + fire-trail rendering and the trail-follows-head / length mechanics; wall and self-collision crash to game over; one fixed box that grows the trail on collection. *How we know it works:* the ship moves and the trail follows; collecting the box grows the trail; hitting a wall or the trail shows a game-over screen; `presubmit.sh` exits 0.

2. **Section 2 — Boxes, levels, and speed:** random box spawning (never on head/trail/wall); points and the level box-total rule (LVL0=1, LVL1=3, +1 per level); level advancement with bigger boards (capped 12×12, then boxes+speed rise); the 400 ms base-tick / +10%-every-4-levels speed ramp; score and level carry-over across levels. *How we know it works:* levels advance and boards grow on time; boxes respawn randomly and are never on the ship; speed increases on schedule; the score and trail carry over.

3. **Section 3 — Game UX and polish** *(APPROVED by the Owner/Director on 2026-10-04, amendment record 033)*: the Section 3 scope is the 10 items below, plus the already-approved opening items (start screen; game-over screen with final score and `R` restart, per the 2026-10-01 scope decision). Each item carries a "done-when" criterion. Section 3 is being built check-as-you-go (Checkpoints 1–5 in build request 034).

  - **3.1 Level-up ready beat.** On completing a level and loading the new larger board, render the new board but hold the rocket still and wait for a keypress before it begins moving — a "ready" beat in the same form as the start screen (board visible, ship not yet moving, "press a key to continue" prompt). *Done-when:* after every level advance (including training→LVL1), the larger board is visible and the rocket does not move until the player presses a key, which then starts play at the new level's speed.
  - **3.2 Brighter grid / cell outlines.** Brighten the grid lines and cell outlines so the board reads clearly before play and is not too dim on the start screen. *Done-when:* on the start screen and on the ready-beat, grid lines and cell outlines are clearly visible at normal brightness (not the dim start-screen rendering); the background color is unchanged.
  - **3.3 Rocket-SVG head.** Replace the placeholder head with the project's single rocket SVG (source art at project root, `RocketFreight - Rocket.svg`; placed at `assets/rocket.svg` per decision 003), which per the Owner/Director is oriented pointing straight up and centered on the cell, rendered as the ship head and rotated to face its direction of travel — **up/right/down/left = 0/90/180/270 degrees** (corrected 2026-10-04; the prior up/down/left/right ordering inverted down/left/right, so the rocket faced the wrong way for those three directions). *Done-when:* the ship head is the SVG rocket, correctly rotated to face each travel direction per the 2026-10-04 corrected mapping (up/right/down/left = 0/90/180/270 degrees), with the arrow/square fallback retained only if the SVG is absent.
  - **3.4 Pause.** Pause with `P` or Space; resume with `P` or Space (or a key). *Done-when:* pressing `P`/Space mid-play halts movement and freezes score/level; pressing again resumes play; pausing while on a ready-beat or game-over screen is ignored.
  - **3.5 Level + score HUD.** On-screen display of the level label (`LVL n`) and the running score. *Done-when:* during active play, a persistent HUD shows the current level and the live score, updating in real time.
  - **3.6 `localStorage` high score.** Persist the high score in `localStorage` and display it. *Done-when:* after a run, the high score survives a page reload; it is shown on the HUD and/or the start/game-over screen; beating it updates the stored value.
  - **3.7 Sound.** A short low "boop" on box pickup and a double "boop" on level-up. *Done-when:* picking up a box plays one short low boop; completing a level (ready-beat) plays a double boop; no other sounds play. (This is the Owner/Director approval of open question O3; see report — it supersedes the "no sound" rule D12 and moves sound into Section 3 scope.)
  - **3.8 Start-title legibility.** Fix the start-title overlapping the box. *Done-when:* on the start screen, the title text and the box do not overlap; both are fully legible at their rendered positions.
  - **3.9 Level / where-am-I label.** Add a level label / where-am-I indicator on the board. *Done-when:* a distinct "where-am-I" indicator (separate from the numeric level+score HUD in 3.5) shows the player's current level/context on the board or screen.
  - **3.10 First-press safety (relates to 3.1).** Soften the naive-first-press instant-crash so a player gets a moment before movement begins. *Done-when:* on the start screen and on a level-up ready-beat, an initial press does not instantly crash the ship; the ready beat (and input delay) gives a moment before movement, so a mistimed first press is not fatal.
  - **3.11 Board centered and fully visible at every level (NEW).** The board must be centered and entirely visible at every level size, from 3×3 up to the 12×12 cap. Use a fixed square canvas and scale the cell size down as the board grows so the whole grid always fits and stays centered: the board fills the fixed square canvas exactly (cell size = canvas size ÷ board size), so it remains centered as it grows outward from 3×3. *Done-when:* for every level the canvas is the same fixed square (it never changes size on a level advance), the cell size equals canvas size ÷ board size (e.g. on a 360px canvas: 120px cells at 3×3 down to 30px at 12×12), and the entire grid is visible and centered on screen with no part of the board cropped off.

  *How we know Section 3 as a whole works:* the page opens on a legible start screen (3.8) with the bright grid (3.2) and a where-am-I label (3.9); the rocket head is the SVG (3.3); a level-up shows the larger board with a ready beat and double boop (3.1, 3.7) and a first press does not instantly crash (3.10); box pickup boops (3.7); pause/resume works (3.4); the HUD shows level + score (3.5) and the high score (3.6), and the high score persists after reload; a crash shows the final score and restarts with `R`; `presubmit.sh` exits 0.

## 9. Open questions
- **O1.** The rocket SVG: the Owner/Director will supply `assets/rocket.svg`. If it is supplied before the build, Section 3 uses it; otherwise the fallback renders and the SVG can be dropped in later. This does not block Sections 1 or 2.
- **O2.** The exact tick timing and the "middle of the right column" box position on the 3×3 training board are fixed in D8 and D6 (box at the middle cell of the right column). Confirmed as settled.
- **O3 (resolved 2026-10-04).** Sound effects — APPROVED by the Owner/Director. Short low boop on box pickup and double boop on level-up. Now in Section 3 scope (item 7); D12's "No sound" clause superseded. No longer an open question.

Nothing in this section blocks Section 1.
