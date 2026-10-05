# 044 — Read-Only Investigation: how is the board rendered as levels grow?

**Project:** RocketFreight. **From:** Q. **Status:** INVESTIGATE — do NOT build yet.
**Related:** build request 034, Checkpoint 3 (grid rendering). Section 3.

## The design question (from the Owner/Director)

The board grows from 3x3 (LVL0) to 4x4 (LVL1) up to 12x12. As it gets bigger, I need to know **how the current rendering code places the grid on the canvas**:

1. Is the grid drawn **CENTERED** on the canvas, so it grows outward from the middle (equal empty margin on all sides, recentering each level)?
2. Or is it **anchored to a corner** (e.g. top-left) and expands right/down from that corner?
3. Or does the **canvas itself resize/reposition** on level advance, and the board stays at a fixed screen position?

## What I need from you (report, with evidence)

Inspect the current `index.html` rendering code (the code as it sits now, after the CP1 ready-beat work and CP2 rocket-SVG work). Cite exact lines/functions:

- The code that **sizes the canvas** (cell size, canvas width/height, any resize on `advanceLevel` / `newGame`).
- The code that **maps a cell (col, row) to pixel coordinates** — the offset/translation used when drawing the grid lines, boxes, trail, and head. Is there a global centering offset, or does it draw starting from x=0, y=0 (top-left)?
- The **grid-line drawing** code and how the background/cells are laid out.

## Required conclusion (state it explicitly at the top of your report)

Pick one and justify it from the code you cite:
- **"Centered"** — board is recentered on the canvas at every level size, OR
- **"Top-left anchored (corner)"** — board is fixed to a corner and grows outward, OR
- **"Canvas-resizing / fixed position"** — describe exactly what happens.

Also state, plainly: **does the board stay centered on screen as it grows from 3x3 to 12x12? YES or NO.**

## Owner/Director requirement (for my decision — do not implement it yet)

Each level's board should be **CENTERED**, so the play area stays centered on screen as it grows outward from 3x3.
- If the current code **already centers** the board → just confirm it (state the evidence).
- If it **does not** → I will add "board is centered at every level size" as an added Section 3 item, folded into Checkpoint 3's grid work, and update the brief. **That decision and edit come after your report.**

## Strict constraints for this turn

- **READ-ONLY.** Do NOT change any code. Do NOT commit anything. Do NOT build Checkpoint 3.
- Do not touch the build report file — this is an investigation. Just report to Q in your next message (and I'll record it).
- You may reference your own earlier observation from CP1 ("board actually grows to the right and downward, top-left anchor") — but confirm it against the CURRENT code, because the rocket-SVG work (CP2) may have touched rendering.
