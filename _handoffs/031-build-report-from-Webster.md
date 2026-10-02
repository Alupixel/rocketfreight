# Build Report 031 (Webster) — Remediation Request 030, F1

**Project:** RocketFreight
**Request:** `_handoffs/030-remediation-request-from-Q.md`
**Scope:** F1 only (`spawnBox()`/`draw()` crash on a full board). F2/F3/F4/F5/F6 untouched.
**File changed:** `index.html` only.

## Issue 1 — Checkpoint 1: cap `boxesNeededForLevel`

**Reported:** `boxesNeededForLevel(level)` grows unbounded (`level + 2`), while the board is capped at 12x12 (144 cells), so required boxes can exceed board capacity.

**Cause:** no upper bound on the box-count formula.

**Change (`index.html:81-96`):**
- Added `const BOXES_CAP = BOARD_CAP * BOARD_CAP;` (144).
- `boxesNeededForLevel` now returns `Math.min(level === 0 ? 1 : level + 2, BOXES_CAP)` — verbatim per the request's reference code.

**Tested:** Standalone Node harness (functions copied verbatim, same approach Kizer used in 028) confirms:
- `boxesNeededForLevel(0) === 1`
- `boxesNeededForLevel(9999) === 144`
- Levels 0–12 unchanged (still `level + 2` / `1`).

**Discrepancy found, not resolved unilaterally:** the request's "Done when" text (line 35-36 of 030) states `boxesNeededForLevel(100)` should equal 144. With the request's own verbatim reference formula, `boxesNeededForLevel(100) = min(102, 144) = 102`, not 144. I implemented the formula exactly as given in Checkpoint 1 (verbatim) rather than guess at a different cap or threshold. Flagging for Watson/Q to confirm the acceptance text, not the formula, is what's inaccurate — no code change made on this point.

## Issue 2 — Checkpoint 2: guard against an undefined/null box

**Reported:** when `spawnBox()` finds no empty cell, `state.box` becomes `undefined`; `draw()` then calls `fillCell(undefined, ...)` and throws, crashing the render loop.

**Cause:** `spawnBox()` had no fallback when `candidates` is empty; downstream code (`draw()`, and also `tick()`'s capture check) assumed `state.box` is always a cell object.

**Change:**
- `spawnBox()` (`index.html:167-178`): when `candidates.length === 0`, sets `state.box = null` instead of leaving it `undefined`.
- `draw()` (`index.html:313`): only calls `fillCell(state.box, ...)` when `state.box` is truthy.
- `tick()` (`index.html:235`): the capture check `sameCell(next, state.box)` is now guarded with `state.box &&` first.

**Level two (same cause, nearby code):** the request's reference only mentioned `draw()`, but `tick()` also dereferences `state.box` directly (via `sameCell`, which reads `b.col`/`b.row`) on every tick before `draw()` is even called. With `state.box === null`, that line would throw with the same root cause, just one call earlier in the same mechanism. Guarding it is a one-line, same-pattern fix within scope — not an architectural change — so I made it rather than leaving a second crash site from the identical cause.

**Tested:** Standalone Node harness, functions copied verbatim from the fixed file:
- Forced a full 3x3 board (head + trail occupying all 9 cells), called `spawnBox()`: `state.box` is `null`, never `undefined`.
- Called the box-drawing logic with `state.box === null`: did not throw.
- Confirmed the `tick()` capture-check pattern (`state.box && sameCell(...)`) short-circuits safely with a `null` box.

Harness file is in my scratchpad (not committed); reproduces the exact mechanism Kizer documented in 028 against the post-fix code.

## Regression check (no change needed, verified by reading)

- `boardSizeForLevel` untouched — still caps at `BOARD_CAP` (12).
- Level progression, score readout, movement, reversal-ignoring, wall/self-collision, R-restart gating, start screen: none of their code paths were touched. Only `boxesNeededForLevel`, `spawnBox`, one line of `tick`, and one line of `draw` changed.

## Checks run

- `bash scripts/presubmit.sh` → exit 0, all checks pass (including inline-script syntax check).
- `git diff` reviewed: change is 4 small edits in `index.html`, nothing else touched, matches the approved reference code for CP1 and CP2.

## Out of scope — confirmed untouched

F2/F3 left as-is; F4/F5/F6 not touched. No edits to `scripts/`, server, or anything outside `index.html`.

## Outstanding for Watson/Q

1. The `boxesNeededForLevel(100)` acceptance-text discrepancy above — confirm the formula (as given, verbatim) is correct and the "done when" text should say 102, not 144, for level 100.
2. The `tick()` guard is a level-two addition beyond the two files/lines named in the request's reference code; flagging in case Q wants to confirm scope, though I judged it in-scope since it's the same cause, same pattern, one line.

## Learning

Reviewed `Learning.md` before starting; no update needed — the existing Minimal-Change lesson covered this task directly (implemented exactly what was asked, flagged the one inconsistency instead of guessing).
