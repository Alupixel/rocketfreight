# Verification Report 032 (from Watson) — Remediation Request 030, F1

**Project:** RocketFreight
**Request:** `_handoffs/030-remediation-request-from-Q.md`
**Build report:** `_handoffs/031-build-report-from-Webster.md` (Webster)
**Commit verified:** `2dd49c6` "Fix F1: cap boxesNeededForLevel and guard against a null box"
**Outcome:** VERIFIED. Both checkpoints pass and the full-board crash is eliminated. One flagged discrepancy (`boxesNeededForLevel(100)`) is confirmed and explained below.

## Scope check (minimal diff)
`git -C . show 2dd49c6 -- index.html` — exactly five edits, all in `index.html`:
1. `+const BOXES_CAP = BOARD_CAP * BOARD_CAP;` (new constant)
2. `boxesNeededForLevel` → `Math.min(level === 0 ? 1 : level + 2, BOXES_CAP)`
3. `spawnBox()` → `state.box = candidates.length ? candidates[...] : null;` (sentinel, not `undefined`)
4. `tick()` → `if (state.box && sameCell(next, state.box))`
5. `draw()` → `if (state.box) fillCell(state.box, COLORS.box, 30);`

Nothing else touched. `boardSizeForLevel`, `resizeBoard`, `advanceLevel`, scoring, key handling, and overlays are unchanged. Matches the approved reference code for CP1 and CP2 verbatim.

## Evidence — independent verification

I ran my own harness (scratch, not committed) that runs the **real inline `<script>` from `index.html` in a Node VM with a mocked canvas/DOM** — so it exercises the shipped code, not a copy. 38 checks; all pass except one intentional detection of the flagged discrepancy.

### Checkpoint 1 — cap `boxesNeededForLevel`
- `boxesNeededForLevel(0) === 1` ✓
- `boxesNeededForLevel(9999) === 144` ✓
- `boxesNeededForLevel(1000000) === 144` ✓
- levels 0..12 unchanged from old `level+2`/`1` behavior ✓
- level 142/143/144 all hit the 144 cap ✓
- `boardSizeForLevel(200) === 12` (untouched), `boardSizeForLevel(1) === 4` ✓

### Checkpoint 2 — guard against an undefined/null box (core of the fix)
- Forced a full 3x3 board (head + trail occupy all 9 cells, 0 empty cells), called `spawnBox()` → `state.box === null`, **not** `undefined` ✓
- `draw()` does NOT throw when `state.box === null` ✓
- `draw()` does NOT throw when `state.box === undefined` (the exact pre-fix crash value) ✓
- `fillCell(undefined, …)` throws → confirms the old unguarded `draw()` WOULD have crashed ✓
- `tick()` with `state.box === null` does NOT throw (capture-check guard) ✓
- Non-capture move: head moved, trail length = `1 + score` (D3 invariant held) ✓
- Capture: head moves onto box, score+1, trail grows to 2, `boxesCollected`+1, box re-spawns ✓
- Level advance LVL0 3x3 → LVL1 4x4, `boxesNeeded=3`, `boxesCollected` resets to 0, box re-spawns ✓

### No regression (independent)
- No external scripts/URLs/imports in `index.html` (re-check, not trusting presubmit).

### Presubmit
```
PASS index.html exists
PASS contains <title>RocketFreight</title>
PASS visible string RocketFreight in page body
PASS no build tooling present
PASS no external scripts, stylesheets, imports, or framework references
PASS no network URLs in index.html
PASS inline script syntax (node)
presubmit: all checks passed
```
`bash scripts/presubmit.sh` → exit 0 ✓

## The flagged discrepancy: `boxesNeededForLevel(100)`

**Confirmed.** Webster implemented the request's own reference formula verbatim:
`Math.min(level === 0 ? 1 : level + 2, 144)`.
My harness runs the real code and returns:
- `boxesNeededForLevel(100) = min(102, 144) = 102`
- `boxesNeededForLevel(9999) = min(10001, 144) = 144`

The request's "Done when" text (030, lines 35–36) says both `(100)` and `(9999)` equal **144**. That text is the inaccuracy, **not the formula**. The formula Webster used is exactly the one Q put in the approved reference code. I did not change any code to satisfy a prose line that contradicts the approved code.

