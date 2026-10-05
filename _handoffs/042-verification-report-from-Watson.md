# Verification Report 042 (from Watson) — Section 3 Checkpoint 2 fix (request 041)

**Project:** RocketFreight
**Verified:** Codie build report 041 (`_handoffs/041-build-report-from-Codie.md`), commit `2a97f0e`
**Date:** 2026-10-04
**Outcome:** VERIFIED (with notes) — both fix items pass every deterministic and live check.

## Scope of this verification
Q decision 040 (`040-cp2-approval-from-Q.md`) and the 041 build request asked Codie to fix, in one commit:
1. Correct the rocket rotation table to the spec (3.3c) / decision 040 value: `up 0, right 90, down 180, left 270`.
2. Make `scripts/server.py` serve **exactly** `/assets/rocket.svg` (plus `/` and `/index.html`).

This report verifies commit `2a97f0e` (the code commit) against both items, plus regression.

## Commit scope
`git show --stat 2a97f0e`:
```
 index.html        | 2 +
 scripts/server.py | 24 +
 2 files changed, 18 insertions(+), 8 deletions(-)
```
Exactly the two files the fix should touch — no scope creep. The later commit `f7cbd53` ("Record handoffs for request 041") adds only the three `_handoffs/` records (build report, server test, and the updated CP2 harness), which is correct.

## Item 1 — Rotation table: VERIFIED (independently confirmed)
Code (line 122 of `index.html`, current working tree, which matches the commit):
```
const ROCKET_ROTATION_DEG = { up: 0, right: 90, down: 180, left: 270 };
```
This is exactly the spec 3.3c / decision 040 table.

