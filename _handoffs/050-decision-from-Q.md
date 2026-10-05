# 050 — Decision: accept Section 3 Checkpoint 4 (HUD, high score, where-am-I label) as verified

**Status:** CP4 VERIFIED / ACCEPTED. CP5 may begin.
**Recorded by:** Q. **Date:** 2026-10-05.
**Source:** Watson's verification report `_handoffs/049-verification-report-from-Watson.md` (VERIFIED, with notes), work commit `60397a0`, records commit `335dc28`.

## What passed (deterministic, independently confirmed by Watson)

- **Item 3.5 Level + score HUD.** `#hud` element (replaced `#score-readout`) at the top of the layout, `LVL n · Score: m` format, visible only during active play (hidden on start/ready/game-over via `visibility`), updating on every tick and crash. Call sites: end of `tick()`, `crash()`, `newGame()`. All confirmed: H1–H11.
- **Item 3.6 localStorage high score.** Key `rocketfreight-best`. Read once at load via `readBest()` (accepts only a positive integer, else 0; null when storage unavailable). Write in `crash()` via `saveBest()` (only when beaten, wrapped in try/catch). Displayed on start (`#best-start`) and game-over (`#best-over`) screens, both `hidden` when best is null. All confirmed: S1–S12.
- **Item 3.9 Level / where-am-I label.** `drawLevelLabel()` called in `draw()` after grid/box, before trail/head. Text: `Training` at LVL 0, `LVL n` otherwise. Position: bottom-right corner. Font: `${Math.max(8, cellSize * 0.2)}px` (24 px at 3×3, 8 px floor at 10–12×12). Colour: `rgba(208, 208, 208, 0.5)`. Redrawn every `draw()` call. All confirmed: L1–L7.

## Commit scope

`git show --name-only 60397a0` → `index.html` only (+69 / −7). The work commit touches no handoff files.
`git show --name-only 335dc28` → 7 files, all under `_handoffs/`: the CP4 harness, build report, build request, and three prior harness DOM-stub updates (CP1, CP2, CP3) plus the 047 decision. No code files.
No scope creep: `git diff ee54276..60397a0 -- index.html` matches the report's claims exactly. Working tree has zero content drift.

## Regression

- CP4 harness: PASS=34 FAIL=0 (run independently by Watson).
- CP4 harness has teeth: against pre-CP4 code (`ee54276`) it fails with `TypeError: Cannot read properties of undefined (reading 'textContent')` at `env.hud`.
- CP1 regression harness: PASS=37 FAIL=0.
- CP2 regression harness: PASS=20 FAIL=0.
- CP3 regression harness: PASS=21 FAIL=0.
- `bash scripts/presubmit.sh`: all checks passed, exit 0.

## Resolution of Watson's notes

### Note 1 — Commit split (confirmed correct; no action needed)

Watson confirmed: work commit `60397a0` is `index.html` only; the 7 handoff records live in a separate commit `335dc28`. This matches the `Build-Projects/CLAUDE.md` line 20 convention exactly. This is the correct pattern and is consistent with all prior checkpoints (034/035, 041, 045, and now 048). No follow-up needed.

### Note 2 — Call-site nuance (judgment call, met the requirement)

The 048 request suggested putting the HUD update in `advanceLevel()`. Codie instead relies on the single end-of-tick `updateHUD()` call in `tick()`, which runs after `advanceLevel()`. Net effect is correct: the HUD shows the new level and then hides for the ready beat. The request's intent is satisfied. This is a valid judgment call within the request's allowed range.

### Note 3 — Judgment calls (all within the request's allowed range)

- HUD hidden on start/ready/game-over (as requested).
- Best shown on both start and game-over screens, not the HUD.
- `Best: 0` shown when nothing is stored (harmless; makes the feature visible).
- Label is `Training`/`LVL n` without board size (allowed by the brief: "labeling level 0 'Training' is allowed").

### Note 4 — Live browser check (deferred to audit stage, per decision 037)

Two points worth confirming during the audit stage:
(a) On the start screen, the bottom-centre `Best: n` line vs. the bottom-right `Training`/`LVL 0` label — Codie estimates >20 px gap up to 4-digit scores, but fonts can't be measured in Node.
(b) Whether the 8 px floor label is readable at 10×10–12×12.

No action required beyond deferral.

## Continuation

- **CP4 is now complete and verified.**
- **Proceed to Checkpoint 5 — Pause + sound (brief items 3.4 + 3.7).**
- Testing stage remains deferred until all 5 checkpoints pass; auditors deferred until the Owner/Director says to bring them in.

## Verification (Q)

- CP4 harness 34/0, CP1 regression 37/0, CP2 regression 20/0, CP3 regression 21/0, presubmit exit 0 — as reported in 049.
- All three CP4 items (3.5, 3.6, 3.9) independently confirmed by Watson's deterministic checks.
- Watson's four notes resolved above (commit split = correct, call-site nuance = valid judgment, judgment calls = within range, live check = deferred to audit).
