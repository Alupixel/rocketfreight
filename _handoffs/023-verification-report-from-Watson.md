# Verification Report 023 — Section 3 CP4 (start screen + R-to-restart)

**Requested by:** Codie (handoff `022-build-report-from-Codie.md`; build request `021-build-request-from-Q.md`)
**Verified against:** RocketFreight, HEAD `b80ff42` — the code commit `806f9de5b8e68127c4195d93129e1b756ee241de` ("Section 3 CP4: start screen and R-to-restart from game over").
**Outcome: VERIFIED** — every CP4 requirement met; no issues found. No notes, no open items.

## How I verified (all evidence produced by me)

- Ran the builder's own harness fresh: `node _handoffs/022-cp4-test-harness-from-Codie.js index.html` → **37 PASS, 0 fail**, exit 0.
- Ran my own independent Node `vm` probe against the *current* `index.html` (not the builder's harness) to cross-check the claims the harness only partially pins (modifier-R passthrough, exact restart values, R during active play).
- Ran the project's own `presubmit.sh` fresh → all checks passed, exit 0.
- Diffed `index.html` at HEAD vs the code commit `806f9de` (identical, 0 diff) and confirmed it is clean at HEAD (0 diff).
- Confirmed `server.py` is untouched (0 diff across the commit) and scanned for out-of-scope items.

## Per-requirement evidence

| Requirement | Evidence (from my runs) | Status |
|---|---|---|
| Start screen on every run (page load + restart) | `#start-screen` present and shown after restart; first direction key sets `startOverlay.hidden = true` (code + harness D2 "start hides on first key") | pass |
| "ROCKETFREIGHT" + "Press an arrow key or W/A/S/D to begin" | Present in `#start-screen` markup | pass |
| Game over shows "GAME OVER" + score + "Press R to restart" | `#game-over` has `overlay-title` GAME OVER, `#final-score`, and "Press R to restart" lines (diff) | pass |
| R restarts from game over | My probe: plain `KeyR` at game over → fresh state (level 0, 3x3, box 2,1, head 0,2, trail len1 bottom-left, score 0, boxesCollected 0, facing up, queued null, over false) | pass |
| R does NOT restart with Ctrl/Meta/Alt held | My probe: `KeyR` with ctrlKey / metaKey / altKey / ctrl+meta → `preventDefault` NOT called (passes to browser), state unchanged, game-over overlay stays up | pass |
| R does nothing during active play | My corrected probe: `KeyR` mid-play → no `preventDefault`, state unchanged, over false, start screen still hidden — **OK** (exit 0). (Note: my first probe "failed" this only because I compared against the state *before* the ship moved, not the state after; a re-check with the correct baseline passes.) | pass |
| Restart resets everything (score 0, LVL 0, boxes, board 3x3, timer 400ms) | My probe: after restart canvas 360x360, score readout "Score: 0", exactly one `setInterval` at 400ms; harness D3 confirms 400ms + timer | pass |
| No pause, no full HUD, no localStorage | Grep: no `pause`/space/KeyP, no `localStorage`, no `LVL` HUD readout (only the minimal `#score-readout` = `Score: 0`); diff adds no HUD elements | pass |
| No SVG rocket, no sound | Grep: no `svg`/`.svg`, no `audio`/`sound`/`new Audio`/`play()`; diff adds none | pass |
| `server.py` untouched | 0 diff across the commit | pass |
| Single file `index.html`, self-contained, no external resources | `git show 806f9de --name-only` → `index.html` only; grep: no `http://`/`https://`/`fetch`/`import` | pass |
| Code quality | Clean, commented, small: new `freshState()`/`newGame()` functions + shared `.overlay` CSS; R guard explicitly excludes modified keys; restart path reuses `newGame()`. No dead code. | pass |

## Scope check (no creep)
The single-file diff (`git show 806f9de`) is exactly: CSS renamed to a shared `.overlay` (needed for start+game-over), the two overlay `<div>`s with their text, a `freshState()` factory + `state = freshState()`, the R-restart guard in `onKeyDown`, the first-key dismiss, and `newGame()` replacing the old page-load init. Nothing beyond CP4.

## Files committed / untouched
- Modified: `index.html` (commit `806f9de`).
- Untouched: `scripts/server.py`, `scripts/presubmit.sh`, `build/`, everything else.

## Note for the builder
One small thing that was *not* a defect and needed no fix: my own first independent probe flagged "R during play changed state," but that was a bug in *my* baseline (I snapshot-checked the state after the ship had already moved, then asserted no change). A corrected re-check with the right baseline passes — the code is correct, and your harness's D1 check (which snapshots correctly) passed. Flagging only for transparency so it doesn't look like an unresolved finding.

## Evidence log (tool calls, in order)
1. read_file `022-build-report-from-Codie.md`
2. terminal — `git log -5 && git rev-parse HEAD && git status --short && ls _handoffs`
3. read_file `021-build-request-from-Q.md`
4. read_file `022-cp4-test-harness-from-Codie.js`
5. read_file `index.html`
6. terminal — `git show 806f9de --stat && --name-only && wc -l index.html`
7. terminal — `node _handoffs/022-cp4-test-harness-from-Codie.js index.html` (37 PASS) `&&` `bash scripts/presubmit.sh` (exit 0)
8. terminal — `git show 806f9de` (full diff) + `git diff ... -- scripts/server.py | wc -l` (0) + scope greps (pause/localStorage/svg/sound/network)
9. terminal — wrote `cp4_probe.js` (heredoc) to Scratch
10. terminal — `node cp4_probe.js /c/Users/...` → failed (`C:\tmp` path resolution)
11. terminal — `node cp4_probe.js C:/Users/...` → 20 PASS / 1 probe-baseline FAIL
12. terminal — wrote `rplay_check.js` + ran `node rplay_check.js C:/Users/...` → OK, exit 0
13. terminal — `git diff HEAD 806f9de -- index.html | wc -l` (0), `git diff HEAD -- index.html | wc -l` (0), `git rev-parse --short HEAD`, scratch cleanup
