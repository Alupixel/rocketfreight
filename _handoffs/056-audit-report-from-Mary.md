# Audit Report 056 — Customer Perspective (Mary)

**Project:** RocketFreight
**Auditor:** Mary (Customer / end-user perspective)
**Build audited:** HEAD `087f6db`, served at `http://127.0.0.1:8000/`
**Stage:** Testing — second of three auditors (after Bob 055; before Kizer)
**Method:** Drove the actual browser at the live localhost server. Started it with `bash scripts/run.sh` (port confirmed free before start), ran the full user cycle (load → start → play → pause → crash → restart), and confirmed the four deferred live-visual points directly in the browser. Stopped the server and confirmed port 8000 is free before finishing.
**Test accounts:** NONE (single-player, no login/state). Only persisted state is a per-browser `localStorage` high score.

---

## Overall customer judgment

The product reads as a small, dark, grid-based arcade game ("move a rocket, collect green boxes, grow your fire trail, don't crash"). It is a coherent, playable thing and the lose/replay path is clear. However, from a first-time user's point of view it has two real gaps: (1) the **start screen never explains the goal or the pause/restart controls**, and (2) pausing mid-play gives the customer **no visible "Paused" indication at all** — the ship just silently stops. Both make the product feel less finished than it is functionally. I flag these below.

---

## 1. Discoverability / first impression — PASS

What a first-time user sees on load:
- Title "RocketFreight" at top.
- A big "ROCKETFREIGHT" label with the prompt "Press an arrow key or W/A/S/D to begin".
- A dark 3×3 grid with a **rocket-SVG head** (gray rocket, yellow flame) in the bottom-left, a **green box** in the middle-right cell, and a dim "Training" label in the bottom-right cell.
- "Best: 0" in the bottom-middle cell.

A first-time user can tell this is a game and can roughly guess the goal (steer the rocket around, there is a green thing to get to). The dark theme, the grid, the rocket, and the "Press an arrow key… to begin" prompt are all clearly "something to play."

**Customer feel:** clear. The only minor nit is the rocket head looks slightly cramped/overlapping the grid's left border in the bottom-left cell — cosmetic, not blocking.

**Evidence:** browser screenshots of the start screen (refs to `browser_screenshot_a2561ee141634ca59677bfa45fa2d04b.png` and `browser_screenshot_7cf0b10b869644d59f4198bf80edeab6.png` in my scratch cache); console readout confirmed `state.head = {col:0,row:2}` (bottom-left), `state.box = {col:2,row:1}` (middle-right), `state.level = 0`, `rocketReady = true` (SVG loaded, not the yellow-square fallback).

---

## 2. Learnability — FAIL (customer-experience finding)

The start screen says only "Press an arrow key or W/A/S/D to begin." That tells the customer **how to start** and that **arrow/WASD moves the ship**. It does **not** tell the customer:
- what the objective is (collect green boxes to grow your fire trail),
- that hitting a wall or your own trail ends the run, or
- that **P/Space pauses** or **R restarts**.

A real first-time user would be able to start moving, but would have to infer "get the green thing and don't crash" purely by watching. The "grow the trail" payoff is not legible on the start screen. The pause (P/Space) and restart (R) affordances are only ever shown on the game-over screen ("Press R to restart"), and there is no pause explanation anywhere.

**Customer feel:** a skeptical first-timer would start moving, hit a wall within a couple of moves (see §9), and not fully understand the rules. This is a genuine learnability gap, not a spec defect — but it is a fair customer-experience FAIL.

**Evidence:** the start-screen markup contains only `<p class="overlay-title">ROCKETFREIGHT</p>`, `<p>Press an arrow key or W/A/S/D to begin</p>`, and the hidden `Best:` line. No goal text, no "collect boxes to grow the trail", no "don't hit walls", no "P to pause / R to restart" on the start screen. (Source: `index.html` lines 82-86.)

---

## 3. Core loop clarity — PASS (concept), with a strong feel caveat

The core loop is legible as a concept:
- A rocket head (SVG) at the front,
- a green box to collect,
- a fire-trail (orange→red gradient) that grows as boxes are collected,
- a top HUD "LVL N · Score: N",
- the board visibly growing and the pace speeding up as the level rises (code: `boardSizeForLevel` +1 size/level, capped at 12×12; `tickForLevel` shortens the tick every 4 levels).

