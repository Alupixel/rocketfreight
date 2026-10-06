# Audit Request 056 — Full Verified Build, Customer View (from Q)

**Project:** RocketFreight
**Auditor:** Mary (Customer perspective)
**Stage:** Testing (audit) — second of three auditors. Bob (Administrative & Functional) is DONE — his report is `_handoffs/055-audit-report-from-Bob.md` and you do NOT need to redo it; use it only as context if useful. You are the second auditor in the order Bob → Mary → Kizer; Kizer's audit will run after you.
**Request:** Audit the **complete current build** at HEAD `087f6db` ("Section 3 handoffs through Bob's audit (055)") from the **Customer / end-user perspective**. All three sections are built and verified by Watson. Do not audit from a developer's chair — judge it as a real first-time user with no inside knowledge.

## What you're looking at
A single-file browser canvas game served locally at `http://127.0.0.1:8000`. You steer a rocket-ship head on a grid; the fire-trail behind it is the body that grows as you collect green boxes; the board grows and speeds up as you collect more boxes; the game ends when the head crashes into a wall or its own trail. It has a start screen, a pause (P/Space), a level + score HUD, a `localStorage` high score, a rocket-SVG head, and sound (a boop on box pickup, a double boop on level-up).

## Your perspective
You are the customer — the real end user who is going to actually use this product. You have not been shown any docs and have no inside knowledge. Test from the outside, the way a first-time user would:
- Can I **discover** what this thing is supposed to be, just by looking at it?
- Can I **start** using it without help, trial-and-error, or guessing?
- Does the core loop **make sense** to me? Do I understand what I'm doing (moving, collecting, growing the trail, the board growing)?
- Is it **clear** that I've lost when I lose, and how do I play again?
- Is the pause usable, and does the HUD tell me where I am?
- Does it feel like a finished, usable product for its stated purpose, or something confusing/broken?

Be a skeptical but fair customer. A product can be "technically correct" but still fail as a customer experience.

## How to run the product (localhost ONLY)
1. From the project root (`Build-Projects/RocketFreight`), start the product: `bash scripts/run.sh`. This runs a standard-library Python `http.server`, bound to `127.0.0.1:8000`, serving **only** `index.html` and `assets/rocket.svg`.
2. Open `http://127.0.0.1:8000/` in a browser (if `localhost` misbehaves in your tooling, `http://127.0.0.1:8000/` is the same server).
3. Test accounts: **NONE / NO CREDENTIALS required.** Single-player browser canvas game; no login, no admin, no server state. The only persisted state is a per-browser `localStorage` high score — it is read-only local state and leaves nothing behind.
4. You may re-run `bash scripts/presubmit.sh` to confirm the gate still exits 0.

### SERVER RULES (read carefully — required of every auditor in this audit)
- The port must be **free before you start** and **released before you finish**. Do NOT assume the server is already running.
- Start the server yourself with `bash scripts/run.sh` (run it in a background/subshell so it does not block you) ONLY if, in that same turn, you confirm the port is free (a connection to `http://127.0.0.1:8000/` is refused / nothing is listening).
- When you are done, **stop the server the same turn you are finished** (kill the process) and **confirm the port is free** (a follow-up connection is refused / nothing is listening) so the next auditor can start fresh.
- **Never leave the server running** at the end of your audit. If you cannot confirm it stopped, say so in your report.
- **If you cannot converge** on completing the audit (e.g. the page will not serve, a browser tool is unavailable, or the experience is impossible to drive in a reasonable time), **STOP and report exactly what blocked you** — do not keep retrying or looping. A clear "could not complete X, because Y, with this evidence" is a better result than an unbounded retry loop.

## What to audit — the customer experience of the current full build
Work the full user cycle: load → start screen → play → pause → crash → restart → replay. Judge each area as **PASS / FAIL / N/A** with the evidence you observed (what you saw/heard/did, and what a first-time customer would think or feel).

### 1. Discoverability / first impression
On first load, what does the customer see? Is the start screen, the 3×3 training board, the ship (bottom-left), the box, and the dark theme clearly "something to play"? Can a first-time user tell this is a game, and roughly what the goal is, without instructions?

### 2. Learnability
Can a customer, without any instructions, figure out "press arrows/WASD to move, collect boxes to grow the fire trail, don't hit a wall or your own trail, P to pause, R to restart"? What does the start-screen text and the initial state communicate? Is the "grow the trail" payoff legible?