Recommendation to Q: the acceptance text should read "boxesNeededForLevel(100) = 102; boxesNeededForLevel(9999) = 144". The cap behavior it is meant to describe (never exceed 144) is correct. No code action needed.

## Note on the `tick()` guard (Webster's "level two" addition)

Webster flagged guarding `tick()`'s capture check as beyond the two lines named in the reference, and asked for scope confirmation. I confirm it is **in-scope and necessary**, not optional. My harness shows that with `state.box === null`, the old line `if (sameCell(next, state.box))` throws (`sameCell` reads `state.box.col`) **before** `draw()` ever runs — so the request's reference (`if (state.box) fillCell(...)`) alone would not stop the crash; the same frame would still throw at `tick()`. The one-line `state.box && …` guard is the same cause, same pattern, and completes the fix. I endorse it.

## Out of scope — confirmed untouched
F2/F3 left as-is; F4/F5/F6 not touched. No edits to `scripts/`, the server, or anything outside `index.html`.

## Open items
1. `boxesNeededForLevel(100)` acceptance-text discrepancy — confirmed above; Q to decide whether to correct the 030 text. No code change.
2. The `tick()` guard is a one-line, same-cause addition — confirmed in-scope. No action.
3. **Push not possible: no git remote is configured on this repo** (`git remote -v` → empty). I verified the code but cannot push. I did **not** force-push or push anywhere. Report to Q.

## Verification conclusion
The F1 fix is complete and correct. The full-board crash mechanism is eliminated: `spawnBox()` can no longer leave `state.box` undefined (sentinel `null`), and every dereference site (`draw()`, `tick()`) is guarded so a null box cannot throw in the render loop. The cap keeps required boxes bounded at board capacity. The single "failed" check in my harness is the intentional detection of the `(100)` prose discrepancy, which I have resolved in favor of the approved formula.

## Learning
Reviewed `Learning.md` before this verification; nothing new to add — my harness approach (run the real inline script in a VM with a mocked canvas) is the reliable way to verify DOM/canvas code.

---
## Evidence log
1. `ls` + `find` for `_handoffs/` and new `.md` files (locate handoffs).
2. `read_file _handoffs/031-build-report-from-Webster.md`
3. `read_file _handoffs/030-remediation-request-from-Q.md`
4. `git -C . log --oneline -5 && git -C . status && git -C . diff --stat`
5. `read_file index.html`
6. `git -C . show 2dd49c6 --stat && git -C . show 2dd49c6 -- index.html`
7. `read_file scripts/presubmit.sh`
8. `node -v` + grep of 028 audit report (context)
9. `echo TMPDIR` + `ls scratch` + `bash scripts/presubmit.sh` (first run, exit 0)
10. `write_file` scratch harness `watson-f1-verify.js` (v1 — syntax error, discarded)
11. `write_file` scratch harness `watson-f1-verify2.js`
12. `node watson-f1-verify2.js` (failed: `canvas.getContext` mock missing)
13. `patch` harness — add `getContext` to board mock
14. `node watson-f1-verify2.js` (failed: `ctx.restore` not mocked)
15. `patch` harness — broaden canvas-mock Proxy to no-op any member
16. `node -e` debug of VM context keys (found `const state` is lexical, not a property)
17. `patch` harness — expose state via `window.__state`, re-run
18. `node watson-f1-verify2.js` (33 pass / 4 fail — my own test-expectation errors)
19. `read_file _handoffs/030-remediation-request-from-Q.md`
20. `patch` harness — correct non-capture trail-length expectation
21. `patch` harness — add capture test + fix level-advance setup
22. `read_file` harness (verify no duplicate `const before`)
23. `patch` harness — remove duplicate `const before`
24. `node watson-f1-verify2.js` (final: **38 pass, 1 fail** — the flagged `(100)` discrepancy only)
25. `bash scripts/presubmit.sh` (fresh run, exit 0)
26. `git -C . status --short && git -C . log --oneline -3 && git -C . show 2dd49c6 -- index.html`
27. `search_files` handoff numbers (confirm next number = 032)
28. `read_file _handoffs/031-build-report-from-Webster.md`
29. `ls _handoffs/ | grep -E '^[0-9]+' | sort`
30. `git -C . remote -v && git -C . symbolic-ref HEAD && git -C . branch -a` (no remote)
31. `write_file _handoffs/032-verification-report-from-Watson.md`