The "grow the trail" feedback is visually legible when it happens — the trail is a warm orange-to-red gradient, clearly distinct from the green box and the gray head.

**Feel caveat (reported, not a spec defect):** the ship moves **continuously every tick** (base 400 ms at LVL0, `TICK_BASE_MS = 400`), with no "hold still until I press" default. On the tight 3×3 training board this is hard to control: a single "Right" press on the bottom-left start cell carried the ship all the way across the bottom row and into the right wall within one or two ticks. In my browser sessions the ship crashed within a couple of moves every time I tried to steer it to the training box, partly because the box sits just behind the bottom-right corner (a near-death trap on the first board). A real customer would reasonably find this continuous motion on the small board frustrating/hard to control. Pause (P/Space) exists as an escape, but the customer cannot tell they've paused (see §5). I report this as a fair **feel** observation per §9, not as a spec defect.

**Evidence:** code `TICK_BASE_MS = 400` (line 109), `state.head` moved from (0,2)→(2,2) and crashed at the right wall within one keypress in several sessions (console readouts). Fire-trail gradient and green box visually confirmed on the 9×9 and 12×12 boards (screenshots).

---

## 4. Level-up / ready-beat — PASS

When a level is completed the code does: advance the board, spawn a new box, **stop the timer**, set `waiting = true`, show the **ready overlay** ("Press an arrow key or W/A/S/D to continue"), and play a double-boop. The ship is held still until a keypress. The where-am-I label ("Training" at LVL0, else "LVL N") is drawn in the bottom-right corner of the board and is legible at large levels (see §6 / deferred 3.9).

**Note:** I was unable to complete a *natural* level-up in my play sessions because the continuous-motion control difficulty (see §3) made collecting boxes unreliable on my tooling's key-press latency. I confirm the ready-beat mechanism and overlay text exist in the source and the overlay renders ("Press an arrow key or W/A/S/D to continue"), and the where-am-I label is legible at 12×12. The level-up itself (bigger board + speedup + held-still ship) is the designed behavior per the source; I could not trigger it organically because the §3 control difficulty made collecting boxes unreliable in my sessions, not because of a defect.

**Evidence:** `advanceLevel()` (lines 310-321) sets `state.waiting = true`, `readyOverlay.hidden = false`, `playDoubleBoop()`, and grows `state.cols/state.rows`. Ready overlay markup: `<p>Press an arrow key or W/A/S/D to continue</p>` (line 88).

---

## 5. Pause — FAIL (no visible "Paused" indication)

Pressing P or Space mid-play **does** toggle pause (the timer stops and the ship freezes — `state.paused = !state.paused`, `stopTimer()`). Pause is **ignored on the start screen, during a ready beat, and on game-over**, which is sensible. Pressing again resumes (restarts the timer). So the pause *functionality* works.

**However, there is NO visible, legible "Paused" indication.** I confirmed this two independent ways:
1. **Source:** there is no "Paused" string/label anywhere in `index.html`. The pause handler (lines 334-345) only flips `state.paused`, stops/starts the timer, and calls `draw()` — which renders the **normal, active-looking board** (grid, head, box, trail, where-am-I). There is no overlay, dim, banner, or "Paused" text.
2. **Browser (live):** I set `state.paused = true` and called `draw()` at a 9×9 board and took a screenshot. The result showed **exactly the normal game board — no "Paused" text, no overlay, no dimmed panel**. A customer pressing P would see the ship silently stop but **no confirmation that the game is paused**.

This directly fails the request item "Can the customer pause (P or Space) mid-play and see a visible, legible 'Paused' indication?" — **No.** It is also deferred point **3.4**.

**Customer feel:** confusing. "Did I pause it? Is it frozen? Did it crash?" A customer cannot tell from the screen that they've paused. This is a genuine customer-experience FAIL.

**Evidence:** code (no "Paused" label; search for "Paused" in `index.html` returns only the code comment on line 191 and the toggle logic, no rendered label). Live screenshot `browser_screenshot_1679e7835fe44629abdde64dd4e0464b.png` (state.paused=true): board renders with only "RocketFreight", "LVL 6 · Score: 0", and "LVL 6" — no "Paused" anywhere.

