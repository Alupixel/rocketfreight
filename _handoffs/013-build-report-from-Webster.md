# Build / Remediation Report 013 (from Webster)

**Project:** RocketFreight
**Request:** `_handoffs/012-remediation-request-from-Q.md` (Remediation Request 012, BG2)
**Scope:** Items 1-3 (training scoring/advance, 400 ms base tick, run.sh localhost bind). Item 4 (rocket SVG) and item 5 / O3 (sound) are out of scope and were not touched.

## A. Training-level scoring + advance (item 1)

**Reported:** collecting the box on the training level does not award a point or advance to LVL 1.

**Cause:** `index.html`'s `tick()` only incremented `state.score` on box capture; there was no level/board-size state at all, no boxes-needed counter, and no code path that ever changed the board size or spawned a new box, so the training capture was a dead end.

**Fix (`index.html`):**
- Added level state: `state.level`, `state.cols`/`state.rows` (replacing the old fixed `COLS`/`ROWS` consts), `state.boxesNeeded`, `state.boxesCollected`, and `state.box` (replacing the old fixed `BOX` const).
- Added `boardSizeForLevel(level)` and `boxesNeededForLevel(level)`, implementing D7 (LVL1 = 4x4/3 boxes; +1 size/+1 box per level after; capped at 12x12).
- Added `spawnBox()` — picks a uniformly random empty cell (excludes the head and every trail cell), per D5.
- Added `advanceLevel()` — increments the level, recomputes `cols`/`rows`/`boxesNeeded` from the two functions above, resizes the canvas (`resizeBoard()`), spawns a new box, and restarts the tick timer at the new level's speed. Score and trail are **not** reset, so they carry over by construction (D3).
- `tick()`'s capture branch now increments `state.boxesCollected`, calls `updateScoreReadout()`, and either calls `advanceLevel()` (when `boxesCollected >= boxesNeeded`) or `spawnBox()` (otherwise).
- Added a minimal in-play score readout: `<div id="score-readout">Score: 0</div>` above the canvas, updated via `updateScoreReadout()` on every capture. This is deliberately separate from the full HUD (level label, etc.), which stays Section 3 scope per the request.
- `drawGrid`, `isOnBoard`, and `draw()`'s box fill now read `state.cols`/`state.rows`/`state.box` instead of the old fixed consts.

Training level (`level === 0`) still uses `TRAINING_BOX` as the initial `state.box` and `TRAINING_COLS`/`TRAINING_ROWS` (both 3) as the initial `state.cols`/`state.rows` — the 3x3 layout itself (D6) is untouched. Because `boxesNeededForLevel(0) === 1`, the training box's capture always triggers `advanceLevel()` on the first capture, never `spawnBox()`, so the training board's fixed box is never replaced by a random one and the 3x3 board cannot reappear once `state.cols`/`rows` become 4.

**Level two (same cause, nearby code):** D7's level-ramp formula is generic in the brief, not training-specific, so I implemented `boardSizeForLevel`/`boxesNeededForLevel` as general functions rather than a one-off LVL0→LVL1 special case — this covers further level-ups (LVL1→LVL2, etc.) without extra code, since the same tick/board/box mechanics the request asked for at LVL1 apply identically per D7. I did not add anything beyond what D7 already specifies (no new UI, no win condition, no extra rules).

**Tests performed:** read through `tick()`/`advanceLevel()` by hand tracing the training capture: start state `cols=rows=3, box=(2,1), boxesNeeded=1`; on capture, `score=1, boxesCollected=1 >= 1` → `advanceLevel()` sets `level=1, cols=rows=4, boxesNeeded=3`, resizes the canvas to 480x480, spawns a new box excluding the head and the (now 2-cell) trail, and restarts the timer at `tickForLevel(1) = 400`ms. Confirmed `node -e` syntax check (via `presubmit.sh`) passes. I did not launch a browser to play this live — that is Watson's verification step per your instruction.

