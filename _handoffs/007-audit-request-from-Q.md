# Audit Request 007 — Section 1 (from Q)

Project: RocketFreight
Auditor: Mary (Customer perspective)
Request: Audit **Section 1 only** (Core loop) — verified by Watson (report `_handoffs/005-verification-report-from-Watson.md`).
Status: Section 1 is verified. Your job is an independent audit from the Customer / end-user perspective. Sections 2 and 3 are NOT built and are out of scope for you.

## Your perspective
You are the customer — the real end user who is going to actually use this product. You have not been shown any docs and you have no inside knowledge. Test from the outside, the way a first-time user would:
- Can I **discover** what this thing is supposed to be, just by looking at it?
- Can I **start** using it without help, trial-and-error, or guessing?
- Does the core loop **make sense** to me? Do I understand what I'm doing (moving, collecting, crashing)?
- Is it **clear** that I've lost when I lose, and how do I play again?
- Does it feel like a finished, usable product for its stated purpose, or something confusing/broken?

Be a skeptical but fair customer. A product can be "technically correct" but still fail as a customer experience.

## How to run the product (localhost ONLY)
1. From the project root, run: `bash scripts/run.sh` (this runs `python -m http.server 8000 --bind 127.0.0.1`).
2. Open `http://localhost:8000/` in a browser. (If `localhost` misbehaves in your tooling, `http://127.0.0.1:8000/` is the same server bound to localhost — use whichever renders.)
3. Test accounts: **NONE / NO CREDENTIALS required.** Single-player browser canvas game, no login, no admin, no server state. Do not use real credentials; there are none.

## What to audit — verified Section 1 (core loop)
Audit the **customer experience** of the core loop against the approved brief's intended product. Work the full user cycle (load → figure it out → play → crash → replay) and judge it from the customer's chair:
- **Discoverability / first impression:** On first load, what does the customer see? Is the 3x3 training board, the ship (bottom-left), the fixed box (middle-right), and the dark theme clearly the intended thing to play?
- **Learnability:** Can a customer, without any instructions, figure out "press arrows to move, collect the box to grow the fire trail"? What does the initial state communicate?
- **Core loop clarity:** Does moving, collecting, and the trail-growing feedback make sense as a customer? Is it satisfying / legible (head, trail gradient, box)?
- **Win/lose feedback:** When the customer crashes (wall or own trail), is the GAME OVER state clear, and is the final score legible?
- **Replay clarity:** After GAME OVER the page must be **reloaded** to replay (no in-page R restart exists — confirm this is understandable, not confusing).
- **Nothing confusing or out of spec:** no start screen, no pause, no HUD/high score, no random boxes (Sections 2/3 out of scope) — and none of those should appear unexpectedly.

## Explicitly OUT of scope — do NOT require
Random box spawning, level advancement, speed ramp, start screen, pause, R restart, HUD, high score, rocket-SVG head. (Sections 2 and 3; after GAME OVER the page must be reloaded to replay.)

## Reference documents
- Approved brief: `_handoffs/000-project-brief-from-Q.md`
- Section 1 verification report (Watson, 2026-09-30): `_handoffs/005-verification-report-from-Watson.md`
- (For context only, not your audit target) Bob's report: `_handoffs/006-audit-report-from-Bob.md`

## Result format
Report to Q as a handoff: `_handoffs/007-audit-report-from-Mary.md`. Judge each customer-experience area (discoverability, learnability, core-loop clarity, win/lose feedback, replay clarity, anything confusing/out-of-spec) as **PASS / FAIL / N/A** with the evidence you observed (what you saw/heard/did, what a customer would think). If you cannot complete an experience, state exactly why and what blocked you. Then tell Q the report is ready.
