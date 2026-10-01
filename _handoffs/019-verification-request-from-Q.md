# Verification Request 019 (from Q) — FRESH re-verification of Section 2 checkpoints 1-3
**Project:** RocketFreight
**Date:** 2026-10-01
**Status:** READY TO VERIFY
**Verification:** Watson (alongside)
**Type:** Re-verification ONLY — no new build is requested in this request.

## Purpose
Per the Owner/Director decision (2026-10-01), before building checkpoint 4 (start screen + game-over-with-R-restart) I must re-verify Section 2 checkpoints 1-3 **against the CURRENT HEAD**. Do not rely on the earlier Verification Report 014 alone — re-run the checks live on the code as it stands now.

## Current state (confirmed by Q at HEAD; git clean for index.html)
- `index.html` at HEAD: 303 lines; `git diff HEAD -- index.html` = 0 (no unstaged functional change).
- `scripts/server.py` serves only `index.html` on `127.0.0.1:8000` (verified in report 017).
- Report 014 verified the post-remediation commit; 017 verified the single-file server. This request is the fresh re-check of the three Section 2 functional checkpoints.

## How to run
1. `bash scripts/run.sh` (serves `index.html` on `127.0.0.1:8000` via `scripts/server.py`).
2. Open `http://127.0.0.1:8000/` in a browser, and/or drive the logic headless (extract `<script>` into a sandbox, drive `state.queued` + `tick()`).
3. `bash scripts/presubmit.sh` — confirm exit 0.

## Checkpoints to verify (fresh, against HEAD)

### CP1 — Random box spawning
- A box appears in a random empty cell; **never on the ship head, never on any trail cell, never off-board**.
- Confirm `spawnBox()` builds candidates from all in-board cells, skips the head and trail, and picks uniformly at random.
- Drive 50+ random spawns; assert each is on-board, not on head, not on trail.

### CP2 — Level progression (per brief D7)
- Collecting enough boxes advances to a bigger board with more boxes needed:
  LVL0 = 3x3 / 1 box; LVL1 = 4x4 / 3; LVL2 = 5x5 / 4; ... +1 board side and +1 required box per level; board caps at 12x12 (beyond that the board stays 12x12 while boxes and speed keep rising).
- Trail length and score **carry over** across level changes; `boxesCollected` resets per level.
- Check `boardSizeForLevel(level)=min(level+3,12)` and `boxesNeededForLevel(level)=(level==0?1:level+2)` against D7 values; drive captures through multiple levels and assert the board, box-count, and level advance correctly.

### CP3 — Speed ramp (per brief D8)
- `tick = round(400 / 1.10^floor(level/4))`; 400 ms base; +10% every 4 levels.
- Check `tickForLevel` at LVL0-3 = 400, LVL4-7 = 364, LVL8-11 = 331, LVL12 = 301, LVL16 = 273; confirm the live timer is 400 ms at level 0 and changes on level advance.

## Explicitly OUT of scope (do NOT require)
- Start screen, game-over-with-R-restart (these are Section 3 / checkpoint 4, **not yet built**).
- Pause, level+score HUD, localStorage high score, rocket-SVG head (remaining Section 3 items, deferred).
- Sound (O3) — out of scope, pending Owner/Director approval.

## Result format
Report to Q as `_handoffs/019-verification-report-from-Watson.md` with pass/fail per checkpoint and per check, plus the live-serving confirmation and the `presubmit.sh` exit code. Then report to me.
