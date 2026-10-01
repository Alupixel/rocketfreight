# 008 — Audit report from Mary (RocketFreight, customer-perspective)

## Scope
Independent customer-perspective audit of the running RocketFreight web game
(Build-Projects/RocketFreight, single-file index.html, served via scripts/run.sh on
port 8000). I used only the project's own server, played through a real browser with
real keyboard input, and cross-checked what a customer sees against the approved
project brief. I did not modify or fix anything. Test scope from Q's request:
start position, box placement, grid size, movement/controls, crash/game-over,
score, replay, and "first-time customer experience + is collecting the box
satisfying."

## Environment (how I ran it)
- Server: `bash scripts/run.sh` → plain `python3 -m http.server 8000` serving the
  project root. Confirmed live with HTTP 200 and Content-Length 6114 bytes,
  serving index.html.
- I played in a real browser over http://127.0.0.1:8000/ using only the
  browser's keyboard (Arrow keys, 'r'). I read the game's own `state` object
  from the page console as ground truth (the canvas is hard to read reliably via
  screenshots, and the vision tool gave inconsistent canvas reads, so I treated
  the rendered DOM/state as authoritative).
- Server stopped and confirmed no longer listening on port 8000 before finishing.

## What I observed

### 1. First load / first-time experience
A first-time customer is met with **only a heading "RocketFreight" and a faint
3x3 grid with three shapes** (gold rocket ship, orange fire trail, green box).
There is **no instructions, no "how to play" text, no start screen, no start
button, no pause, and no score/HUD** visible during play. This matches the
brief (title, 3x3 grid, ship, trail, box, arrow keys, crash on leaving board),
but the brief also promised an "immediate, understandable, engaging first
impression." There is no way for a first-time customer to understand what the
goal is (collect the box? avoid the wall? what is the ship even supposed to do?)
or how the ship moves, because nothing is explained and nothing moves until they
guess.
- Finding: no instructions/goal/start prompt → a first-time customer has no idea
  what to do. (Confirmed, high confidence.)
- Finding: no on-screen score/HUD during play → a customer gets no feedback on
  progress at all. Only the hidden GAME OVER overlay shows a score. (Confirmed,
  high confidence.)

### 2. Start position and ship facing
The ship starts in the **bottom-left corner** of the grid (cell (0,2)) facing **up**.
From there, 2 of the 4 directions (left, down) go straight out of the board, and
up runs into the top wall. So the starting cell is a dead-end corner with the
ship pointed toward a wall. (Confirmed via state: head {col:0,row:2}, facing up,
score 0, over=false.)

### 3. Movement / controls — the ship cannot be stopped
This is the central finding. Pressing an arrow key sets the ship's direction and
the ship then **moves in that direction on every tick until it leaves the board.
There is no way to stop.** (Code: keyup does nothing; there is no stop/reset
mechanism; the ship always moves in its last direction each tick. I also saw this
in practice.) The consequences I observed:
- One tap of UP from the start corner → ship flies up the left edge → GAME OVER,
  Score: 0 within ~2 ticks.
- One tap of RIGHT from the start corner → ship flies right across the bottom row
  → GAME OVER, Score: 0 within ~2 ticks.
- This reproduced consistently across multiple independent runs.
- Because the ship never stops, it **passes through** cells rather than landing
  on them.

### 4. Collecting the box / the loop
The single box sits at middle-right (2,1). In every run I made, **I could not
collect the box and the score never incremented (always 0).** Because the ship
cannot stop, it cannot be brought to rest on the box's cell: it only ever flies
through in a straight line until it crashes. So the game's core loop
(start → collect → grow trail → score → crash → restart) effectively **never
completes** in normal play; the "satisfying collection" the brief wants does not
happen because the box is effectively uncollectable from the starting corner with
no stop mechanic. I could not observe a successful collection, and I did not
invent one: every attempt ended in a crash with score 0. (Confirmed, high
confidence from repeated runs; I have no evidence of any successful collection.)

### 5. Crash / GAME OVER
Leaving the board correctly shows a "GAME OVER" overlay with a "Score:" line
(e.g. "Score: 0") and a faint rocket icon, over the board. Crash detection works
as intended (the ship is removed, overlay shown). (Confirmed.)

### 6. Replay / restart
There is **no in-page restart.** After GAME OVER:
- Pressing `r`, Space, or clicking the board does **not** restart the game — the
  overlay stays.
