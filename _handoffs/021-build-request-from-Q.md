# Build Request 021 (from Q) — Section 3, Checkpoint 4: start screen + game-over R-restart
**Project:** RocketFreight
**Brief:** `_handoffs/000-project-brief-from-Q.md` (APPROVED)
**Section / checkpoint:** Section 3 — Game UX and polish — **opening checkpoint (CP4)**
**Build Group:** BG1 — **Codie** (implements)
**Verification:** Watson (alongside)
**Status:** READY TO BUILD
**Approved scope decision:** 2026-10-01, recorded by Q in the brief (Section 8). After Section 2 CP1–3 pass, the start screen and the game-over-with-R-restart are built first as the opening checkpoint of Section 3; the remaining Section 3 items (pause, HUD, localStorage high score, rocket-SVG head) are DEFERRED.

## Background / why this is new work
- Watson re-verified Section 2 CP1–3 at HEAD `9cd1425` (report 020, 19/19 pass). The core loop, spawning, levels, and speed ramp are confirmed; `index.html` is clean at HEAD.
- Current code already shows a GAME OVER overlay with final score (lines ~233–239) but has **no start screen** (the timer starts at load, line 299, and the ship only moves after the first key) and **no `R`-to-restart** (`state` is never reset).
- Therefore this checkpoint adds exactly two features: (a) a start screen the player must press a key to begin, and (b) `R` to restart from game over.

## Task
### A. Start screen (D11 / R6 — "a start screen precedes play")
- On page load, show a start overlay covering the board: a title and an instruction like "Press a key to begin" (e.g. any arrow key or W/A/S/D). The board may be rendered behind it, dimmed.
- No movement until the player presses a direction key: the first arrow/WASD key both dismisses the start overlay AND begins the game (sets `state.direction`). Do not require the player to press a second key.
- After the start key, the timer is active and movement proceeds normally.
- The start overlay is shown exactly once per session start and after each restart (i.e. each fresh game opens on the start screen again).

### B. Game-over + R-to-restart (D11 / R5 / R6 — "game-over screen with final score and R to restart")
- On crash, show the existing GAME OVER overlay with the final score (already present) — keep it.
- Add `R` (KeyR, case-insensitive) handling: when `state.over` is true, pressing `R` restarts a fresh game.
- "Restart" resets the game to a brand-new run:
  - level 0, 3×3 training board, ship bottom-left (`START`), fixed training box (`TRAINING_BOX`), trail length 1, score 0, `boxesCollected` 0, `boxesNeeded` 1, `facing` "up", `direction`/`queued` null, `over` false.
  - Re-show the start overlay (per A: each fresh game opens on the start screen).
  - Stop the old timer and start a fresh timer at `tickForLevel(0)` (400 ms), but movement still waits for the first key.
- After a restart, all game state is consistent with a normal load: a crash again produces a working game-over, and a fresh run plays to the end.
- The `R` key must be ignored while the game is running (not `state.over`), and ignored on the start screen (no accidental restart before a crash).

## Explicitly OUT OF scope for this checkpoint (do NOT build; these remain Section 3 items, deferred)
- Pause (`P` / Space) — R7.
- Level + score HUD (level label `LVL n`) — D10 / R6 HUD portion. (The existing minimal `#score-readout` "Score: N" from remediation item 1 stays as-is; do not change it into a full HUD.)
- `localStorage` high score — R7.
- Rocket-SVG head rendering / rocket SVG asset — D14 / R8.
- Sound (O3) — out of scope until approved.

## Constraints
- D1 single `index.html`, Canvas + inline JS/CSS; no framework, no build tool, no external dep, no network.
- D2–D6 movement, no-reversal, trail-follows-head/length, training layout, and spawn rules **unchanged**.
- D7 level ramp and D8 (retuned) 400 ms base tick **+10% every 4 levels** **unchanged**.
- D9 crash on wall/self-trail (unchanged).
- D12 keyboard only, no sound.
- D13 palette unchanged: background `#0b0b0d`, head `#ffd11a`, trail gradient `#ff7a00`→`#c40000`, boxes `#4dff9d`, HUD text `#d0d0d0`.
- D15/N1/N2/N3: `scripts/server.py` unchanged (serves only `index.html` on 127.0.0.1:8000; 404 otherwise).

## Done when (Watson's acceptance)
1. **Start screen:** page load shows a start overlay with an instruction to press a key; pressing one arrow/WASD key dismisses it and begins the game (no second key needed); no ship movement before that first key; the timer is running but movement waits for input.
2. **Restart on crash:** a crash shows GAME OVER + final score; pressing `R` then an arrow key starts a fresh run: level 0, 3×3, ship bottom-left, training box fixed, score 0, trail length 1, start overlay shown again, timer 400 ms.
3. **Fresh run plays correctly:** after a restart the normal loop works (move, collect, advance, speed ramp, crash → game-over again) with no stale state leaking from the previous run.
4. **No accidental restart:** `R` during active play and on the start screen does nothing.
5. `scripts/presubmit.sh` exits 0.
6. No scope creep: no pause, no full HUD, no high score, no rocket SVG; `scripts/server.py` unchanged.

## Then (Codie)
1. Write your Build Report to `_handoffs/022-build-report-from-Codie.md` (what changed for A and B, how each is verified, exact restart-state values, and confirm out-of-scope items are absent).
2. Commit the code change and the handoff records.
3. Send Watson a VERIFICATION REQUEST pointing to your report, then finish your turn.
