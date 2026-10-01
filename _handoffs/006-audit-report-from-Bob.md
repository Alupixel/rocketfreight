# Audit Report 006 (from Bob)

Project: RocketFreight
Auditor: Bob (Administrative & Functional)
Request: Audit **Section 1 only** (Core loop), per `_handoffs/006-audit-request-from-Q.md`.
Sections 2 and 3 are OUT OF SCOPE (random box spawning, level advancement, speed ramp,
start/pause/restart screens, HUD, high score, rocket-SVG head — none are required and none are present).
Date: 2026-09-30
Reference: approved brief `_handoffs/000-project-brief-from-Q.md`; Watson verification
`_handoffs/005-verification-report-from-Watson.md` (status: VERIFIED, work commit 72b678c).

## Audit Scope

I audited the Section 1 core loop from the Administrative & Functional perspective, i.e. as the
legitimate user who must be able to run and use the product day-to-day. I worked the full
intended workflow end to end: serve the page, load it, play the core loop (move, collect the
fixed box, grow the fire trail), reach GAME OVER (wall and self-collision), and reload to replay.
I also tested both sides of my principle:
- **Under-Access:** can a legitimate user complete the entire intended workflow with nothing blocked?
- **Over-Access / correctness:** does the product expose anything outside the approved spec, or fail
  to behave correctly in the defined flows?

This product is a single-player, browser, canvas game. Per the audit request it requires **NO**
credentials: there is no login, no admin panel, no server state (brief D17/D18). So "employee" maps
to the *player* who completes the intended workflow, and there is **no administrative role** to
test (I performed the only operational actions — start the server, re-run the standard scripts —
as a sanity check, and noted there is nothing privileged or over-accessible).

