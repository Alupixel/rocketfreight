# Build Request 063 (from Q)

**Project:** RocketFreight
**Brief:** `_handoffs/000-project-brief-from-Q.md` (APPROVED; Section 4 added as item 4, status APPROVED by the Owner/Director on 2026-10-06, recorded by Q.)
**Findings / scope:** None — this is a NEW approved-scope section, not an audit finding. Section 4 adds a smooth visual layer on top of Sections 1–3 without changing any grid-based mechanic or audited behavior. It has no prior build report to reference; it follows from the explicit checkpoint definitions in brief item 4 (lines 95–101) and the Owner/Director's verbatim spec.
**Build Group:** BG1 — **Codie**
**Verification:** Watson (alongside), one checkpoint at a time.
**Stage:** READY TO BUILD (Owner/Director approved the scope on 2026-10-06; recorded in the brief.)
**Date:** 2026-10-06
**Current HEAD under review:** `8d49e5a` (Section 3 verified complete per Watson verification 062, with all five Section 3 checkpoints previously verified by Watson 036/042/046/049/052).

## Background / core principle

- **CORE PRINCIPLE: separate logic from visuals.** The grid-based game logic (collision detection, scoring, box spawning, level progression, crash/restart, speed ramp) must NOT change. Only add a smooth visual layer on top. All audited mechanics D1–D15 keep working unchanged.
- No audit findings drive this request. It is a fresh approved section.
- Current source has NO `requestAnimationFrame` render loop yet. Movement currently renders as one jump per interval tick: `setInterval(tick, tickForLevel(state.level))` starts at lines 343 and 364; `function tick()` is at line 379; rendering happens via `function draw()` at line 459 which calls `drawGrid()`, `drawHead()`/`drawRocketHead()` (lines 479–494), and the HUD update path. This file's CPs only modify the *render path* and trail-segment data structures — never tick cadence or collision/scoring logic.
- Assets already present on disk and committed (commit `69bdba1`):
    - Fire SVGs: `assets/RocketFreight - Fire F1.svg`, `F2.svg`, `F3.svg`, `F4.svg` — each half a block, varied complexity.
    - Rocket head: `assets/rocket.svg` (already served and rendered as the ship head per Section 3.3).
- Server `scripts/server.py` currently serves `/` → `index.html` and `/assets/rocket.svg`. It must be extended in CP4 only, using the exact same pattern to add allowlisted paths for the four fire assets. Localhost-only binding (`127.0.0.1:8000`) and no-directory-listing behavior are preserved from Kizer's security audit — do not relax them.

## Checkpoints (build strictly in order; one at a time)

### CP1 — 60 fps `requestAnimationFrame` render loop + smooth glide

Add a 60 fps `requestAnimationFrame` render loop layered over the existing interval-tick cadence. Do **not** alter tick rate, collision detection, scoring, or speed-ramp timing — those remain governed by `setInterval(tick, tickForLevel(state.level))` exactly as today. Render the rocket as a continuous glide between cell centers across each tick, so that at every cell center its drawn position is *exactly* equal to its logical grid coordinate.

*Done when:*
- The ship glides smoothly between cells rather than jumping one cell per tick.
- Logical tick rate, wall/self-collision outcome, box-collection score increment, level progression trigger, crash/restart behavior, and speed-ramp values are byte-for-byte identical to pre-build (run the existing deterministic logic harness; all D1–D15 assertions still pass).
- At every moment the rendered head position equals `state.head.col*size+size/2`, `state.head.row*size+size/2` while on a center; only between centers does the visual differ from the logical grid cell (interpolating toward it).

### CP2 — Turn input applied only at cell centers

A direction pressed (or held) must NOT cause a turn mid-glide. Instead, capture the last valid direction pressed since the last center arrival; commit that turn only when the rocket arrives at a cell center; the move out of that center uses the most recently pressed direction. Preserve the no-180-degree-reversal rule exactly — the ship may not reverse into the cell it just left.

*Done when:*
- Holding/pressing a direction causes a turn only at a cell boundary (deferred-until-center feel; no half-turn in flight).
- The no-reversal behavior from Sections 1–3 is preserved unchanged (test: facing UP, pressing DOWN before the next center does nothing — the head does not point DOWN after the next tick).
- Turning never lets the head point directly back along the cell it came from.

### CP3 — Recycled fire-trail segments (placeholder proof first)

Implement the fire trail as a recycled stack of segment objects: newest segment nearest the rocket, oldest at the tail tip. On each movement step, shift existing segments forward (each moves one position closer to the head) without create/destroy churn. When the trail grows (box captured), add exactly one new segment object at the FRONT (under the rocket); when it doesn't grow, no net gain. **Prove recycling with simple placeholder shapes** (rectangles or circles in gradient colors) BEFORE any SVG art is used for fire.

*Done when:*
- Visible trail length equals logical trail length exactly (grows by 1 on box pickup; otherwise unchanged between pickups).
- Per-segment objects are shifted/reused rather than recreated every frame — object count is constant at steady state (no per-frame allocation churn; measurable via a node harness that instruments `Object.create` or counts active trail elements and confirms flatness).
- Placeholder shapes demonstrate correct head-to-tail ordering (newest visually adjacent to the rocket head, oldest at the very tail) with no artifacts when the ship reverses course.

