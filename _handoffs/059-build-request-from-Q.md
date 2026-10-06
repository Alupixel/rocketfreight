# Build Request 059 (from Q)

**Project:** RocketFreight
**Brief:** `_handoffs/000-project-brief-from-Q.md` (APPROVED).
**Findings:** Two in-scope findings from Audit Assessment 058 (Section 3 full build, HEAD `087f6db`):
  - CP-A (Mary 056, deferred 3.9 / D6): start screen learnability — no goal explanation and no P-pause / R-restart controls shown.
  - CP-B (Mary 056, deferred 3.4 / D9): no visible "Paused" indicator when the game is paused.
**Build Group:** BG2 — **Webster**
**Verification:** Watson (alongside), one checkpoint at a time.
**Stage:** READY TO BUILD (Owner/Director approved 2026-10-05)

## Background
Section 3 is built and verified (all 5 checkpoints). Bob (055), Mary (056), Kizer (057) all audited one at a time and reported.
Mary's two FAIL findings (start-screen learnability, no visible "Paused") are the only "fix" items.
Q verified the current source (HEAD `087f6db`):
- `index.html` lines 82-86 show only the title "ROCKETFREIGHT" + "Press an arrow key or W/A/S/D to begin" —
  no goal line, no P/R controls.
- `updateHUD()` (line 408) writes only `LVL {level} · Score: {score}` — no "Paused" string.
Both findings are in-scope (D6 controls; D9 "the player should be able to tell the game is paused").
Skip the optional query-string item (Kizer 057, LOW-PRIORITY, not needed).

## The two approved changes (checkpoints, build in order)

### Checkpoint A (CP-A) — Start screen learnability
Show the goal and the controls on the start screen, per D6.
Current start-screen text (lines 82-86):
    <div id="startScreen"><h1 id="title">ROCKET FREIGHT</h1>
        <p id="subtitle">a tiny game of growing trails</p>
        <p id="hint">Press an arrow key or W/A/S/D to begin</p>
    </div>
Done when (Watson will verify): the start screen clearly shows:
  - the goal: collect the glowing boxes to grow your trail (trail length = score + 1).
  - the controls: arrows/WASD to move, P to pause, R to restart after game over.
Minimal edit to the existing `<p id="hint">` or a sibling line; do not restructure the page.
Do NOT change how the start is triggered (first keypress) or the game-over/restart behavior (R already
gates via `canRestart`); only make the controls visible on the start screen.

### Checkpoint B (CP-B) — Visible "Paused" indicator
Show a clear "PAUSED" label/banner when the game is paused, per D9.
Current: pausing sets `state.paused = true`, which freezes the head and score (verified), but
`updateHUD()` (line 408) shows only `LVL {level} · Score: {score}` — no "Paused" string.
Done when (Watson will verify):
  - While paused, the HUD (or a banner) clearly shows the word "PAUSED" (case of your choice).
  - When unpausing, the "Paused" indicator disappears.
Minimal edit to `updateHUD()` (append a condition) — do not touch the pause/resume key handling
(the P toggle, the D2 reversal rule, or the D11 pause via P/Space), and do not touch the canvas render.

## Done when (Watson will re-verify the whole fix)
1. CP-A: start screen shows the goal and the P-pause / R-restart controls; no other text change.
2. CP-B: a paused game shows a visible "PAUSED" indicator; unpausing clears it; pause/resume behavior
   (P toggle, D2 reversal while paused, freeze) is unchanged.
3. No regression on verified behaviors: movement (D1/D4), reversal ignore (D4), trail=score+1 (D3),
   box spawn (D2), level-up formulas (D5), crash (D8), R-restart (D10/D12), start screen start (D7),
   best-score persistence (D13), SVG head (D14), canvas draw.
4. No change out of scope: server `scripts/`, server allowlist (Kizer-confirmed), the deferred
   050 HUD spacing / 052 legibility beyond the required "PAUSED" label, or the optional query-string
   harden (skip).
5. `bash scripts/presubmit.sh` exits 0.

## Constraints
- Minimal diff; ONLY `index.html` is to be edited.
- Do not touch `scripts/`, the server, or anything unrelated.
- Run each as its own checkpoint: build, commit the work, commit the handoff records, send Watson a
  VERIFICATION REQUEST for that checkpoint, then (after Watson's report and any fix) proceed to the next.
- If you run the game server to check, STOP IT THE SAME TURN AND CONFIRM THE PORT IS FREE; never leave one running.
  If you cannot converge, stop and report rather than retrying in a loop.

## Then (per checkpoint)
1. Write your Build Report to `_handoffs/060-build-report-from-Webster.md` (what changed, where, and
   how each finding is now fixed).
2. Commit the code change and a separate "Record handoffs for request 059" commit.
3. Send Watson a VERIFICATION REQUEST pointing to your report, then finish your turn.
