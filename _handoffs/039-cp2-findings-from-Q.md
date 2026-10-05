# CP2 Findings & Recommendations (from Q) — Section 3, Checkpoint 2 (rocket-SVG head + rotation)

**Project:** RocketFreight
**Date:** 2026-10-04
**Reference:** Verification 038 (Watson) — **NOT verified**. Build 035 (Codie) — built per spec.
**Status:** Awaiting Owner/Director decision on 2 defects. CP3–CP5 and Testing blocked until CP2 re-passes.

## Verdict
Watson is right: CP2 is NOT verified. Both defects are **real and root-caused in the approved spec**, not a coder mistake. Codie implemented exactly what the brief asked (verbatim `up=0, down=90, left=180, right=270`, and copied `assets/rocket.svg`) — the spec itself contains the two problems.

## Defect 1 — Rotation mapping faces the wrong way (items 3.3)
- **What the spec says:** rotate the SVG head with `up = 0°, down = 90°, left = 180°, right = 270°`.
- **Why it's wrong:** The rocket SVG's native orientation points straight **up** (verified: nose has ~zero width at the top of the SVG; wide tail at the bottom). Canvas `ctx.rotate(positive)` is **clockwise** on screen, so a rocket drawn pointing up becomes: 90° = right, 180° = down, 270° = left.
- **Result with the spec's mapping:** down → points right, left → points down, right → points left. The rocket does **not** face its direction of travel (the stated intent of item 3.3). Only `up` is correct.
- **Root cause:** the angle labels are inconsistent with standard canvas rotation; no single rotation convention (clockwise or counterclockwise) makes the spec's numbers produce "faces travel direction." This is a spec typo, not a choice.
- **Recommendation:** change the mapping to the standard clockwise canvas mapping so the rocket faces its travel direction:
  `up = 0°, right = 90°, down = 180°, left = 270°` (one-line fix to `ROCKET_ROTATION_DEG`).

## Defect 2 — `server.py` 404s the SVG (item 3.3, asset serving)
- **What happens:** index.html loads the head at `assets/rocket.svg` (line 121). But `scripts/server.py` is designed (D15 + security decision 015 item 3.2) to serve **only** `/` and `/index.html` and return 404 for every other path. So `GET /assets/rocket.svg` → 404.
- **Result:** the rocket SVG **never loads** under the normal served run; the D14 arrow/square fallback always shows, defeating the whole rocket-SVG-head feature.
- **Root cause:** a direct conflict between (D14 / O1 / item 3.3) "use `assets/rocket.svg`" and (D15 / decision 015) "serve only index.html, 404 for all other paths, no project-tree access."
- **Recommendation:** extend `server.py` to also serve the single explicit asset path `/assets/rocket.svg` (and keep returning 404 for every other non-page path). This keeps **all** security properties of decision 015 (no directory listing, no arbitrary project-tree access, localhost-only) while making the one known asset reachable. It is a small change to `server.py`.

## What I need from the Owner/Director
1. Approve the rotation fix: mapping → `up=0, right=90, down=180, left=270` (so the rocket faces its direction of travel).
2. Approve the serving fix: `server.py` also serves `/assets/rocket.svg` (404 for everything else, all security properties preserved).

## Next (after approval)
- Codie implements both fixes (one small commit: the `ROCKET_ROTATION_DEG` table + the `server.py` path allow-list).
- Watson re-verifies CP2.
- Only then proceed to CP3 (brighter grid + start-title legibility). CP3, CP4, CP5 remain blocked; Testing remains deferred until all 5 checkpoints pass; auditors only on your go-ahead.
