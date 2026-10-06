# Verification Request 061 (from Q) — CP-A + CP-B, Webster's BG2 fixes (from request 059)
**Project:** RocketFreight
**Date:** 2026-10-05
**Status:** READY TO VERIFY
**Verification:** Watson (alongside)
**Type:** Verification ONLY — no new build is requested in this request.

## Purpose
Webster completed both approved fixes from Build Request 059 (Audit Assessment 058, Mary 056 findings 3.9/D6 and 3.4/D9) in commit `a9db737` ("CP-A/CP-B: show start-screen goal/controls and a PAUSED HUD indicator"), report `060-build-report-from-Webster.md`.
Only `index.html` was changed (6 insertions, 1 deletion). Verify BOTH checkpoints live against the CURRENT HEAD `a9db737`, and confirm no regression on the verified D1–D14 mechanics.

## Current state (confirmed by Q at HEAD)
- `index.html` at HEAD `a9db737`:
  - lines 83–87: start screen now shows goal "Collect the glowing boxes to grow your trail" (L84) and controls "Arrows/WASD to move · P to pause · R to restart after game over" (L86); original "Press an arrow key or W/A/S/D to begin" (L85) unchanged.
  - `updateHUD()` (L411–416) now writes `"PAUSED"` when `state.paused`, else the level/score text.
  - the P/Space handler (L336–347) now calls `updateHUD();` (L345) before `draw();`, so the HUD repaints immediately on pause/resume.
- `bash scripts/presubmit.sh` was run by Webster (report 060) — all 7 checks pass. Re-run it.
- `scripts/server.py` serves only `index.html` on `127.0.0.1:8000` (allowlist confirmed by Kizer 057).

## How to run
1. `bash scripts/run.sh` (serves `index.html` on `127.0.0.1:8000` via `scripts/server.py`).
2. Open `http://127.0.0.1:8000/` in a browser, and/or drive the logic headless (extract `<script>`, drive `state.queued` + `tick()`).
3. `bash scripts/presubmit.sh` — confirm exit 0.

## Checkpoints to verify (live, against HEAD)

### CP-A — Start screen learnability (D6)
- The start screen clearly shows:
  - the goal: collect the glowing boxes to grow the trail.
  - the controls: arrows/WASD to move, P to pause, R to restart after game over.
- The original "Press an arrow key or W/A/S/D to begin" line is unchanged, and the first-keypress
  start trigger still works (beginning play hides the start screen).
- Minimal: no restructure of the start-screen markup beyond the added sibling text.

### CP-B — Visible "PAUSED" indicator (D9)
- While paused, the HUD shows a clear "PAUSED" label **immediately** (not lagged to the next tick).
- Unpausing clears "PAUSED" immediately and restores the `LVL … · Score: …` text immediately.
- Pausing still freezes the head and the score (verified behavior unchanged).
- The P/Space handler still only toggles pause mid-play (`state.over || state.waiting` guard
  untouched); the D2 reversal rule (`next === OPPOSITE[state.direction]`) is untouched; the timer
  start/stop on toggle is untouched.

## Explicitly OUT of scope (do NOT require)
- 050 HUD Best/label spacing at 10–12×12 (deferred; not part of this fix).
- 052 "Paused" label *legibility* beyond the required visible "PAUSED" label.
- The optional query-string harden (Kizer 057 LOW-PRIORITY) — skip.
- Sound (O3) — out of scope.
- Anything in `scripts/` or the server allowlist (do NOT touch).

## Regressions to re-confirm (D1–D14)
Movement (D1/D4), reversal ignore (D4), trail = score+1 (D3), box spawn never on head/trail/off-board (D2),
level-up formulas (D5), crash (D8), R-restart (D10/D12), start trigger (D7), best-score persistence (D13),
rocket-SVG head (D14), canvas draw.

## Result format
Report to Q as `_handoffs/062-verification-report-from-Watson.md` with pass/fail per checkpoint (CP-A,
CP-B) and per check, plus the live-serving confirmation and the `presubmit.sh` exit code.
If you run the game server to check, STOP IT THE SAME TURN AND CONFIRM THE PORT IS FREE; never leave one
running, and if you cannot converge stop and report rather than retrying in a loop.
