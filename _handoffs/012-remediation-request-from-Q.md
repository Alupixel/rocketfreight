# Remediation Request 012 (from Q)

**Project:** RocketFreight
**Brief:** `_handoffs/000-project-brief-from-Q.md` (APPROVED; amended by the Owner/Director's Section 1 audit rulings, 2026-09-30: D8 base tick now 400 ms, D15 localhost-only and serve only the page, O3 sound pending approval)
**Section:** Section 1 — Core loop (remediation)
**Build Group:** BG2 — **Webster** (implements / remediates)
**Verification:** Watson (alongside, per the workflow)
**Stage:** READY TO BUILD

## Background
Watson verified Section 1 (005). Audits by Bob (006, Admin/Functional), Mary (008, Customer), and Kizer (010, Security) are complete; consolidated assessment is 011. The Owner/Director has now played the game themselves and issued Section 1 decisions. This request consolidates those decisions (items 1-3) into ONE BG2 remediation. Items 4 (rocket SVG, deferred to Section 3) and 5 (sound, pending Owner approval as O3) are **out of scope** for this request.

## Owner/Director decisions being remediated
- **(1) Bug — LVL 0 scoring/advance:** collecting the box on the training level does not award a point or advance to LVL 1. Real defect in the core loop; resolves the Bob-vs-Mary conflict in Mary's favor for the training level. Fix it.
- **(2) Tuning — speed:** the game is too fast. Change the base tick in D8 from 250 ms to 400 ms, keeping the same speed-up formula.
- **(3) Security — both Kizer findings:** run.sh must bind to 127.0.0.1 only (not all interfaces) and must not serve the whole project tree.

## Task

### A. Training-level scoring + advance (item 1)
Make the training-level box collection a real, observable core-loop step:
1. Moving the ship into the training box **awards a point (score +1) and that point must be visible to the player** (a minimal in-play score readout; the full HUD is a Section 3 item).
2. After the training box is collected, the level **advances to LVL 1**: the board becomes 4x4, boxes needed = 3, and the trail length and score carry over from the training level. The 3x3 training board must not re-appear at LVL 1.
3. LVL 1 boxes respawn in a random empty cell (never on the head, the trail, or the same cell) per D5.

### B. Base tick 250 ms -> 400 ms (item 2)
- Set the LVL 0 base tick to **400 ms** (currently 250 ms) and retain the speed-up formula with the 400 ms base: tick = round(400 / 1.10^floor(level/4)) -> LVL0-3 = 400 ms, LVL4-7 = 364 ms, LVL8-11 = 331 ms, LVL12+ = 301 ms ... (see retuned D8 in the brief).

### C. run.sh — localhost-only, no full-tree serving (item 3)
Current `scripts/run.sh` already passes `--bind 127.0.0.1`, but it serves from the project root, so the whole tree (`_handoffs/`, `scripts/`, etc.) is reachable; Kizer also reported an all-interfaces listener on port 8000. Fix both:
1. Guarantee the server listens **only on 127.0.0.1** (no 0.0.0.0 / `::`).
2. Serve **only the game page** (`index.html`); every other path (e.g. `/_handoffs/`, `/scripts/`) returns 404. No directory listing; no access to handoffs, briefs, or audit files.

## Done when (Watson's acceptance)
- Training: from the 3x3 start, moving onto the box shows the score increase by 1 AND advances to a 4x4 LVL 1 board with 3 boxes needed; trail and score carry over; the 3x3 board does not re-appear at LVL 1.
- Speed: at LVL 0 the tick is 400 ms (not 250 ms); the D8 speed-up formula is retained with the 400 ms base.
- Security: with `scripts/run.sh` running, port 8000 is reachable only via 127.0.0.1 (no other interface); `GET /` returns the page; `GET /_handoffs/` and `GET /scripts/` return 404 (no listing, no project-tree files).
- `scripts/presubmit.sh` exits 0.

## Constraints
- D2-D6 (movement, no-reversal, trail-follows-head/length, box/training layout) unchanged.
- D7 level ramp: LVL1 is 4x4/3 boxes; each level after is +1 board size and +1 box needed; board caps at 12x12.
- D8 (retuned): 400 ms base tick, +10% every 4 levels.
- D12 keyboard only. **No sound in this request — item 5 / O3 is pending Owner/Director approval and is explicitly OUT OF SCOPE for 012.**
- D15/N1/N2: localhost only, no external dependencies, nothing installed, no build tools, single static page (`index.html`) + Python stdlib.
- Item 4 (rocket SVG) is **deferred to Section 3 — OUT OF SCOPE for 012.**

## Then
1. Write your Build Report to `_handoffs/013-build-report-from-Webster.md` (what changed per item A/B/C, how each is verified, and the exact `run.sh` behavior).
2. Commit the handoff records separately.
3. Send Watson a VERIFICATION REQUEST pointing to your report, then finish your turn.
