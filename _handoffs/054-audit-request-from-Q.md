# Audit Request 054 (from Q)

**Project:** RocketFreight
**Stage:** Testing (Audit) — after Watson verification of all five Section 3 checkpoints
**Date:** 2026-10-05
**Auditor:** as directed by Q (auditor order: Bob, then Mary, then Kizer — one at a time)

## Work to be audited

The complete RocketFreight game, all three sections built and verified by Watson:

- **Section 1 — Core loop:** built and verified (3×3 training level, grid movement with no 180° reversal, head + fire-trail, wall/self-collision game-over, one fixed box that grows the trail).
- **Section 2 — Boxes, levels, speed:** built and verified (random box spawn never on head/trail/wall, level box-total rule, level advancement with bigger boards capped at 12×12, 400 ms base-tick +10%/4-level speed ramp, carry-over of score and trail).
- **Section 3 — Game UX and polish:** built check-as-you-go across Checkpoints 1–5 (build request 034) and all five checkpoints verified:
  - 3.1 Level-up ready beat — CP1 (request 034 / 042) VERIFIED
  - 3.2 Brighter grid / cell outlines — CP1
  - 3.3 Rocket-SVG head (corrected orientation up/right/down/left = 0/90/180/270°) — CP1
  - 3.4 Pause / resume — CP5 (request 051) VERIFIED
  - 3.5 Level + score HUD — CP4 (request 048) VERIFIED
  - 3.6 `localStorage` high score — CP4
  - 3.7 Sound (boop on box, double boop on level-up) — CP5
  - 3.8 Start-title legibility — CP3 (request 045) VERIFIED
  - 3.9 Level / where-am-I label — CP4
  - 3.10 First-press safety — CP1
  - 3.11 Board centered and fully visible at every level — CP3

This is the complete deliverable per the approved brief (`_handoffs/000-project-brief-from-Q.md`, APPROVED 2026-09-30; Section 3 scope APPROVED 2026-10-04, amendment record 033).

## Product

A single static game page, served locally, relative to the project root `Build-Projects/RocketFreight/`:

- `index.html` — the entire game: Canvas + inline vanilla JS + inline CSS (no frameworks, no build tools, no external libraries)
- `assets/rocket.svg` — the optional rocket head asset (placed per decision 003)
- `scripts/server.py` — standard-library-only Python `http.server`; binds to `127.0.0.1:8000`; serves **only** `index.html` (GET `/` and `/index.html`) plus `/assets/rocket.svg`; 404 for every other path; no directory listing, no access to the project tree or `.git`
- `scripts/run.sh` — starts the server (long-running; `serve_forever`)
- `scripts/bootstrap.sh` — no-op; exits 0
- `scripts/presubmit.sh` — all automated checks in one command (10 checks); exit 0 on success, non-zero on failure

## How to run the product

From the project root `Build-Projects/RocketFreight`:

- Start the product (long-running): `sh scripts/run.sh` (start it in a subshell/background so it does not block you; e.g. `sh scripts/run.sh &`)
- Check it: `curl http://127.0.0.1:8000` — expected: an HTML response containing "RocketFreight" (the game page)
- Asset check: `curl -I http://127.0.0.1:8000/assets/rocket.svg` — expected: `200` with `Content-Type: image/svg+xml`; a missing asset is a 404
- 404 check: `curl -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/assets/..` — expected: `404` (and `curl -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/.git` → `404`; no directory listing)
- Self-check: `sh scripts/presubmit.sh` — expected exit 0; `sh scripts/bootstrap.sh` — expected exit 0
- Stop the server when finished (kill the process; the port must be released so it is free for the next auditor)
- This workstation has `python` = Python 3.14.7 (verified by Watson). If your environment differs, note it.

## Addresses in scope

- 127.0.0.1:8000 only. Do not probe or access any other host or network endpoint.

## Test accounts

None. The product is a browser game with no accounts, credentials, or sessions; the only persisted state is the per-browser `localStorage` high score (read-only local state, leaves nothing). Do not ask for credentials; do not record any credential in the audit report.

## In scope (requirements to check)

The full behavioral contract from the approved brief (Section 5, R1–R9, N1–N3) plus the ten Section 3 items. Key behaviors:

