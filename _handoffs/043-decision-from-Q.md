# 043 — Decision: accept Section 3 Checkpoint 2 (rocket-SVG head + rotation) as verified

**Status:** CP2 VERIFIED / ACCEPTED. CP3 may begin.
**Recorded by:** Q. **Date:** 2026-10-04.
**Source:** Watson's verification report `042-verification-report-from-Watson.md` (VERIFIED, with notes), code commit `2a97f0e`, decision 040, build request 041.

## What passed (deterministic + live)
- **Item 3.3 rotation (defect 1, fix 041-1):** rotation table corrected to `up 0, right 90, down 180, left 270`. Watson independently confirmed via a Node geometry script that the rocket (native art points up) faces its direction of travel in **all four** directions. The CP2 harness now asserts the corrected values AND R5 (key-driven facing) expects 90° for right — so it has teeth against the exact defect 038 found.
- **Item 3.3 serving (defect 2, fix 041-2):** `scripts/server.py` serves exactly `/assets/rocket.svg` (plus `/` and `/index.html`), 404 for everything else. Watson's independent live HTTP test reproduced Codie's 30/0: SVG returns `image/svg+xml` byte-identical to disk; all spec negatives (directory, path-traversal, wrong-case, other svg, `.git`, source files) return 404. All decision-015 security properties preserved (no directory listing, no project-tree/`.git` access, localhost 127.0.0.1 only, stdlib-only).
- **Commit scope:** `git show --stat 2a97f0e` = exactly `index.html` + `scripts/server.py` (2 files, 18 insertions / 8 deletions). No scope creep.
- **Regression & determinism:** CP2 harness 20/0; CP1 regression harness 37/0; `bash scripts/presubmit.sh` all checks passed, exit 0. Working tree matches commit `2a97f0e` (no content drift; line-endings only).

## Decision
**Accept CP2 as VERIFIED.** Both fix items are correct and confirmed by independent evidence (not just Codie's own tests). The live-browser visual confirmation remains environment-blocked in this environment (no usable headless browser) and is deferred to the **audit stage** per decision 037 — this is a standing treatment for checkpoints built in this environment-bound way.

## Continuation
- **CP2 is now complete and verified.**
- **Proceed to Checkpoint 3 — Start-screen visual clarity (brief items 3.2 + 3.8):** brighter grid/cell outlines (reads clearly before play and on start screen, background color unchanged) + start-title legibility (title and box must not overlap).
- Next: CP4 (HUD + high score + where-am-I label, items 3.5 + 3.6 + 3.9), then CP5 (pause + sound, items 3.4 + 3.7).
- Testing stage remains deferred until all 5 checkpoints pass; auditors deferred until the Owner/Director says to bring them in.

## Verification (Q)
- CP2 harness 20/0, CP1 37/0, presubmit exit 0 — as reported in 042.
- Both 041 fix items independently confirmed by Watson (geometry + live HTTP).
- Spec records (brief 3.3, brief D15, decision 015 amendment, build request 034 CP2) already aligned to the corrected mapping in decision 040.