### 3. Core loop clarity
Does moving, collecting, and the trail-growing feedback make sense as a customer? Is it legible (head, fire-trail gradient, green box, score going up)? Does the board visibly getting bigger and the game speeding up when a level is reached make sense?

### 4. Level-up / ready-beat
When a level is completed, does a clear "ready" beat appear (larger board visible, ship held still until a keypress) so the customer feels the level-up? Is the where-am-I / level label clear and legible on the board at the larger levels?

### 5. Pause
Can the customer pause (P or Space) mid-play and see a visible, legible "Paused" indication? Does pressing again resume? Does pausing on the start screen or game-over screen behave sensibly (ignored) rather than confusing them?

### 6. HUD & high score
Does the HUD show the current level and a live score? Is a best/high score shown (e.g. "Best") and is it legible — does it avoid colliding with the where-am-I label or the start-screen title? After a run, does the high score feel like it "sticks" (shown on reload)?

### 7. Win/lose feedback
When the customer crashes (wall or own trail), is the GAME OVER state clear, and is the final score legible? Is the game-over screen easy to read?

### 8. Replay clarity
After GAME OVER the page shows "Press R to restart". Is that understandable and easy to do? Does R return a fresh state (score 0, LVL 0, 3×3, one box, trail length 1)? Is R correctly ignored during active play?

### 9. Anything confusing or out of spec / feel observations
- The ship moves every tick (continuous movement, no pause-by-default); if a real customer finds the continuous motion hard to control or frustrating, that is a fair **feel** observation — report it, but do not treat it as a spec defect: continuous movement is the designed mechanic and pause (P/Space) is an available escape.
- Anything unexpected, broken, or not matching what a customer would reasonably expect for a small local game.
- If something is a genuine defect (wrong behavior, illegible, colliding, unreachable feature), mark it FAIL and give reproduction steps. If it is an out-of-scope deferred feature or a subjective feel, report it as an observation, not a FAIL.

## Explicitly OUT of scope — do NOT require
Touch/mobile controls; multiple players; a win screen (the game is endless and ends only by crash); any other project; Build Group 2 (remediation) work; any host or network endpoint other than `127.0.0.1:8000`. Do not require or fail on the absence of those.

## Reference documents (context, not your audit target)
- Approved brief: `_handoffs/000-project-brief-from-Q.md`
- Section 3 verification reports (all five checkpoints verified): `_handoffs/042-verification-report-from-Watson.md`, `_handoffs/046-verification-report-from-Watson.md`, `_handoffs/049-verification-report-from-Watson.md`, `_handoffs/052-verification-report-from-Watson.md`
- Section 1/2 verification and audit history (context): `_handoffs/005-verification-report-from-Watson.md`, `_handoffs/017-verification-report-from-Watson.md`, `_handoffs/020-verification-report-from-Watson.md`
- Bob's report (context, not your work): `_handoffs/055-audit-report-from-Bob.md`
- Full in-scope contract: `_handoffs/054-audit-request-from-Q.md` (sections "In scope" and "Known observations")

## Specific deferred live-visual / functional points for a browser to confirm
These are points the verification stage could not confirm headlessly. You are expected to exercise the browser, so please confirm or rule each of these explicitly in your report:
- **3.4 Pause label:** the visible "Paused" label is rendered and legible while paused.
- **3.9 where-am-I label:** the distinct where-am-I / level indicator stays legible on the board at the largest (10–12×12) levels.
- **3.5 HUD `Best` label:** the `Best` high-score label does **not** collide with the where-am-I label or the start-screen title.
- **3.3 Rocket-SVG orientation:** at the largest levels the head is the rocket-SVG, correctly oriented for each travel direction (not a mis-rotated or mislabeled placeholder).

## Result format
Report to Q as a handoff: `_handoffs/056-audit-report-from-Mary.md`. Judge each customer-experience area above as **PASS / FAIL / N/A** with the evidence you observed (what you saw, what a customer would think, how a first-time user would react). Clearly separate genuine customer-experience findings from out-of-scope deferred features. For each of the four deferred visual/functional points, state whether you were able or unable to confirm it and why. If you cannot complete an experience, state exactly why and what blocked you. Then send Q a one-line message: `[From Mary] AUDIT REPORT: read Build-Projects/RocketFreight/_handoffs/056-audit-report-from-Mary.md` and finish your turn.