- **R1.** 3×3 Training level: ship on bottom-left corner, one box in the middle of the right column; keyboard movement repositions the head and extends the trail.
- **R2.** One cell per tick, 4 directions, no 180° reversal; trail follows the head; trail length = boxes collected (cumulative, carried across levels); the tail drops when no box is collected; the body never shrinks.
- **R3.** Moving into a box: score +1, trail grows by 1, a new box spawns in a random empty cell (not on head, trail, or wall).
- **R4.** Reaching the level's box total advances to a bigger board (capped at 12×12), +1 boxes needed, + speed ramp; trail and score carry over.
- **R5.** Game ends when the head moves into a wall or its own trail; game-over screen shows the final score and `R` restarts.
- **R6.** HUD shows the level label and current score; a start screen precedes play and `R` restarts from a crash.
- **R7.** Pause (`P` or Space) and resume; high score persists in `localStorage`.
- **R8.** Ship head renders with facing direction using the rocket SVG if present and a fallback otherwise; trail renders with the fire gradient; boxes render as green squares.
- **R9 / scripts.** presubmit checks; the product's behavioral contract is R1–R8.
- **3.1.** Level-up ready beat: after every level advance (incl. training→LVL1) the larger board is visible and the rocket does not move until a keypress, which then starts play at the new level's speed.
- **3.2.** Brighter grid / cell outlines: on the start screen and ready-beat, grid lines and cell outlines are clearly visible (not the dim start-screen rendering); background color unchanged.
- **3.3.** Rocket-SVG head: the ship head is the SVG rocket, correctly rotated to face travel direction per the corrected mapping (up/right/down/left = 0/90/180/270°), with the arrow/square fallback retained only if the SVG is absent.
- **3.4.** Pause: `P`/Space mid-play halts movement and freezes score/level; pressing again resumes; pausing while on a ready-beat or game-over screen is ignored.
- **3.5.** Level + score HUD: a persistent HUD shows the current level and live score, updating in real time during active play.
- **3.6.** `localStorage` high score: after a run the high score survives a page reload; it is shown on the HUD and/or the start/game-over screen; beating it updates the stored value.
- **3.7.** Sound: picking up a box plays one short low boop; completing a level (ready-beat) plays a double boop; no other sounds.
- **3.8.** Start-title legibility: on the start screen the title and the box do not overlap; both are fully legible at their rendered positions.
- **3.9.** Level / where-am-I label: a distinct "where-am-I" indicator (separate from the numeric level+score HUD) shows the player's current level/context on the board or screen.
- **3.10.** First-press safety: on the start screen and on a level-up ready-beat, an initial press does not instantly crash the ship; the ready beat / input delay gives a moment before movement.
- **3.11.** Board centered and fully visible at every level: the canvas is the same fixed square at every level (it never changes size on a level advance), the cell size equals canvas size ÷ board size (e.g. on a 360px canvas: 120px at 3×3 down to 30px at 12×12), and the whole grid is visible and centered with no cropping.
- **N1.** No external dependencies, no network access beyond localhost, no installed packages; the only runtime is the page and the Python standard-library server.
- **N2.** Runs in a modern browser with no build step; loads and plays from the single served file.
- **N3.** Read-only local state; no user data leaves the browser (`localStorage` only); no secrets, no credentials.
- **Security (D15).** The server is reachable only on 127.0.0.1 (never all interfaces); it serves only the game page and the explicit `/assets/rocket.svg` path, 404 for every other path; no directory listing; no access to the project tree or `.git`.

## Out of scope

- Any backend, database, or server-side logic; touch/mobile controls; multiple players; a win screen (the game is endless and ends only by crash); any other project; Build Group 2 (remediation) work; any host or endpoint other than 127.0.0.1:8000.

## Known observations from the Watson verification stage (facts, not Q's judgment)

- All five Section 3 checkpoints are reported VERIFIED with notes (reports 042, 046, 049, 052, and the Section 1/2 reports). The live browser check was deferred to this audit stage per decision 037 because this workstation has no headless browser. The auditors are the ones expected to exercise the browser behavior.
- The deferred live-visual / functional points Watson could not check headlessly, for the auditors to confirm in a browser:
  - 3.4: the visible "Paused" label is rendered and legible while paused.
  - 3.9: the "where-am-I" label stays legible (8px) at 10–12×12.
  - 3.5: the `Best` label in the HUD does not collide with the where-am-I label or the start-screen title.
  - 3.3: at 12×12 the rocket head is the SVG, correctly oriented for each travel direction (0/90/180/270°), not a mis-rotated placeholder.
- The server binds to 127.0.0.1:8000 (D15, decision 040 amendment of CP2, handoff 040): exactly one explicit asset path is permitted (`/assets/rocket.svg`), 404 otherwise — a security property for Kizer.
- The untracked root files `RocketFreight - Rocket.pdf` and `RocketFreight - Rocket.svg` are the Owner/Director's source art; the served head asset is `assets/rocket.svg`. The game must work with or without the SVG (D14).
- `presubmit.sh` runs 10 checks and exits 0; the "inline script syntax (node)" check is skipped if `node` is not available.
- `python` = Python 3.14.7 (verified by Watson).

## Deliverable

Write your audit report as the next handoff in this project's `_handoffs/` folder: Bob — `055-audit-report-from-Bob.md`; Mary — `056-audit-report-from-Mary.md`; Kizer — `057-audit-report-from-Kizer.md`.

Report contents: each finding with evidence, affected area, requirement/expected behavior, impact, and whether it is a fact or interpretation. Distinguish confirmed facts from interpretation. Note explicitly which deferred visual/functional points (above) you were able or unable to confirm.

Then send Q a one-line message: `[From <your name>] AUDIT REPORT: read Build-Projects/RocketFreight/_handoffs/<your file>` and finish your turn.

## Q's next step

Q consolidates all three reports into an assessment only after all three are in. Findings that require work become one consolidated remediation request for Webster (BG2); anything that changes the approved brief or is security-related goes to the Owner/Director.