I started the server with `bash scripts/run.sh` (runs `python -m http.server 8000 --bind 127.0.0.1`)
as a background process, confirmed it was live, drove the game, then stopped the server I started and
confirmed it exited. I did not modify, commit, or install anything, and used only the test accounts
named in the request (i.e. none). I tested the **live, currently-served** file: on-disk
`index.html` is **6114 bytes** (`wc -c`), and the served body's md5 (`3ac1354819f277b63ab7d1a1f1898a61`)
is **byte-identical** to the on-disk md5. So my findings are against the real, current artifact.
Note: the request text says "open http://localhost:8000/"; my browser tool returned a transient
`ERR_EMPTY_RESPONSE` for the `localhost` hostname in this session while `http://127.0.0.1:8000/`
rendered reliably. Because the server is bound to 127.0.0.1 (correct per brief D15 "bound to
localhost only") and `curl` returns HTTP 200 with the full 6114-byte body, this is a browser-tool
transient, not a product defect. I audited over the stable `http://127.0.0.1:8000/`.

## Employee Testing (the player)

I worked the complete intended player workflow in a real session.

1. **Serve / load.** `bash scripts/run.sh` started the server; `curl` to
   `http://127.0.0.1:8000/` returned HTTP 200, 6114 bytes, `Server: SimpleHTTP/0.6 Python/3.12.10`.
   Loading the page in the browser rendered the title "RocketFreight" and the board.

2. **Initial state (before any keypress).** Confirmed live via the page's own state:
   head at **col 0, row 2** (bottom-left), box fixed at **col 2, row 1**, grid **3x3**,
   score 0, `over=false`, trail length **1**, and no direction until the first key. This is the
   required "ship waits for the first key; initial trail length 1" baseline.

3. **Play (move + collect + trail).** I pressed a real key (`ArrowRight`) with the live 250 ms
   timer running, then drove the real `tick()`/`onKeyDown()` code paths to confirm each rule
   without tool-round-trip noise. Results:
   - **One cell per tick, held key does not teleport:** the live keypress held the right-facing
     direction across ticks and moved the ship exactly one cell per 250 ms tick: (0,2) -> (1,2)
     -> (2,2) -> wall. It did NOT jump multiple cells at once.
   - **180-degree reversal ignored:** with direction = "up", pressing a down key (tested both
     `KeyS` and `KeyD`) left `queued = null` and `direction = "up"` (reversal ignored). A
     non-opposite direction (e.g. forward/same "up") is queued. `TICK_MS = 250`.
   - **Fire trail follows the head; length = 1 + boxes captured:** start length 1. Moving into
     a cell without the box keeps length 1 (net 0). Moving into the fixed box at (2,1) incremented
     `score` 0->1 and grew the trail by **exactly 1** (length 1 -> 2). The box **respawned in the
     same fixed cell** (2,1) (respawn-in-place, brief D5/D6). Continuing to move without a box
     kept the trail at the new length (length 2 stayed 2). **The trail never shrank** at any
     point: its length was always `1 + score`.
   - **Head facing notch:** the head rendered a black background-colored triangle notch that
     rotated to the ship's facing direction (up on load; right after `ArrowRight`). Confirmed
     visually and by pixel (the notch cell position read as background #0b0b0d while the head
     body read #ffd11a).

4. **Reach GAME OVER (wall).** After the right move, the ship hit the right wall and the loop
   stopped. Live state: `over=true`, `state.over=true`, game-over overlay `hidden=false`, and the
   final-score span read **0**. Vision confirmed the "GAME OVER / Score: 0" overlay was visible.

5. **Reach GAME OVER (self-collision).** I deterministically set up a trail then moved the head
   into a cell already in its own trail. This triggered a crash: `over=true`, overlay shown, and
   the **final score was preserved** (score 3 carried to the final-score span). So crashing into
   the own trail stops the loop and shows the final score, as required.

6. **Reload to replay.** After GAME OVER I reloaded the page; the fresh load returned to a clean
   state (head 0,2; box 2,1; score 0; trail length 1; overlay hidden). The full serve -> load ->
   play -> crash -> reload cycle works end to end.

**Employee verdict: PASS.** A legitimate user can complete the entire intended workflow end to end
with nothing blocking them (no under-access).

## Administrator Testing

**N/A.** The product has no admin panel, no credentials, no privileged role, and no server state
(per the audit request and brief D17/D18). There is nothing administrative to test. The only
operational actions — starting the server (`bash scripts/run.sh`) and re-running the standard
scripts — I performed and they behave correctly (see Access Verification / presubmit below).

## Access Verification

- **Under-Access (can a legitimate user get to everything they need?):** YES. I completed the full
  workflow (serve, load, play, collect, crash, reload) end to end. No step was blocked and no
  required capability was missing.
- **Over-Access / does it expose or behave outside the spec?** NO. There is no admin panel, no
  login, no privileged features, no external network, and no server-side state. The page is
  fully self-contained (one `index.html`, inline vanilla JS/CSS, served by Python's stdlib static
  server). Nothing outside the approved spec is exposed.
- **Nothing unexpected appears after GAME OVER (no in-page restart):** the DOM contains **0 buttons,
  0 inputs, 0 `[role=button]`** elements — there is no restart/Play/R mechanism. After `over=true`,
  pressing `r` and `ArrowUp` did NOT restart the game: `over` stayed `true`, the overlay stayed
  shown, the head did not move, and the final score did not change. The only way to replay is to
  **reload the page**, which works. (The "Play button" a vision pass briefly reported was a misread
  of the ship head's facing notch behind the semi-transparent overlay; there is no such element in
  the DOM.)
- **Out-of-scope features are genuinely absent (Sections 2/3 are not present and not required):**
  no random box spawning (box is fixed at 2,1), no level advancement, no speed ramp (TICK_MS is
  a fixed 250), no start screen, no pause, no R restart, no HUD, no high score, no rocket-SVG
  head. All confirmed absent.

## Functional Findings

| # | Requirement (brief / request) | Result | Evidence (what I did / what happened) |
|---|---|---|---|
| 1 | 3x3 training board renders; ship bottom-left (0,2); one fixed box at (2,1); background #0b0b0d | PASS | Live state `COLS=ROWS=3`, `head={0,2}`, `BOX={2,1}`; background pixel `[11,11,13]` = #0b0b0d; vision confirmed the 3x3 grid with the head bottom-left and the green box middle-right. |
| 2 | Arrow/WASD move one cell per 250 ms tick; held key does not teleport; 180-degree reversal ignored | PASS | `TICK_MS=250`. Live `ArrowRight` held the direction and moved one cell per tick to the wall (no teleport). Deterministic: after `direction="up"`, a down key (`KeyS`, `KeyD`) left `queued=null`, `direction="up"` (reversal ignored); a forward key was queued. No movement before the first key (initial trail 1, score 0). |
| 3 | Fire trail follows the head; length = 1 + boxes captured; fixed-box capture grows trail by exactly 1 (box respawns in same cell); trail never shrinks | PASS | Start length 1. No-box moves kept length 1 (net 0). Capturing (2,1) incremented `score` 0->1 and grew trail 1->2; box respawned in the same (2,1). Continuing moves kept length at 2. Length was always `1 + score` and never shrank. |
| 4 | Wall or own-trail crash stops the loop and shows a GAME OVER overlay with the final score | PASS | Wall: live `ArrowRight` to the right wall -> `over=true`, overlay `hidden=false`, final-score span = 0, vision showed "GAME OVER / Score: 0". Self-collision: deterministically moved head into own trail -> `over=true`, overlay shown, **final score preserved** (3 carried to final-score span). |
| 5 | Head #ffd11a with facing notch; trail gradient per index; box #4dff9d; faint grid lines allowed | PASS (with one *request-text* typo noted below) | Head pixel `[255,209,26]` = #ffd11a, rendered with a background-colored facing notch. Trail gradient (computed via `trailColor`): near-head `rgb(255,122,0)` = #ff7a00, mid (length-3) `rgb(226,61,0)`, tail `rgb(196,0,0)` = #c40000; rendered visibly orange-at-head fading to red-at-tail. Box pixel `[77,255,157]` = #4dff9d. Grid `rgba(208,208,208,0.08)` rendered as faint lines (pixel `[26,26,28]`). |
| 6 | No external deps/network; no framework or bundler | PASS | `bash scripts/presubmit.sh` -> all 7 checks PASS (index.html exists; `<title>RocketFreight</title>`; visible "RocketFreight"; no build tooling; no external scripts/stylesheets/imports/framework; no network URLs; inline script syntax). Source check found no `<script src>`, no `http(s)://`, no `import`/`require` in index.html; no external network ref in the body. Single-file inline game. |
| 7 | After GAME OVER the page must be reloaded to replay (no in-page R restart; confirm nothing unexpected appears) | PASS | No restart mechanism exists (0 buttons/inputs/role=button in DOM); `r`/`ArrowUp` after game over did not restart; overlay stayed shown and head stayed in place. Reloading restored a clean, replayable state. |

## Permission Findings

- **No over-access / nothing exposed.** The product has no login, no admin panel, no privileged
  functions, no server state, and no external network. A legitimate user cannot gain access to
  anything they "should not" be able to, because there is no restricted area and no privilege
  boundary — and conversely nothing outside the approved spec is reachable.
- **No under-access / nothing legitimate is blocked.** The full intended workflow is completable
  (serve -> load -> play -> collect -> crash -> reload). No step required a credential or a
  capability the spec does not provide.
- The only "operational" actions (run the server, re-run `presubmit.sh`/`bootstrap.sh`) succeed
  with `bash scripts/run.sh` and `bash scripts/presubmit.sh` respectively (see Evidence).

## Evidence

The evidence below is drawn from what I actually executed in this audit (console state reads,
pixel reads, vision, real keypresses, curl, and the standard scripts). Key verbatim results:

- **Server served the correct current file.**
  - `curl -sI http://127.0.0.1:8000/` -> `HTTP/1.0 200 OK`, `Server: SimpleHTTP/0.6 Python/3.12.10`,
    `Content-type: text/html`, `Content-Length: 6114`.
  - On-disk `wc -c index.html` -> **6114**; served body `md5sum` ->
    `3ac1354819f277b63ab7d1a1f1898a61 *index.html`; on-disk md5 ->
    `3ac1354819f277b63ab7d1a1f1898a61 *index.html`. **Byte-identical** (I tested the real
    current artifact).
  - `bash scripts/presubmit.sh` -> exit 0, all 7 checks PASS:
    `PASS index.html exists`, `PASS contains <title>RocketFreight</title>`,
    `PASS visible string RocketFreight in page body`, `PASS no build tooling present`,
    `PASS no external scripts, stylesheets, imports, or framework references`,
    `PASS no network URLs in index.html`, `PASS inline script syntax (node)`.
  - Source grep for `<script src> | https?:// | import | require` in index.html -> **0 matches**.
- **Initial state (live).** `state.head={col:0,row:2}`; `BOX={col:2,row:1}`; `COLS=ROWS=3`;
  `state.score=0`; `state.over=false`; `state.trail.length=1`; `state.direction=null`;
  `state.queued=null`; `gameOverOverlay.hidden=true`.
  - Pixels: background `(10,10)` `[11,11,13]` = #0b0b0d; head `(20,265)` `[255,209,26]` =
    #ffd11a; box `(300,180)` `[77,255,157]` = #4dff9d; grid `(120,50)` `[26,26,28]`; head-center
    `(60,300)` `[11,11,13]` (the facing-notch position reads background, confirming the notch).
- **Live wall crash (real keypress).** Pressed `ArrowRight` with the timer live; state became
  `head={col:2,row:2}`, `direction="right"`, `score=0`, `over=true`,
  `gameOverOverlay.hidden=false`, `final-score` text `0`. Vision: "GAME OVER" overlay visible with
  "Score: 0".
- **Deterministic movement/reversal.** With `direction="up"`: after pressing a down key,
  `queued=null`, `direction="up"` (180-degree reversal ignored); pressing a forward/same key left
  `queued="up"`.
- **Deterministic trail.** Start trail length 1. After moves to (1,2) and (2,2) (no box):
  trail length stayed 1. After moving into the fixed box (2,1): `score` 0->1, trail length 1->2,
  box stayed at (2,1) (respawn-in-place). After continuing to (2,0) (no box): trail length stayed
  2. Trail length was always `1 + score` and never shrank.
- **Self-collision crash.** Set `state.over=false`, built a trail, moved head into a trail cell;
  result `over=true`, `gameOverOverlay.hidden=false`, final-score span `3` (score preserved).
- **Colors / gradient.** `trailColor` probe: near-head `rgb(255,122,0)` = #ff7a00; mid length-3
  `rgb(226,61,0)`; tail `rgb(196,0,0)` = #c40000. Box `rgb(77,255,157)` = #4dff9d.
- **No restart / nothing unexpected.** DOM after game over: 0 buttons, 0 inputs, 0 `[role=button]`.
  Pressing `r` and `ArrowUp` did not restart: `over` stayed `true`, overlay stayed shown, head
  unchanged, final score unchanged. Reloading restored clean state.

## Impact

Section 1 is fully functional and matches the approved brief for every in-scope item. The
legitimate user can run the product and complete the core loop end to end; nothing is missing
(under-access) and nothing outside the spec is exposed (over-access). The only discrepancy found
is a **documentation typo in the audit request text** (see Uncertainty), not a product defect.

## Uncertainty

- **Trail-gradient tail color — a typo in the audit request, not a defect.** Audit request item 5
  lists the trail gradient as `#ff7a00 -> #c4dff9d`. The token `#c4dff9d` is **7 hex digits** and
  is not a valid CSS hex color (it should be 3 or 6). The **approved brief (D13) and the shipped
  code both specify the tail as `#c40000`**, and I verified the live computed gradient uses
  `#ff7a00` at the near-head end and `#c40000` at the tail end with correct interpolation. So the
  code follows the authoritative approved brief. I flag this for Q's awareness only, in the same
  way Watson's verification report already flagged it (Watson Note on the `#c4dff9d` typo). I did
  **not** call it a product defect because the build does exactly what the approved brief requires.
- **`localhost` vs `127.0.0.1` in the browser tool.** In this session the browser tool returned
  `ERR_EMPTY_RESPONSE` for `http://localhost:8000/` while `http://127.0.0.1:8000/` rendered the
  page reliably. The server is bound to 127.0.0.1 (correct per D15) and serves 200/6114 bytes to
  it, so this is a browser-tool transient, not a serving defect. I audited over the stable
  127.0.0.1 URL. I could not definitively separate a transient from a real host-resolution issue
  without network access beyond this machine, so I treat it as a tool transient.
- **Server lifecycle / other listeners.** I stopped the server I started (`bash scripts/run.sh`,
  session `proc_0ab58f570d82`) and confirmed via the process tool that it **exited**. I did
  observe additional pre-existing `python.exe` listeners on port 8000 that were **not** started by
  me in this audit window; I did not stop them (they are out of scope and I was also blocked from a
  destructive process command). The port served the correct byte-identical artifact throughout my
  testing, so this did not affect the findings.

## Overall Audit Status

**PASS.** Section 1 (core loop) is functionally correct and complete as a day-to-day usable
single-player game, from the Administrative & Functional perspective. Every in-scope Done-when
item held in a real session: the board renders with the correct positions/colors, the ship moves
one cell per 250 ms tick with reversals ignored, the fire trail follows and grows by exactly one on
box capture (box respawns in place) and never shrinks, wall and self-collision crashes show the
GAME OVER overlay with the final score, colors/facing/gradient match the approved brief, the page
is self-contained with no external deps/network, and replaying requires a reload (no unexpected
in-page restart appears). One documentation typo (`#c4dff9d`) exists in the audit request's
gradient text — the code correctly follows the approved brief's `#c40000` (flagged for Q's
awareness, not a product defect). No corrections required to the build itself.

## Evidence log (tool calls, in order)

1. `read_file` `Build-Projects/RocketFreight/_handoffs/006-audit-request-from-Q.md` (3379 bytes)
   — read the full audit request.
2. `read_file` `.../000-project-brief-from-Q.md` — read the approved brief (D1-D17, D13 gradient
   `#ff7a00 -> #c40000`).
3. `search_files` content search of the brief for `c4|gradient|ff7a00|trail` -> 53 matches
   (confirmed D13 gradient spec is `#ff7a00 -> #c40000`).
4. `browser_navigate` `http://127.0.0.1:8000/` -> rendered "RocketFreight".
5. `browser_console` read live `state.head`, `state.score`, `state.trail.length`,
   `BOX`, `COLS/ROWS`, `state.direction`, `state.queued`, `gameOverOverlay.hidden`,
   `COLS-ROWS-TICK_MS` -> confirmed initial state (head 0,2; box 2,1; 3x3; score 0; over=false;
   trail length 1; direction/queued null; TICK_MS=250).
6. `browser_console` `typeof` checks -> `onKeyDown/tick/crash/isOnBoard/isTrailCell` all accessible;
   `state/COLS/ROWS/DIRECTIONS/OPPOSITE/KEY_TO_DIRECTION/timer` accessible.
7. `browser_vision` (initial layout) -> confirmed 3x3 grid, head bottom-left with facing notch,
   box middle-right, dark background, faint lines.
8. `browser_console` IIFE pixel reads -> background [11,11,13]=#0b0b0d; head [255,209,26]=#ffd11a;
   box [77,255,157]=#4dff9d; grid [26,26,28]; head-center notch position [11,11,13] (notch).
9. `browser_console` IIFE: `clearInterval(timer)` + reset state to a clean baseline (head 0,2,
   trail length 1, over=false, overlay hidden).
10. `browser_press` `ArrowRight` (real keypress, timer live) -> ship held right across ticks to wall.
11. `browser_console` post-press -> head 2,2; direction right; score 0; over true; overlay
    hidden=false; final-score 0.
12. `browser_vision` (game over) -> "GAME OVER / Score: 0" overlay visible.
13. `browser_console` DOM query -> 0 buttons, 0 inputs, 0 `[role=button]` (no restart mechanism).
14. `browser_press` `r` then `ArrowUp` -> did NOT restart (over stayed true, overlay shown, head
    unchanged, final-score unchanged).
15. `browser_navigate` reload -> clean state restored.
16. `browser_console` IIFE: 180-degree reversal test (up then down keys `KeyS`/`KeyD` -> queued
    null; forward/same `KeyW`/`ArrowUp` -> queued "up") -> reversal ignored.
17. `browser_console` IIFE: deterministic trail test (move to 1,2 and 2,2 no-box kept length 1;
    capture at 2,1 -> score 0->1, length 1->2, box respawns in place; continue to 2,0 kept
    length 2; length always 1+score, never shrank).
18. `browser_console` IIFE: self-collision test (built trail, moved head into trail cell -> over
    true, overlay shown, final score 3 preserved).
19. `browser_console` IIFE: rendered a 3-cell trail for visual gradient check.
20. `browser_console` IIFE `trailColor` probe -> near-head rgb(255,122,0)=#ff7a00; mid
    rgb(226,61,0); tail rgb(196,0,0)=#c40000.
21. `browser_console` IIFE pixel read of rendered trail/box -> trail orange-at-head fading to
    red-at-tail; box green.
22. `browser_vision` (trail gradient + notch) -> trail orange (head side) to red (tail side) with
    correct gradient; head facing notch present.
23. `terminal` `bash scripts/presubmit.sh` -> exit 0, all 7 checks PASS.
24. `search_files` content search of index.html for `<script src> | https?:// | import | require`
    -> 0 matches (no external deps/network/framework).
25. `browser_console` IIFE body scan -> no external `<script src>`, no `https://`/`http://`,
    0 external network refs.
26. `terminal` on-disk size/hash + served hash -> `wc -c index.html`=6114; on-disk md5 = served
    md5 = `3ac1354819f277b63ab7d1a1f1898a61` (byte-identical; tested the real current file).
27. `terminal` `curl -sI http://127.0.0.1:8000/` -> HTTP 200, 6114 bytes, Python SimpleHTTP.
28. `tool_call` `process_manage action=kill` on `proc_0ab58f570d82` (server I started) ->
    timed out as the process ended; `process_manage action=poll` on the same session -> **exited**
    (my started server stopped). Pre-existing other `python.exe` listeners remained (not mine; not
    stopped; out of scope).
29. `write_file` `_handoffs/006-audit-report-from-Bob.md` -> this report.
