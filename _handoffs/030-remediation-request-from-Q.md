# Remediation Request 030 (from Q)

**Project:** RocketFreight
**Brief:** `_handoffs/000-project-brief-from-Q.md` (APPROVED).
**Finding:** F1 from Audit Assessment 029 — `spawnBox()` returns `undefined` when the board is full, and `draw()` then throws an uncaught `TypeError` in the render loop.
**Build Group:** BG2 — **Webster**
**Verification:** Watson (alongside)
**Stage:** READY TO BUILD

## Background
Full re-audit of HEAD `86b1298` (Section 1 closed via D18; Section 2 CP1-3 re-verified in 020; Section 3 CP4 verified in 023).
Bob, Mary, Kizer all ran one at a time and reported. F1 is the single "findings to fix" item (confirmed, severity medium).
The Owner/Director decision (2026-10-01): **yes, fix via Webster in BG2.**
Approved fix (verbatim intent): **cap `boxesNeededForLevel` so it can never exceed the cells available on the capped 12x12 board, AND guard `spawnBox`/`draw` so an undefined box can never crash the render loop.**

## Why it crashes (mechanism)
- `boardSizeForLevel` caps the board at `BOARD_CAP` (12) -> max 12x12 = 144 cells.
- `boxesNeededForLevel(level)` = `level+2` (for L>=1) with NO cap -> grows unbounded.
- Trail length is `1 + score` (D3), score accumulates across levels -> the trail eventually fills the fixed 12x12 board.
- `spawnBox()` scans for an empty cell; when none exists, `candidates` is empty and
  `state.box = candidates[Math.floor(Math.random() * candidates.length)]` becomes `undefined`.
- `draw()` then calls `fillCell(state.box, ...)` with `state.box === undefined` ->
  `TypeError: Cannot read properties of undefined` -> render loop crashes.
Reachability via legal keypresses is *likely, not yet independently demonstrated* (play-bots self-trapped earlier levels). Fix it regardless.

## The two approved changes (checkpoints, build in order)

### Checkpoint 1 — Cap `boxesNeededForLevel`
Make `boxesNeededForLevel(level)` return at most the number of cells on the capped 12x12 board (`BOARD_CAP * BOARD_CAP` = 144).
Reference:
    const BOXES_CAP = BOARD_CAP * BOARD_CAP; // 144 cells on the capped board
    function boxesNeededForLevel(level) {
      return Math.min(level === 0 ? 1 : level + 2, BOXES_CAP);
    }
Done when (Watson will re-verify): `boxesNeededForLevel(0)` is still 1; `boxesNeededForLevel(100)` = 102
(102 < 144, below the cap); `boxesNeededForLevel(9999)` = 144; levels 0..12 unchanged from current behavior;
`boardSizeForLevel` untouched (still caps board at 12).

> CORRECTION (2026-10-01, by Q): the original "Done when" text wrongly stated
> `boxesNeededForLevel(100)` equals 144. Verification 032 (Watson) ran the real inline code and
> confirmed `boxesNeededForLevel(100) = min(102, 144) = 102`; only levels >= 142 hit the 144 cap.
> Webster implemented the approved reference formula verbatim; the prose was the inaccuracy, not the code.

### Checkpoint 2 — Guard `spawnBox`/`draw` against an undefined box
Two-part guard so that even if `spawnBox()` ever has no empty cell, the render loop cannot crash:
1. `spawnBox()`: when there are no empty candidates, do NOT leave `state.box === undefined`.
   Assign a sentinel (e.g. `state.box = null`) instead, so downstream code can detect a missing box.
2. `draw()`: only draw the box when it exists. Reference:
    function draw() {
      ...
      if (state.box) fillCell(state.box, COLORS.box, 30);
      ...
    }
Done when (Watson will re-verify): a Node harness (like the one Kizer used in 028, or an equivalent) that
drives the state to a full board and then calls `spawnBox()` leaves `state.box` as a defined sentinel
(non-undefined), and `draw()` (or its box-drawing path) does NOT throw when `state.box` is that sentinel
or null. `draw()` tolerates a missing box without error.

## Done when (Watson will re-verify the whole fix)
1. `boxesNeededForLevel` is capped at 144 (CP1 checks above).
2. A harness reproduces the full-board state and confirms no `TypeError` in the render loop after `spawnBox()`
   (CP2). This is the core of the fix; Watson should reproduce the mechanism independently, not only trust the code.
3. No regression on verified behaviors: level progression (LVL0 3x3 -> LVL1 4x4), score readout, movement,
   reversal-ignoring, wall + self-collision, R-restart with modifier gating, start screen.
4. No change to anything out of scope: F2/F3 informational (leave as-is); F4/F5/F6 feel signals are recorded
   for Section 3 — do NOT change them in this build.
5. `bash scripts/presubmit.sh` exits 0.

## Constraints
- Minimal diff; do not touch `scripts/`, the server, or anything unrelated.
- Only `index.html` is to be edited.
- Do not start remediation for any other finding. F2/F3 stay; F4/F5/F6 are deferred to Section 3.

## Then
1. Write your Build Report to `_handoffs/031-build-report-from-Webster.md` (what changed, where, and how
   the full-board crash is now prevented).
2. Commit the handoff records separately.
3. Send Watson a VERIFICATION REQUEST pointing to your report, then finish your turn.