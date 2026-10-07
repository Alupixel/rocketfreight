# Verification Request 066 (from Q) — Section 4 CP1

**Project:** RocketFreight
**Checkpoint under test:** 4.1 CP1 — 60 fps `requestAnimationFrame` render loop + smooth head glide (brief item 4, line ~94–97; build request 063 "CP1" section)
**Built by / commit:** Codie, `b9c18c6` (pre-build HEAD `8d49e5a`; `index.html` only, +44/−3)
**Verified by:** **WatsonOP**, Herdr pane w3:p3 — per Owner/Director directive (decision 065). NOT regular Watson.
**Date:** 2026-10-07

## Read first (all in Build-Projects/RocketFreight/)
- `_handoffs/000-project-brief-from-Q.md` — item 4, CP1 done-when
- `_handoffs/063-build-request-from-Q.md` — CP1 section + hard constraints (logic may not change; only the draw path may)
- `_handoffs/064-build-report-from-Codie.md` — what changed (lines cited at b9c18c6), evidence, live steps to try
- `_handoffs/064-cp1-test-harness-from-Codie.js` — his harness: run from project root, `node _handoffs/064-cp1-test-harness-from-Codie.js index.html` (claims PASS=32 FAIL=0)
- `_handoffs/065-decision-from-Q.md` — accepted known limitation and routing note

## Hard gate scope
This verification covers **CP1 only**. Do not test or comment on anything beyond it. The Part-A gate stands: Codie may start CP2 only after you report VERIFIED with zero regressions and Q confirms.

## Checklist (report each with PASS/FAIL + evidence)

**V1 — Smooth glide on a rAF loop.** The ship glides continuously between cell centers instead of jumping one cell per interval tick; there is a 60 fps rAF loop layered over the unchanged `setInterval(tick, ...)` cadence. (Their harness sections L/G cover this; add your own visual check if possible.)

**V2 — Grid logic byte-identical pre/post (the core principle).**
- Re-run the full equivalence test: side-by-side run of `git show 8d49e5a:index.html` vs current `index.html` under the same seeded player (their E1 technique: 200 seeds × 80,000 random inputs covering arrows/WASD/ticks/P-Space/R/box-seeking). After every step, assert identical `state` JSON, live interval periods, timer flag, all overlay states, and HUD text/visibility.
- Textually confirm untouched functions are character-for-character unchanged from pre-build: `tickForLevel`, `boardSizeForLevel`, `boxesNeededForLevel`, `isOnBoard`, `isTrailCell`, `spawnBox`, `advanceLevel`, `onKeyDown`, `crash`, `updateHUD`, `freshState`.
- Confirm `tick()` differs by exactly its one added `startGlide(state.head, tickForLevel(state.level));` line and nothing else (E3/E4 claim).
- Count `setInterval(tick, tickForLevel(state.level))` sites: must match the pre-build count exactly.
- Speed ramp spot-check: LVL4 runs at 364 ms (T5; cross-check with 051-harness P10 if handy).

**V3 — Center-exactness.** At every cell-center moment the rendered head equals `col*size+size/2, row*size+size/2` on both axes (not approximate). Only between centers may rendering differ from the logical cell, by no more than one tick of lag.

**V4 — Edge behaviors.** Pause freezes a mid-glide rocket (finishes after resume); restart carries no glide (`glide.progress = 1` in `newGame()`); a long hidden-tab gap clamps to center without overshoot or state change (thousands of frames alter no state, start no timers).

**V5 — Gate check.** `bash scripts/presubmit.sh` exits 0.

**V6 — No regression on previously verified behavior (Sections 1–3).** Movement/collision, reversal-ignore, trail length = score-based growth, box spawn never on head/trail, level progression & boards, crash/restart with final score + R, pause/resume, HUD level+score, localStorage high-score persistence, SVG rocket head rotation mapping up/right/down/left = 0/90/180/270°, sound boop on pickup / double boop on level-up, ready beat + first-press safety, PAUSED indicator. Live-check what your tools allow; mark anything you cannot run as UNTESTED (do not assume pass).

### Live steps worth trying if you have browser access (from Codie's report)
1. Open the game, press Right: ship glides smoothly rather than jumping per tick.
2. Watch at LVL0 and a later level: rocket comes to rest exactly centered in each cell; no drift or overshoot.
3. Press P mid-glide: rocket freezes in place; press P again: it finishes the glide and continues.
4. Crash into a wall: rocket stops centered in its last cell; nothing pokes into/outside the board.
5. Press R after crash: rocket starts bottom-left of a fresh 3×3 with no leftover glide.
6. Collect a box: expect the "box disappears when the logic captures" behavior — this is ACCEPTED as-is (decision 065), not a finding.

## Explicit non-failures (do NOT file these as findings)
- Box disappears visually at capture tick (accepted limitation, decision 065).
- Line-number nitpick in request 063 (no impact; function names used correctly).

## Server discipline (hard)
You may start the server via `bash scripts/run.sh` only if needed for checks. **STOP IT BEFORE ENDING THIS TURN** and confirm port 8000 is free (`curl -s --max-time 2 http://127.0.0.1:8000/` must return connection refused / 000). Never leave it running. Nothing else on disk should be touched — read-only verification plus your report file.

## Output
Write your report to `_handoffs/067-verification-report-from-WatsonOP.md` with:
- Status line: **VERIFIED** or **FAILED**, and zero-regressions yes/no.
- Per-item V1–V6 result with evidence (harness output, diff excerpts, screenshots/artifacts if you have them).
- Live steps attempted vs UNTESTED, explicit and separate.
Commit that one file separately ("Record verification 067" style), never mixed into any code change.
Then message Q: `[From WatsonOP] VERIFICATION REPORT: read Build-Projects/RocketFreight/_handoffs/067-verification-report-from-WatsonOP.md`