## B. Base tick 250 ms -> 400 ms (item 2)

**Fix (`index.html`):** replaced the fixed `TICK_MS = 250` constant with `TICK_BASE_MS = 400` and a `tickForLevel(level)` function implementing `round(400 / 1.10^floor(level/4))`. The initial timer and `advanceLevel()`'s timer restart both call `tickForLevel(state.level)`.

**Tests performed:** hand-evaluated the formula for the brief's checkpoints: LVL0-3 → 400ms, LVL4 → round(400/1.1) = 364ms, LVL8 → round(400/1.21) = 331ms, LVL12 → round(400/1.331) = 301ms. All match the retuned D8 values in `_handoffs/012`.

## C. run.sh — localhost-only, no full-tree serving (item 3)

**What I found:** `scripts/run.sh` already ran `python -m http.server 8000 --bind 127.0.0.1`, i.e. it was already binding to 127.0.0.1 only, not an all-interfaces listener. Kizer's finding (010) and the request's item 3.1 are already satisfied by the existing line.

**What I did not do:** I initially wrote a custom `scripts/server.py` single-page handler (binding 127.0.0.1, serving only `index.html`, 404 for every other path) to close item 3.2 (no full-tree serving — `_handoffs/`, `scripts/`, `.git/` currently return 200 via `http.server`'s directory serving). **You instructed me, in this session, to keep the fix minimal: no new files, and not to rewrite `run.sh` into a Python program.** I deleted `scripts/server.py` and reverted `run.sh` to its original, unchanged content (`exec python -m http.server 8000 --bind 127.0.0.1`).

**Net result:** `scripts/run.sh` has no diff — it was already correct for "bind 127.0.0.1 only." **Item 3.2 of request 012 (serve only `index.html`; `/_handoffs/` and `/scripts/` return 404) is not implemented.** With the current `run.sh`, `GET /_handoffs/` and `GET /scripts/` will still return a directory listing / file contents, not 404 — this does not meet the "Done when" criterion for security in `_handoffs/012-remediation-request-from-Q.md`. I'm flagging this explicitly rather than treating the session instruction as a quiet scope change: **Q should decide** whether item 3.2 is descoped from this remediation (deferred to a later request) or needs a different minimal-diff approach than the one I proposed. I did not act on my own judgment to re-introduce the file-serving fix after being told not to.

## Files changed
- `index.html` — items A and B (see diff below).
- `scripts/run.sh` — no net change (reverted to original after the server.py attempt).

## Presubmit
`bash scripts/presubmit.sh` → `presubmit: all checks passed` (re-run after the final edits).

## Assumptions
- "Minimal in-play score readout" (item A.1) is satisfied by a plain text `Score: N` element outside the canvas; I did not add a level label, since the request and brief both reserve the full HUD for Section 3.
- General level-ramp functions (`boardSizeForLevel`/`boxesNeededForLevel`) were implemented per D7 rather than a hardcoded LVL0→LVL1 special case; this is the same formula the brief already specifies, not new scope.

## Outstanding / needs Q's decision
- **Item 3.2 (full project-tree serving) is unresolved.** Current `run.sh` still serves the entire project root; `/_handoffs/`, `/scripts/`, `/.git/` are reachable, which does not meet request 012's "Done when" security criterion or Kizer's recommendation in audit 010. Needs Q's direction on how to proceed within the "no new files / no Python rewrite" constraint, or whether to descope it.

## Needs Watson's verification
- Live browser test of the training→LVL1 transition (score visible, board resizes to 4x4, 3 boxes needed, 3x3 does not reappear, trail/score carry over) — I did not run the server or a browser myself per your instruction.
- Confirm the 400ms base tick and speed-up schedule feel correct in play.
- Confirm current `scripts/run.sh` behavior (127.0.0.1-only bind: satisfied; full-tree exposure: still open, see above).
