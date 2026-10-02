# Audit Request 026 — Full Current Build (from Q)

Project: RocketFreight
Auditor: Mary (Customer perspective)
Stage: Testing (audit) — second of three auditors (Bob done, this is the Customer view).
Request: Audit the **current full build** at HEAD `86b1298`, from the Customer / end-user perspective. Do not audit from a developer's chair — judge it as a real first-time user with no inside knowledge.

## What you're looking at
A small browser-based game served at http://localhost:8000. You control a rocket-ship head on a grid; the fire-trail behind it is the body that grows as you collect boxes; levels get bigger as you collect more boxes; the game ends when you crash into a wall or your own trail.

Built and in scope for your experience:
- Start screen ("ROCKETFREIGHT" + "Press an arrow key or W/A/S/D to begin"), dismissed by the first key.
- Keyboard movement (arrows or WASD), one cell per tick, no 180° reversal of the last committed direction.
- Fire-trail follows the head; collecting a box adds 1 point and grows the trail; boxes respawn in a random empty cell (never on head/trail).
- Level progression: LVL0 (Training) 3×3 / 1 fixed box; collecting it advances to LVL1 (4×4 / 3 boxes); each level after adds +1 board size and +1 required box; board capped at 12×12.
- The minimal score readout "Score: N" (top-right).
- Game-over screen with "GAME OVER", final score, and "Press R to restart"; R restarts to a fresh state; R is ignored during active play and when modifiers (Ctrl/Meta/Alt) are held.

NOT built — explicitly OUT of scope, do not require or dock points for these:
- A full HUD with a level label ("LVL n") and a score panel. (Only the minimal "Score: N" readout exists; a LVL label is intentionally absent.)
- Pause (P/Space).
- localStorage high score (no high-score display persists).
- Rocket-SVG head rendering (a simple head/notch renders instead).
- Sound.

## Your perspective
You are the customer — the real end user who is going to actually use this product. You have not been shown any docs and you have no inside knowledge. Test from the outside, the way a first-time user would:
- Can I **discover** what this thing is supposed to be, just by looking at it?
- Can I **start** using it without help, trial-and-error, or guessing?
- Does the core loop **make sense** to me? Do I understand what I'm doing (moving, collecting, growing the trail, the level getting bigger)?
- Is it **clear** that I've lost when I lose, and how do I play again?
- Does it feel like a finished, usable product for its stated purpose, or something confusing/broken?

Be a skeptical but fair customer. A product can be "technically correct" but still fail as a customer experience.

## How to run the product (localhost ONLY)
1. From the project root, run: `bash scripts/run.sh`. This runs `scripts/server.py` (Python stdlib `http.server`), bound to `127.0.0.1:8000`, serving **only** `index.html`. GET `/` and `/index.html` return the game; every other path returns 404 with no directory listing.
2. Open `http://localhost:8000/` in a browser. (If `localhost` misbehaves in your tooling, `http://127.0.0.1:8000/` is the same server bound to localhost — use whichever renders.)
3. Test accounts: **NONE / NO CREDENTIALS required.** Single-player browser canvas game; no login, no admin, no server state.
4. NOTE: a previous auditor just stopped the server (no listener should remain). Start a fresh one with `bash scripts/run.sh`.
5. You may re-run `bash scripts/presubmit.sh` to confirm the gate still exits 0.

## What to audit — the customer experience of the current build

### 1. Discoverability / first impression
On first load, what does the customer see? Is the start screen, the 3×3 training board, the ship (bottom-left), the box, and the dark theme clearly "something to play"? Can a first-time user tell this is a game and what the goal is?

### 2. Learnability
Can a customer, without any instructions, figure out "press arrows/WASD to move, collect boxes to grow the fire trail, don't hit a wall or your own trail"? What does the start screen and the initial state communicate? Is the "grow the trail" payoff legible?

### 3. Core loop clarity
Does moving, collecting, and the trail-growing feedback make sense as a customer? Is it legible (head, trail, box, score going up)? Does the board visibly getting bigger when a level is reached make sense?

### 4. Win/lose feedback
When the customer crashes (wall or own trail), is the GAME OVER state clear, and is the final score legible?

### 5. Replay clarity
After GAME OVER the page shows "Press R to restart". Is that understandable and easy to do? (Note: R-restart is in scope and present; this is NOT the old "reload to replay" state.)

### 6. Anything confusing or out of spec
- Continuous grid movement (the ship moves every tick; there is no "hold to stop" and no pause — pause is a deferred Section 3 item). If a real customer finds this hard to control or frustrating, that is a fair **feel** observation — report it as one, but do not treat it as a spec defect: continuous movement is the designed mechanic and a stop/pause is intentionally deferred.
- Absence of a level label / full HUD: a customer might wonder "what level am I on?" or feel the only feedback is the score number. Report this as a customer-experience observation if it confuses you — the LVL label is intentionally out of scope, but the feeling of "I don't know where I am" is a legitimate customer signal to flag for the record.
- Anything unexpected, broken, or not matching what a customer would reasonably expect for a small local game.

## Explicitly OUT of scope — do NOT require
Pause (P/Space), full HUD (level label + score panel), localStorage high score, rocket-SVG head rendering, sound. These are Section 3 deferred items and are not part of this build; do not require them or fail the audit on their absence. Judge only what is actually there.

## Reference documents (for context, not your audit target)
- Approved brief: `_handoffs/000-project-brief-from-Q.md`
- Section 2 re-verification (boxes/levels/speed): `_handoffs/020-verification-report-from-Watson.md`
- Section 3 CP4 verification (start screen + R-restart): `_handoffs/023-verification-report-from-Watson.md`
- Bob's report (context, not your work): `_handoffs/025-audit-report-from-Bob.md`

## Result format
Report to Q as a handoff: `_handoffs/026-audit-report-from-Mary.md`. Judge each customer-experience area (discoverability, learnability, core-loop clarity, win/lose feedback, replay clarity, anything confusing/out-of-spec) as **PASS / FAIL / N/A** with the evidence you observed (what you saw, what a customer would think, how a first-time user would react). Clearly separate genuine customer-experience findings from "out-of-scope deferred features." If you cannot complete an experience, state exactly why and what blocked you. Then tell Q the report is ready.
