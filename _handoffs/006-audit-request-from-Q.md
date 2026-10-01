# Audit Request 006 — Section 1 (from Q)

Project: RocketFreight
Auditor: Bob (Administrative & Functional)
Request: Audit **Section 1 only** (Core loop) — verified by Watson (report `_handoffs/005-verification-report-from-Watson.md`).
Status: Section 1 is verified. Your job is an independent audit from the Administrative & Functional perspective. Sections 2 and 3 are NOT built and are out of scope for you.

## Your perspective
You are the legitimate user / employee who is supposed to be able to run and use this product in day-to-day operation. Test both sides of your principle:
- **Under-Access:** Can a legitimate user get to everything they need and actually complete the intended workflow end to end (serve the page, play the core loop, reach GAME OVER)?
- **Over-Access / correctness:** Does the product do anything outside the approved spec, expose functionality it shouldn't, or fail to behave correctly in the defined operational flows?

## How to run the product (localhost ONLY)
1. From the project root, run: `bash scripts/run.sh` (this runs `python -m http.server 8000 --bind 127.0.0.1`).
2. Open `http://localhost:8000/` in a browser.
3. Test accounts: **NONE / NO CREDENTIALS required.** This is a single-player browser canvas game with no login, no admin panel, no server state. Do not use real credentials; there are none.
4. You may re-run `bash scripts/presubmit.sh` to confirm the checks still pass.

## What to audit — verified Section 1 (core loop)
Audit the product's functional/administrative behavior against the approved brief. Work the full workflow (serve → load → play → crash → reload) and confirm the verified items actually hold in a real session:
- 3x3 training board renders; ship bottom-left (col 0 row 2); one box fixed at col 2 row 1. Background #0b0b0d.
- Arrow/WASD move the ship one cell per 250 ms tick; a held key does not teleport; a 180-degree reversal input is ignored.
- Fire trail follows the head; length = 1 + boxes captured; collecting the fixed box grows the trail by exactly 1 (box respawns at the same fixed cell); trail never shrinks.
- Moving into a wall or the own trail stops the loop and shows a GAME OVER overlay with the final score.
- Head #ffd11a with a facing notch; trail gradient #ff7a00 -> #c4dff9d per index; box #4dff9d; faint grid lines allowed.
- No external deps/network; no framework or bundler.
- After GAME OVER the page must be **reloaded** to replay (no in-page R restart exists — confirm nothing unexpected appears).

## Explicitly OUT of scope — do NOT require
Random box spawning, level advancement, speed ramp, start screen, pause, R restart, HUD, high score, rocket-SVG head. (Sections 2 and 3; after GAME OVER the page must be reloaded to replay.)

## Reference documents
- Approved brief: `_handoffs/000-project-brief-from-Q.md`
- Section 1 verification report (Watson, 2026-09-30): `_handoffs/005-verification-report-from-Watson.md`
- Build report (context): `_handoffs/002-build-report-from-Codie.md`

## Result format
Report to Q as a handoff: `_handoffs/006-audit-report-from-Bob.md`. For each item, state pass/fail (or N/A) with the evidence you observed (what you did, what happened). Note any under-access or over-access finding with reproduction steps. If the page will not serve, state the exact error from `bash scripts/run.sh`. Then tell Q the report is ready.