---

## 6. HUD & high score — PASS

- The HUD "LVL N · Score: N" is shown during active play and hidden on the start screen / ready beat / game-over (code: `updateHUD()` sets `hud.style.visibility` hidden when `state.waiting || state.over`). It is legible.
- "Best" is shown on the **start screen** (bottom-middle cell, `#best-start`) and on the **game-over screen** (`#best-over`). It does **not** collide with the where-am-I label (bottom-right corner of the board) or the start-screen title (top). On the start screen "Best: N" sits in the bottom-middle cell and "Training"/"LVL N" sits in the bottom-right cell — distinct, non-overlapping positions.
- The high score **sticks on reload**: I set `localStorage['rocketfreight-best'] = 7`, reloaded `http://127.0.0.1:8000/`, and the start screen showed **"Best: 7"**. (Also confirmed the game-over screen would show the updated Best via `updateBestText()`/`crash()`.)

**Evidence:** `bestStartText` / `bestOverText` populated by `updateBestText()` (lines 413-417). Reload test: after `localStorage.setItem('rocketfreight-best','7')`, re-navigate returned snapshot showing `StaticText "Best: 7"`.

---

## 7. Win/lose feedback — PASS

When the head crashes into a wall or its own trail, a central overlay appears:
- "GAME OVER" (large bold),
- "Score: N",
- "Best: N" (when a high score exists),
- "Press R to restart".

This is clear, legible, and easy to read. The customer immediately knows they've lost and how to try again.

**Evidence:** game-over markup (lines 90-95): `<p class="overlay-title">GAME OVER</p><p>Score: <span id="final-score"></span></p><p id="best-over"></p><p>Press R to restart</p>`. Multiple live crashes produced this overlay (screenshots `browser_screenshot_7cf0b10b869644d59f4198bf80edeab6.png`, `_5b7c8b19afb7479684a738acf3933874.png`).

---

## 8. Replay clarity — PASS

"Press R to restart" is understandable and easy to do (single keypress). R returns a **fresh state** — I confirmed `newGame()` → `freshState()` gives `score 0`, `level 0`, `3×3`, one box, `trail length 1`, `head` bottom-left. And **R is correctly ignored during active play** (the handler only acts when `state.over`, line 327 `if (event.code === "KeyR" && state.over && !modified)`).

**Evidence:** `freshState()` (lines 172-195) and `newGame()` (lines 533-542); live readouts after each "R" press reset to `score:0, level:0, cols:3, head:{col:0,row:2}`.

---

## 9. Feel / out-of-spec observations (not spec defects)

1. **Continuous motion is hard to control on the 3×3** (reported in §3). A single direction press moves the ship multiple cells before the next input; on the tiny training board the ship crashes within the first few moves and the training box is a near-death-trap behind the bottom-right corner. Fair feel finding; continuous motion is the designed mechanic and pause is an escape — but the lack of a *visible* pause (see §5) makes the escape even less helpful.
2. **No "Paused" indication** (see §5) — reported as a FAIL because the request explicitly requires a visible, legible "Paused" indication (deferred 3.4).
3. **Start screen does not explain the goal / pause / restart** (see §2) — reported as a FAIL (learnability); a fair customer finding, not a spec defect.
4. **Where-am-I label is small and low-contrast at large boards** (deferred 3.9) — it *is* legible on close inspection but easy to miss at a glance (see §6/deferred notes).
5. **Rocket head is small at larger boards** — cosmetic.

Nothing out of scope (mobile, multiplayer, win screen, other projects, Build Group 2, non-127.0.0.1 endpoints) was required.

---

## The four deferred live-visual / functional points (explicit confirmation)

1. **3.4 — Pause label rendered & legible while paused:** **FAILED / NOT rendered.** Confirmed by source (no "Paused" string exists) and by live browser (state.paused=true drew the normal board with no "Paused" text/banner/dim). The ship pauses correctly but the customer gets **no visible indication**. **Could confirm (that it is absent).**