### CP4 — Fire rendered from SVG assets + keep glow overlay + gliding head

Render the fire trail using the four supplied assets `assets/RocketFreight - Fire F1.svg`, `F2.svg`, `F3.svg`, `F4.svg`:
- Cycle through them along the trail (nearest-to-rocket = whichever asset best reads as "hot"; your choice, documented).
- Each asset is half a block sized and varies in complexity — use that variety to give depth along the trail.
- Rotate each segment's SVG to match its own trail direction (the heading of the cell it just left).
- Keep the existing code-drawn glow overlay intact (do not delete or replace the gradient/glow code already present for fire).
- Keep the rocket SVG head from Section 3.3 gliding at the front and rotating per the Section 3.3 corrected mapping: **up=0°, right=90°, down=180°, left=270°**.

Extend `scripts/server.py` to serve `/assets/RocketFreight - Fire F1.svg` … `F4.svg` via the exact same explicit-path allowlist pattern that already serves `/assets/rocket.svg`. Preserve the localhost-only `127.0.0.1` bind and the no-directory-listing rule from Kizer's security audit.

*Done when:*
- The fire trail is drawn from the four SVG assets cycling along the trail; each rotated to its own heading direction.
- The pre-existing code-drawn glow overlay still renders on top of / beneath as before.
- The rocket SVG head glides at the front, rotates per the 0/90/180/270 degree mapping, and is visually ahead of the first fire segment.

## Done when — whole section (Watson re-verifies all four)

1. **CP1:** Smooth glide + 60 fps rAF loop present. All D1–D15 grid mechanics behave byte-identically to pre-build. Rendered==logical position exactly at every center moment.
2. **CP2:** Center-committed turns only; no mid-glide turn; no-180-reversal preserved unchanged.
3. **CP3:** Recycled segment objects with constant steady-state count (no churn); length tracks growth exactly; placeholder ordering correct.
4. **CP4:** Fire drawn from the four SVG assets, rotated per-segment, glow overlay intact, rocket head gliding/rotating per Section 3.3 mapping. Server extended minimally with localhost-only semantics preserved.
5. `bash scripts/presubmit.sh` exits 0.
6. No regression on any previously verified behavior: movement (R1/R2), reversal ignore, trail=score+1 (R3/D3), box spawn randomness (D4/D5/R3), level progression & speed ramp (D5/R4), crash/restart (R5/R6), pause/resume (R7/D11), HUD level+score (R6/R10/D10), high score persistence (R6/D13), SVG rocket head + rotation (Section 3.3), sound boop on pickup & double-boop on level-up (Section 3.7), ready-beat and first-press safety (Sections 3.1/3.10), PAUSED indicator (Section 3 CP-B).

## Explicit Part A → Part B hard-stop gate (per Owner/Director)

- **Part A = CP1 + CP2.** Build these in order. After CP1 is verified by Watson with zero regressions, Q confirms to Codie that CP2 may begin. Do NOT begin CP3 until **both CP1 and CP2 are VERIFIED by Watson** (i.e., after CP2's verification report states VERIFIED with zero regressions).
- **Part B = CP3 + CP4.** Only start CP3 once Q explicitly signals that Part A is complete. Then proceed to CP4 after CP3 is verified with zero regressions.
- This gate exists because Part B adds a visible fire trail; starting it before the glide/turn logic is proven risks masking a regression behind new visual artifacts or making the debug surface much larger.

## Constraints (hard)

- Minimal diff. Only `index.html` for CP1/CP2/CP3 (render loop, glide interpolation, turn-commit-on-center logic, recycled segment data structures); additionally `scripts/server.py` ONLY in CP4 (extend asset allowlist using the exact pattern already used for `rocket.svg`).
- **Do not touch any grid-logic code:** `setInterval(tick, ...)` cadence, collision check functions, box spawn function, level progression formula, crash detection, restart path, speed-ramp formula — none of these may change behavior. Only what is *drawn* (not what *is*) may be altered.
- Do not introduce external dependencies, frameworks, or network calls. Single-file vanilla JS still applies.
- One checkpoint per build commit. Commit the code change as its own commit; then commit handoff records in a SEPARATE commit ("Record handoffs for request 063"). Never mix handoffs into a work commit.
- If you run the game server to check, STOP IT THE SAME TURN AND CONFIRM THE PORT IS FREE. Never leave it running. If you cannot converge on a checkpoint (e.g., can't verify recycle-churn headlessly), stop and report the exact blocker rather than retry-looping.

## Then (per checkpoint)

1. Write your Build Report to `_handoffs/064-build-report-from-Codie.md` — one section per checkpoint built so far, describing exactly what changed in which lines/files and how each "Done when" criterion is satisfied.
2. Commit the code change and a separate "Record handoffs for request 063" commit.
3. Send Watson a VERIFICATION REQUEST pointing to your report. **Then finish your turn** — do NOT proceed to the next checkpoint until Q confirms that verification passed with zero regressions.
