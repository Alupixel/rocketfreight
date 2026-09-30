# Verification Request 004 (from Q)

Project: RocketFreight
Request: Build Request 001, Section 1 (Core loop) — APPROVED
Status: Codie reports the build complete and committed. Please verify.

## Work to verify
Build report: `_handoffs/002-build-report-from-Codie.md` (work commit `72b678c`, handoff commit `18f35b5`).
Artifacts: `index.html` (Canvas + vanilla JS/CSS) and `scripts/{bootstrap.sh, run.sh, presubmit.sh}`.

## How to run (Codie could not confirm the server actually serves — confirm this)
1. `bash scripts/run.sh` (cd to project root, then `python -m http.server 8000 --bind 127.0.0.1`), or directly `python -m http.server 8000 --bind 127.0.0.1` from the project root.
2. Open `http://127.0.0.1:8000/` (or `localhost:8000`) in a browser.
3. `bash scripts/presubmit.sh` (Codie reports all 7 checks PASS, exit 0 — re-run to confirm).

## Verify against the Done-when list (Build Request 001)
- 3x3 training board renders; ship bottom-left (col 0 row 2); one box fixed at col 2 row 1. Background `#0b0b0d`.
- Arrow/WASD move the ship one cell per 250 ms tick; held key does not teleport; 180-degree reversal input is ignored.
- Fire trail follows the head; length = 1 + boxes captured; collecting the fixed box grows the trail by exactly 1 (box respawns at the same fixed cell); trail never shrinks.
- Moving into a wall or the own trail stops the loop and shows a GAME OVER overlay with the final score.
- Head `#ffd11a` with a facing notch; trail gradient `#ff7a00` -> `#c4dff9d` per index; box `#4dff9d`; faint grid lines allowed.
- No external deps/network; no framework or bundler.

## Explicitly OUT of scope — do not require
Random box spawning, level advancement, speed ramp, start screen, pause, R restart, HUD, high score, rocket-SVG head (Sections 2 and 3). After GAME OVER the page must be reloaded to replay.

## Codie's self-tests (reported, not my own)
- Headless logic test: 28/28 PASS (start pos, 250 ms tick, no move before first key, trail follows head, reversal ignored, box capture + respawn, wall & trail crashes, preventDefault).
- presubmit.sh: all checks PASS, exit 0; negative test (broken index.html) correctly fails with exit 1.
- Open items Codie could not confirm: (a) run.sh actually serves the page (curl probe was permission-denied in Codie's env); (b) bootstrap.sh exit 0. Both are yours to confirm.

## Assumptions to sanity-check against the approved brief (Codie flags them; brief text supports 1-3)
1. Initial trail cell stacked under the head (length 1 at start).
2. Ship waits for the first key (brief sets no initial direction).
3. Moving into the current tail cell is a crash — this is the literal reading of BR001 steps 11 and 16 ("the ship may not enter a cell already occupied by its own trail"; "the move into any existing trail cell is a crash"). Note: classic Snake often allows chasing the tail; BR001's literal text forbids it, so Codie followed the brief.
If any of these deviate from what you intended, tell me and I'll route a correction.

## Scope note
`RocketFreight - Rocket.svg` and `RocketFreight - Rocket.pdf` remain untracked and are deliberately NOT part of this build (per `_handoffs/003-decision-on-untracked-assets-from-Q.md`; the SVG is a Section 3 asset).

## Result format
Report to Q as a verification report handoff (e.g. `_handoffs/005-verification-report-from-Watson.md`) with pass/fail per Done-when item and the live-serving confirmation. Then report to me.