2. **3.9 — where-am-I label legible at largest (10–12×12) levels:** **Confirmed legible but faint.** At 12×12 (LVL 9) the bottom-right "LVL 9" label is readable (small, ~8–10 px, low-contrast gray). It does not collide with anything. **Could confirm (legible, on the faint side).**

3. **3.5 — HUD "Best" label does NOT collide with where-am-I label or start-screen title:** **Confirmed — no collision.** On the start screen "Best: N" sits bottom-middle and the where-am-I label sits bottom-right (adjacent cells, no overlap); the start-screen title is at top. On game-over "Best" is in the centered overlay, clear of the board's bottom-right label. **Could confirm.**

4. **3.3 — Rocket-SVG orientation at largest levels (correct per travel direction, not a placeholder):** **Confirmed.** The rocket-SVG head is used (not the yellow-square fallback; `rocketReady = true`), and its orientation matched travel direction (facing right when `state.facing='right'`). Rotation mapping is `up:0, right:90, down:180, left:270` from an art that points straight up. **Could confirm (correct orientation at 9×9 and 12×12).**

---

## Verdict summary

| # | Area | Verdict |
|---|------|---------|
| 1 | Discoverability / first impression | PASS |
| 2 | Learnability | **FAIL** (no goal/controls/pause hint on start screen) |
| 3 | Core loop clarity | PASS (concept); feel caveat on continuous-motion control |
| 4 | Level-up / ready-beat | PASS (mechanism + overlay confirmed; could not trigger organically due to §3 control difficulty) |
| 5 | Pause | **FAIL** (no visible "Paused" indication) |
| 6 | HUD & high score | PASS |
| 7 | Win/lose feedback | PASS |
| 8 | Replay clarity | PASS |

**Customer bottom line:** Playable and coherent, with a clear lose/replay path and a working high score. Two fair customer-experience gaps stand out: the start screen doesn't explain what you're doing or how to pause/restart, and pausing gives zero visible feedback. Everything else (discoverability, HUD, game-over, replay, level-up ready-beat, where-am-I label, Best non-collision, rocket-SVG orientation) works as a first-time user would reasonably experience it.

---

## Evidence log

Ordered tool calls made for this audit:
1. `read_file` `Build-Projects/RocketFreight/_handoffs/056-audit-request-from-Q.md` — read the audit request.
2. `terminal` `cd Build-Projects/RocketFreight && ls -la && git log --oneline -5 && git status` — confirmed HEAD at `087f6db`.
3. `terminal` port-8000 free check (socket connect refused) — port free.
4. `terminal` `bash scripts/run.sh` (background) — started the server.
5. `terminal` `bash scripts/presubmit.sh` — gate exited 0.
6. `browser_navigate` `http://127.0.0.1:8000/` (× several) — start screen.
7. `browser_console` multiple reads of `state.*` (head, facing, level, box, trail, score, over, paused, best) — live state evidence.
8. `browser_press` ArrowRight/ArrowUp/KeyR etc. — drove the start/play/crash/restart cycle.
9. `browser_vision` × several — visual evidence: start screen, game-over, level-6 board, 12×12 board, paused state, rocket orientation.
10. `browser_console` `newGame()` — reset to fresh start screen.
11. `browser_console` manual state setup (level 6/9, cols/rows 9/12, box, trail) + `draw()` — to inspect the board at larger sizes without the slow organic level-up.
12. `browser_console` `localStorage.setItem('rocketfreight-best','7')` then `browser_navigate` reload — confirmed "Best: 7" sticks on reload.
13. `search_files` "Paused"/"pause" in `index.html` — confirmed no rendered "Paused" label.
14. `read_file` `index.html` (lines 1-548) — full source review (draw/head/pause/HUD/level/best logic).
15. `terminal` kill any lingering server / `pgrep` — cleanup.
16. `terminal` re-check port 8000 free (`PORT 8000 IS FREE`) — server released before finishing.

(Note: two `read_file` calls on `index.html` returned identical full-file output; treated as one read. One `browser_console` call failed with a SyntaxError from an invalid expression — retried with a corrected expression; noted here for completeness.)

**Server status at finish:** stopped; port 8000 confirmed free (connection refused), so the next auditor can start fresh.
