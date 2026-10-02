# Audit Request 024 — Full Current Build (from Q)

Project: RocketFreight
Auditor: Bob (Administrative & Functional)
Stage: Testing (audit) — re-audit of the current verified build.
Request: Audit the **current full build** at HEAD `86b1298`, from the Administrative & Functional perspective, covering the sections below. Do not audit as a fresh product — the sections are already verified by Watson and you are now checking the live, assembled product.

Status of the current build (verified by Watson):
- Section 1 — Core loop: verified (report 005) and previously audited (Section 1 audit closed by Decision 018; server now serves only index.html per report 017).
- Section 2 — Boxes, levels, speed: checkpoints 1–3 re-verified at current HEAD `700576e` (report 020).
- Section 3 — CP4 only: start screen + R-to-restart, verified (report 023).
- Section 3 CP1–3 (pause, HUD level+score, localStorage high score, rocket-SVG head): NOT built. Out of scope for this audit — do not require them.
- Sound (O3): NOT built; pending Owner/Director approval; out of scope.

## Your perspective
You are the legitimate user / employee who is supposed to be able to run and use this product in day-to-day operation. Test both sides of your principle:
- **Under-Access:** Can a legitimate user get to everything they need and actually complete the intended workflow end to end (serve the page, start from the start screen, play the full loop through levels, crash, and restart with R)?
- **Over-Access / correctness:** Does the product do anything outside the approved spec, expose functionality it shouldn't, or fail to behave correctly in the defined operational flows?

## How to run the product (localhost ONLY)
1. From the project root, run: `bash scripts/run.sh`. This runs `scripts/server.py` (Python stdlib `http.server`), bound to `127.0.0.1:8000`, serving **only** `index.html`. GET `/` and `/index.html` return the game; every other path returns 404 with no directory listing and no access to the project tree.
2. Open `http://localhost:8000/` in a browser.
3. Test accounts: **NONE / NO CREDENTIALS required.** Single-player browser canvas game; no login, no admin, no server state.
4. You may re-run `bash scripts/presubmit.sh` to confirm the gate still exits 0.
5. NOTE: I do not run servers. If a server is already running on 8000, stop it and start a fresh one with `bash scripts/run.sh` so your audit is against the current HEAD.

## What to audit — the assembled current build

### Section 1 (core loop) — re-confirm live
- 3×3 training board renders; ship bottom-left; one fixed box (middle of right column); background #0b0b0d.
- Arrow/WASD move the ship one cell per tick; a held key does not teleport; a 180-degree reversal input is ignored.
- Fire trail follows the head; length = 1 + boxes captured so far; collecting the fixed box grows the trail by exactly 1 (box respawns at the same fixed cell); trail never shrinks.
- Moving into a wall or own trail stops the loop and shows the GAME OVER overlay with the final score.
- Head #ffd11a with a facing notch; trail gradient #ff7a00 → #c40000; box #4dff9d; faint grid lines allowed.
- No external deps/network; no framework or bundler.

### Section 2 (boxes, levels, speed) — re-confirm live
- Boxes respawn in random empty cells, never on the ship head, trail, or the same cell twice.
- Level 0 (Training) 3×3 / 1 box; LVL1 4×4 / 3 boxes; each level after: +1 board size and +1 required box; board capped at 12×12.
- Box total reached advances the level with a bigger board; `boxesCollected` resets to 0 each level-up while score and trail carry over.
- Speed ramp: base tick 400 ms, +10% every 4 levels — LVL0–3 = 400 ms, LVL4–7 = 364 ms, LVL8–11 = 331 ms, LVL12–15 = 301 ms, LVL16–19 = 273 ms, LVL20 = 248 ms.
- The minimal score readout "Score: N" is present and increments correctly. (A full LVL+score HUD is a Section 3 item — out of scope; judge only the readout that exists.)

### Section 3 — CP4 (start screen + R-restart) — verify live
- The page opens on a start screen: "ROCKETFREIGHT" + "Press an arrow key or W/A/S/D to begin". First direction key dismisses it and begins play.
- A crash shows "GAME OVER" + final score + "Press R to restart".
- R restarts from game over to a fresh state (score 0, LVL 0, 3×3, box at 2,1, ship bottom-left, trail length 1).
- R does NOT restart while Ctrl/Meta/Alt are held.
- R does nothing during active play.
- Restart resets everything (score 0, board 3×3, one fixed box, 400 ms timer).

### Server behavior (D15) — confirm live
- `scripts/run.sh` binds 127.0.0.1:8000 only (no all-interfaces listener).
- GET / and /index.html → 200 with the game page.
- GET /_handoffs/, /scripts/, /scripts/run.sh, /.git, /.git/config → all 404; no directory listing; no project-tree exposure.
- (The single-file serving was verified in report 017; re-confirm it still holds at current HEAD.)

## Explicitly OUT of scope — do NOT require
Pause (P/Space), full HUD (level label + score panel), localStorage high score, rocket-SVG head rendering, sound. (Section 3 deferred items + O3; the minimal score readout and the start/game-over screens ARE in scope because they are built and part of the current verified build.)

## Reference documents
- Approved brief: `_handoffs/000-project-brief-from-Q.md` (decisions D1–D15; note D8 tick formula, D15 serving)
- Section 1 verification: `_handoffs/005-verification-report-from-Watson.md`
- Section 2 re-verification: `_handoffs/020-verification-report-from-Watson.md`
- Section 3 CP4 verification: `_handoffs/023-verification-report-from-Watson.md`
- Section 1 audit outcome + server decision (bind/listening): `_handoffs/011-audit-assessment-from-Q.md`, `_handoffs/018-decision-from-Q.md`, `_handoffs/017-verification-report-from-Watson.md`
- Section 3 CP4 build request (scope reference): `_handoffs/021-build-request-from-Q.md`

## Result format
Report to Q as a handoff: `_handoffs/024-audit-report-from-Bob.md`. For each item, state pass/fail (or N/A) with the evidence you observed (what you did, what happened). Note any under-access or over-access finding with reproduction steps. If the page will not serve, state the exact error from `bash scripts/run.sh`. Then tell Q the report is ready.