- The only way to restart is a **full page reload**, which a customer must figure
  out on their own. (The `r` key handler only reloads the page; there is no
  in-page "play again" path.) This is a real friction point: a customer who just
  crashed has no visible or hinted way to try again without reloading.
  (Confirmed, high confidence.)

## What worked (successes)
- The game loads and renders correctly: title, 3x3 grid, ship, fire trail, box.
- The grid size (3x3), box placement, and start cell are as the brief states.
- Crash detection and the GAME OVER overlay (with a score line) work as promised.
- Arrow-key input is recognized and changes direction.

## Findings (separated by certainty)

CONFIRMED (directly observed / in the code, repeated runs):
1. **No instructions, no start screen, no goal explanation.** A first-time customer
   has no idea what to do. High confidence.
2. **No score/HUD visible during play.** Customer sees no progress feedback until
   a crash. High confidence.
3. **The ship cannot stop.** Any keypress commits the ship to moving in that
   direction forever; there is no stop/turn-to-halt mechanic. This makes the game
   nearly unplayable from the corner start. High confidence (code + repeated
   behavior).
4. **The box is effectively uncollectable** and the score never incremented in
   any run I performed — the core "collect and grow" loop never completes.
   High confidence from repeated runs (I have no evidence of any successful
   collection).
5. **No in-page restart.** GAME OVER requires a full browser reload; r/space/click
   do nothing. High confidence.

OBSERVATIONS (worth noting, not asserting as bugs):
6. Ship starts in a corner pointing at a wall — a poor, non-obvious start position.
   (Supported by code and observed.)
7. The faint 3x3 grid lines are barely visible — hard to see the board boundaries,
   which matters because leaving them is the whole crash condition. (Observed.)

## Customer impact, in plain words
A real customer opens the page and sees a ship, a green box, and a faint grid —
but nothing tells them the goal or how to move. If they try the arrows (the only
hinted control), the ship flies off into a wall and says GAME OVER with a score of
0. They can't see a score while playing, they can't stop the ship, they can't
collect the box, and the only way to try again is to reload the page. In other
words, the promised "immediate, understandable, engaging" first impression and the
"satisfying collection" loop are not present in the running product.

## Certainty notes
I am high-confidence on findings 1-5 because they are directly visible in the
running product and/or present in the source. I am NOT claiming I saw a successful
box collection; I explicitly could not produce one and the game's no-stop mechanic
explains why. Where I could not reproduce something, I say so rather than guess.

## Evidence log (tool calls, in order)
1. read_file  Build-Projects/RocketFreight/_handoffs/007-audit-request-from-Q.md
   (audit request / scope)
2. read_file  Build-Projects/RocketFreight/index.html (full HTML deliverable)
3. terminal   `curl -sI http://127.0.0.1:8000/` and size check  -> HTTP 200,
   6114 bytes (server live)
4. terminal   `ss -tlnp | grep 8000` before start -> "PORT 8000 FREE"
5. terminal   `bash scripts/run.sh` (background) -> started, exit 0
6. search_files *.html and scripts/*.sh -> index.html, _served.html; run.sh,
   bootstrap.sh, presubmit.sh
7. read_file  scripts/run.sh and bootstrap.sh (how the server is served)
8. browser_navigate http://127.0.0.1:8000/ ; browser_snapshot (full) -> only
   h1 "RocketFreight" + canvas; no instructions/buttons
9. browser_vision x3 -> first load shows grid, ship bottom-left, box middle-right;
   also captured the GAME OVER overlay ("GAME OVER", "Score: 0")
10. browser_console pixel scans (getImageData) -> confirmed rendered head (gold)
    at bottom-left, box (green) at middle-right, fire trail (orange)
11. browser_console read of game `state` (multiple, authoritative):
    - fresh: head {col:0,row:2}, trail len 1, score 0, dir null, over false
    - after a single UP tap: over true (crash), score 0
    - after a single RIGHT tap: head {col:2,row:2}, over true, score 0 (crashed)
    - after Right then Up attempts: head stuck at bottom-right / over true,
      score 0, box never collected (no score increment in any run)
12. browser_press r / space / click after GAME OVER -> overlay stayed (no restart)
13. terminal   `pkill ... ; ss -tlnp | grep 8000` -> "PORT 8000 FREE" (stopped)

## Bottom line
The product runs and the individual pieces (grid, ship, box, crash, game-over)
work as described in the brief. But the customer experience falls short of the
brief's goals: no instructions/start, no in-game score, a ship that cannot be
stopped, a box that is effectively uncollectable, and no in-page restart. These
make the core loop incomplete and the first impression not "immediate and
understandable." Q decides what happens next.
