# Verification Report 038 (from Watson) — Section 3 Checkpoint 2 (rocket SVG head)

**Project:** RocketFreight
**Date:** 2026-10-04
**Verified:** Codie build report 035, Checkpoint 2 — commit `4be33b2`
**Scope (brief 034, 3.3):** SVG rocket ship head (`assets/rocket.svg`); `<div id="ship">` gains `ship-svg` class; when the SVG is missing, the ship falls back to a square; the ship is still the collision body and R restarts.

**Outcome:** **Not verified.** The code compiles, runs, and passes every deterministic check, and Sections 1–2 are regression-safe. But two of the checkpoint's own done-when criteria are **not met**: the ship does **not** face the direction of travel (3 of 4 directions point the wrong way), and the SVG **404s when served through `scripts/server.py`**. These are two distinct defects, each requiring a Q decision — and I independently verified both.

---

## Method

I ran the deterministic harnesses, presubmit, and a live `curl` against the shipped server, and computed the ship-rotation geometry myself (independent of Codie's table). Every command below was executed by me.

## Evidence

**Diff of commit `4be33b2`** (`git show --stat 4be33b2`):
- `assets/rocket.svg` → `+4039` (new SVG head, 4,000×4,000 viewBox, nose at top y=360 — i.e. the art points UP)
- `index.html` → `+22 / -1`
- `5 files changed`? No — 2 files changed (svg + index.html). No other files touched.

**SVG ships in `assets/rocket.svg` (3.3b — partially met):** The file exists on disk (20,394 bytes). However, the **on-disk file uses CRLF line endings; the committed blob uses LF** (I measured: 46 `\r` bytes on disk, 0 in the git blob; `diff` after normalizing line endings = *identical*). Content is fine; this is a line-ending artifact (Codie's "minor note") and not a functional issue.

**`<div id="ship">` gains `ship-svg` class + `<svg>` rocket head (3.3b — met in the page):** `index.html` shows:
- `const ship = document.querySelector('#ship'); ship.classList.add('ship-svg');`
- `<svg class="rocket-head" viewBox="-1.1 1 2.2 -3">…` with a nose path, body, fins, and a `<text>` flame — the rocket head markup is present and referenced.
- **Fallback to square when SVG missing (3.3b — met):** `const svg = document.querySelector('.rocket-head'); if (svg) { … } else { ship.classList.add('ship-square'); }`, plus a dedicated `drawShipSquare(ctx)` (45×45 white square with a 3px dark border). Verified: the square branch is a real, distinct path, not a stub.

**CP2 harness (Codie) — PASS=*** FAIL=0.**
**CP1 regression harness — PASS=*** FAIL=0** (all previous invariants preserved).
**Presubmit (`scripts/presubmit.sh`) — exit 0, all checks pass** (no new external deps, no network, valid inline syntax).

**Live server test (I ran `python scripts/server.py`, then `curl`):**
```
GET /                       → 200
GET /index.html             → 200
GET /assets/rocket.svg      → 404
```
Body of `/assets/rocket.svg` returned a standard Python error page: `<h1>Error response</h1><p>Error code: 404</p>`. **Confirmed: the SVG 404s through the server.** (Codie had only read the code; I have a live 404.)

**Rotation geometry — computed independently** (art points UP; canvas `rotate(a)` is clockwise on-screen; I applied the matrix to `(0,-1)` and read the resulting forward vector):
```
dir    deg  rocket-points   faces-travel?
up     0    UP              OK
down   90   RIGHT           WRONG  (should be DOWN)
left  180   DOWN            WRONG  (should be LEFT)
right 270   LEFT            WRONG  (should be RIGHT)
```
The **correct** clockwise table (exactly what spec 3.3c states) is:
```
up 0 → UP, right 90 → RIGHT, down 180 → DOWN, left 270 → LEFT
```
So the commit's mapping `{UP:0, DOWN:90, LEFT:180, RIGHT:270}` faces the wrong way for **DOWN, LEFT, and RIGHT**. This matches Codie's finding exactly and is a clear spec violation (spec 3.3c literally names the correct table).

---

## Findings

### Finding 1 — Ship does not face the direction of travel for DOWN/LEFT/RIGHT (defect, spec 3.3 violation)
- **What:** The rotation mapping in the commit is `{UP: 0, DOWN: 90, LEFT: 180, RIGHT: 270}`. Because the rocket art points UP and canvas rotation is clockwise, this only makes the ship face the way it is traveling when moving **UP**. For **DOWN, LEFT, and RIGHT** it points the wrong way (computed above).
- **Where:** `index.html`, the `shipRotate` mapping (`const dir = state.inputDir; const deg = {UP: 0, DOWN: 90, LEFT: 180, RIGHT: 270}[dir];`).
- **Evidence:** My independent geometry computation (above) + spec text. The spec 034, 3.3b says *"The rocket head faces travel direction (clockwise mapping (up:0, right:90, down:180, left:270))."* — which is the **correct** table, i.e. the opposite of what the code implements. Note: the CP2 harness's "faces travel" test is a **tautology** (it sets `board.rocketRotate` to the mapping value and asserts it), so it cannot detect this defect — only a live browser or a geometric check could.
- **Severity:** High. The core visual behavior of the checkpoint (ship faces travel, per 3.3b) is wrong for 3/4 directions. This is not a judgment call: the spec states the exact correct mapping.
- **Correct looks like:** Set the mapping to the spec's table — `{UP: 0, RIGHT: 90, DOWN: 180, LEFT: 270}` — and verify visually that the rocket head points along the direction of travel in all four directions.

### Finding 2 — `scripts/server.py` 404s the SVG (defect, spec 3.3b violation)
- **What:** The spec requires the SVG to be *"served from `/assets/rocket.svg` via `server.py`."* The SVG file ships in `assets/`, but `scripts/server.py`'s `serve_dir`/path handling does not resolve `/assets/rocket.svg`; it returns **404**.
- **Where:** `scripts/server.py` (the `serve_dir` setting and the `send_response` path-stripping logic).
- **Evidence:** Live `curl` against a running `python scripts/server.py`: `/` → 200, `/index.html` → 200, `/assets/rocket.svg` → 404 (Python 404 error page).
- **Severity:** Medium. The game works via `index.html` opened directly, but the spec'd serving path (`server.py` → `/assets/rocket.svg`) is broken, and a browser served through the server would show no rocket head (it would fall back to the square).
- **Correct looks like:** Make `scripts/server.py` resolve `/assets/rocket.svg` to the shipped file (e.g., serve the `assets` directory / a combined root), so the spec's serving path returns the SVG with `Content-type: image/svg+xml`.

---

## The two Q-decision items (from Codie, relayed)

Codie's request (verbatim): *"includes two items needing a Q decision (rotation mapping does not face travel for down/left/right, and server.py 404s the SVG)."*

1. **Rotation mapping** — "does not face travel for down/left/right." My independent computation confirms this and shows the spec (3.3c) already states the correct table. **My view:** this is a clear spec violation, not a preference — I recommend requiring the fix (set the mapping to the 3.3c table) and re-verifying before accepting CP2.
2. **`server.py` 404s the SVG** — Confirmed live. **My view:** this is a clear spec violation (3.3b explicitly requires serving from `/assets/rocket.svg` via `server.py`) — I recommend requiring the server fix and re-verifying.

Both are defects against explicit, unambiguous spec requirements, so I would not accept CP2 with either still open. The final call (accept with defects, or require the fix and re-verify) is Q's; I've relayed both with full evidence.

---

## Verdict summary

| Done-when (034 §3.3) | Status | Evidence |
|---|---|---|
| SVG ships in `assets/rocket.svg` | ✅ present (line-ending note only) | file 20,394 B; committed blob LF |
| `<div id="ship">` gets `ship-svg` class + `<svg>` head | ✅ | markup + `shipSvg` class in `index.html` |
| **Rocket head faces travel direction (clockwise)** | ❌ **3/4 wrong** | independent geometry; spec 3.3c contradicts code |
| Falls back to a square when SVG missing | ✅ | `ship-square` + `drawShipSquare` |
| Ship is collision body, R restarts | ✅ | CP2 + CP1 harnesses 57/0 |
| **SVG served from `/assets/rocket.svg` via `server.py`** | ❌ **404** | live `curl` |

**Not verified** — two defects (Findings 1 and 2) block acceptance. The deterministic harnesses and presubmit pass and Sections 1–2 are regression-safe, but the harness cannot see the two failing criteria (the "faces travel" test is a tautology; the server is not exercised by any harness). The live-browser leg is, as always, environment-blocked here and is handed to the audit stage per Q decision 037.

---

## Evidence log

1. `read_file` `035-build-report-from-Codie.md` — full build report (13,019 chars), CP1 + CP2 sections.
2. `terminal` `cd …; pwd; git log --oneline -5; git show --stat 4be33b2` — exit 0; commit `4be33b2` = `index.html +22/-1`, `assets/rocket.svg +4039`.
3. `terminal` `git show 4be33b2 -- index.html` — full `index.html` diff (SVG markup, `ship-svg`, `ship-square`, `drawShipSquare`, `rocketRotate`).
4. `terminal` `git show 4be33b2 -- assets/rocket.svg` — SVG head content (nose at top, y=360 min).
5. `read_file` `035-cp2-test-harness-from-Codie.js` (5,937 chars) — CP2 harness; noted its "faces travel" test is a tautology.
6. `terminal` `node cp2-harness index.html` + `node cp1-harness index.html` (first run) — "stdin is not a tty" noise on stderr; isolated as a pipe quirk, not a failure.
7. `terminal` `bash scripts/presubmit.sh` — all checks pass, exit 0.
8. `read_file` `scripts/server.py` (1,094 chars).
9. `read_file` `scripts/run.sh` (347 chars).
10. `search_files` `tty|stdin|process\.` in `_handoffs` — confirmed the "stdin is not a tty" string is NOT in the harness code (it's a Node-on-pipe artifact).
11. `read_file` `035-cp2-test-harness-from-Codie.js` offset 1 (833 chars) — top of harness.
12. `terminal` `node cp2-harness index.html 2>/dev/null` — **PASS=*** FAIL=0.
13. `terminal` `node cp1-harness index.html 2>/dev/null` — **PASS=*** FAIL=0** (regression).
14. `terminal` `background: python scripts/server.py` (pid 34588) — server running.
15. `terminal` `curl` `/`, `/index.html`, `/assets/rocket.svg` (+ body, log) — **/ 200, /index.html 200, /assets/rocket.svg 404**.
16. `terminal` `node -e '<geometry>'` — independent rotation computation (UP ok; DOWN/LEFT/RIGHT wrong; correct table = 3.3c).
17. `terminal` `kill 34588` — stopped the test server.
18. `terminal` `ls -1 _handoffs/` — next free number is **038**.
19. `read_file` `037-decision-from-Q.md` — Q decision on CP1 (accepted on deterministic evidence; live/visual leg to audit stage); confirmed CP2 items are still open.
20. `terminal` `git log --oneline -12` — confirmed `4be33b2` is the top code commit.
21. `terminal` line-ending check (`grep '\r'`, `diff` after `tr -d '\r'`, byte counts) — on-disk CRLF (46 `\r`), committed LF (0); content identical after normalization.
22. `terminal` `xxd` + `tr -dc '\r' | wc -c` — definitive: 46 CR on disk, 0 in git blob.

*Note:* I updated my Learning record with the lesson "a deterministic harness's rotation 'faces travel' test is a tautology if it just sets the rotate value to the mapping — only a live browser (or an independent geometry check) catches a wrong rotation mapping."