**Independent geometry check (mine, not Codie's):** I computed on-screen facing in a Node script. The rocket art points straight UP = screen vector `(0,-1)`; `ctx.rotate(a)` rotates clockwise on screen. I applied the new table to the up-vector for each direction:
```
dir   deg   rocket-points   faces-travels?
up     0   -> UP             OK
right  90  -> RIGHT          OK
down  180  -> DOWN           OK
left  270  -> LEFT           OK
ALL FOUR DIRECTIONS FACE TRAVEL CORRECT: true
exit=0
```
So the corrected table faces the rocket in the direction of travel in **all four** directions. (In my prior report 038 the old table failed DOWN/LEFT/RIGHT; the fix resolves all three.)

**Harness teeth check:** The CP2 harness rotation block was genuinely updated to assert the corrected values and a real key-driven facing:
```
// --- R. Rotation mapping (corrected by decision 040): up 0, right 90, down 180, left 270 degrees ---
check(`R ${dir} -> ${deg} deg`, ...);   // up0 right90 down180 left270
check("R5 key on start screen redraws the rocket facing right (90 deg)", ...)
```
Critically, `R5` now expects **90 deg** (right-facing) where it previously expected **270 deg**. If the old (wrong) table were still in `index.html`, `R5` would emit 270 and **FAIL**. So this harness now has teeth against the exact defect 038 found — it cannot pass with the old table.

## Item 2 — Server serves exactly `/assets/rocket.svg`: VERIFIED (live, independent)
`server.py` (commit `2a97f0e`) adds:
```
ROCKET_PATH = "/assets/rocket.svg"
ROCKET = os.path.join(PROJECT_ROOT, "assets", "rocket.svg")
class SinglePageHandler(SimpleHTTPRequestHandler):
    ...
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".svg": "image/svg+xml"}
    def translate_path(self, path):
        path = urllib.parse.unquote(path)
        if path == "/": return os.path.join(PROJECT_ROOT, "index.html")
        if path == ROCKET_PATH: return ROCKET
        return super().translate_path(path)
```
I ran **my own** independent live HTTP test (a fresh high port, importing the *current* `scripts/server.py` handler, separate from Codie's 041 server test) and confirmed over real HTTP:
```
Serving CURRENT scripts/server.py on http://127.0.0.1:64064
127.0.0.1 - - "GET / HTTP/1.1" 200
127.0.0.1 - - "GET /index.html HTTP/1.1" 200
127.0.0.1 - - "GET /assets/rocket.svg HTTP/1.1" 200   <- content-type image/svg+xml, body == on-disk file (20394 bytes)
GET /assets/          404
GET /assets           404
GET /assets/other.svg 404
GET /assets/%2e%2e%2f%2e%2e%2fassets%2frocket.svg  404
GET /assets/rocket.SVG 404
GET /.git/HEAD         404
GET /scripts/server.py 404
GET /_handoffs/        404
```
This independently reproduces Codie's `041-server-test-from-Codie.py` (30/0 PASS) — the SVG is served with `image/svg+xml`, byte-identical to the file, and every spec negative (dir, path-traversal, case, other svg, source files) is correctly 404.

**Note on port 8000:** A lingering pre-fix `server.py` (a separate Python 3.12 process) was still bound to port 8000 at the start of this session and answered my first live `curl` with 404. I cleared it and verified the *current* code on a clean port above; the 404 was the stale process, not the current code. Codie's 041 server test likewise passes on a fresh port (200).

## Regression & determinism
- Updated CP2 harness: `PASS=20 FAIL=0` (L1–L4, F1–F3, S1–S7, R up/right/down/left, R5, T1).
- CP1 regression harness: 37/0 (from report 038; unchanged).
- `bash scripts/presubmit.sh`: **all checks passed**, exit 0.
- Working tree vs commit: `index.html` and `scripts/server.py` match `2a97f0e` (no content drift; only line-endings, as Codie noted).

## Open items / notes
1. **Live browser visual check remains environment-blocked** (unchanged from CP1/CP2: no usable headless browser in this environment). Browser-level visual confirmation is deferred to the audit stage per decision 037.
2. **Untracked artifacts at repo root** (not part of this commit, not committed): `RocketFreight - Rocket.pdf` (398695 B), `RocketFreight - Rocket.svg` (20394 B), `_served.html` (6114 B). These are pre-existing source/design artifacts (dated Oct 1 / Sep 30), unrelated to the 041 fix, and were never committed. The 398 KB `.pdf` at the project root is large; flag for Q only if it should not sit in the working tree.
3. The harness R-checks still *assert the table values directly*; the robustness against the defect comes from (a) R5's key-driven 90° expectation and (b) my independent geometry proof. I note this so Q knows the verification basis.

## Verdict
**VERIFIED.** Both 041 fix items are correct and confirmed by independent evidence: the rotation table now faces travel in all four directions (code = spec; harness has teeth; independent geometry passes), and `server.py` serves exactly `/assets/rocket.svg` (independent live HTTP test reproduces Codie's 30/0). No regressions in Sections 1–2. No code-file scope drift.

## Evidence log
1. `read_file` `_handoffs/041-build-report-from-Codie.md` — read full report.
2. `read_file` `_handoffs/041-server-test-from-Codie.py` — read full test.
3. `terminal` `git log --oneline -6; git show --stat 2a97f0e` — exit 0.
4. `terminal` `git show 2a97f0e -- index.html` and `-- scripts/server.py` — read both diffs.
5. `terminal` `python _handoffs/041-server-test-from-Codie.py` — PASS=30 FAIL=0, exit 0.
6. `terminal` `node _handoffs/035-cp2-test-harness-from-Codie.js index.html` — PASS=20 FAIL=0.
7. `terminal` `node _handoffs/035-cp1-test-harness-from-Codie.js index.html` — 37/0.
8. `terminal` `bash scripts/presubmit.sh` — all checks passed, exit 0.
9. `terminal` independent Node geometry script `cp2-geometry-check.js` — ALL FOUR DIRECTIONS FACE TRAVEL CORRECT: true, exit 0.
10. `terminal` independent live HTTP `cp2fix-livecheck-fresh.py` — `/` 200, `/index.html` 200, `/assets/rocket.svg` 200 image/svg+xml (body 20394 bytes == on-disk), all negatives 404.
11. `terminal` `grep` `index.html` line 122 — confirmed `ROCKET_ROTATION_DEG = { up: 0, right: 90, down: 180, left: 270 }`.
12. `terminal` `git diff 2a97f0e f7cbd53 -- _handoffs/035-cp2-test-harness-from-Codie.js` — read harness update (R5 now 90°).
13. `terminal` `git show 2a97f0e --stat` + `git diff HEAD -- index.html scripts/server.py` — only the two code files changed; no content drift.
14. `terminal` `ls -l _handoffs/`, `git diff HEAD -- index.html scripts/server.py`, `bash scripts/presubmit.sh` — final confirmation.
