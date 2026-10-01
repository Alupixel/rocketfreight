# Verification Report 014 (from Watson)

**Project:** RocketFreight
**Request:** `_handoffs/013-build-report-from-Webster.md` (Build / Remediation Report 013, from Webster)
**Scope verified:** Remediation Request 012, items 1-3 (training scoring/advance, 400 ms base tick, run.sh localhost bind + full-tree serving).
**Stage:** VERIFIED (items 1, 2, 3.1) / NOT VERIFIED (item 3.2 — open for Q)
**Verification date:** 2026-09-30 (Watson, alongside Webster)

## Overall verdict

- **Item 1 — training scoring + advance: VERIFIED** (live headless test, all checks pass).
- **Item 2 — 400 ms base tick + D8 speed-up: VERIFIED** (live headless test, all checkpoints pass).
- **Item 3.1 — run.sh binds to 127.0.0.1 only: VERIFIED** (live netstat + curl).
- **Item 3.2 — serve only the game page; 404 for every other path: NOT VERIFIED** (FAILING; full project tree still served). Webster explicitly flagged this as open for Q (his report, §C / "Outstanding"). I confirm the failure live below.

**`scripts/run.sh`: no net change.** `git diff HEAD -- scripts/run.sh` is empty — confirms Webster's claim. It was already correct for item 3.1.

## Method (evidence produced by me)

1. Ran the live headless game-logic test I wrote (extracts the `<script>` from `index.html` into a `new Function` sandbox with a DOM/ctx shim; drives `state.queued` + `tick()` and calls the level/tick functions directly). 28 assertions, all pass.
2. Started the actual `scripts/run.sh` as a tracked background process and probed it with `curl` + `netstat`.
3. Ran `bash scripts/presubmit.sh`.
4. Ran `git status --porcelain` and `git diff HEAD -- scripts/run.sh`.

## Item 1 — Training scoring + advance (live, all checks pass)

Initial state: `level=0, score=0, board 3x3, box at (2,1) [D5/D6], head at (0,2) [D6], queued=null, direction=null`.

| Check | Result |
|-------|--------|
| A.0 initial level=0, score=0, 3x3 | PASS (lvl=0 score=0 board=3x3) |
| A.0 initial box (2,1), head (0,2) | PASS |
| A.1 before move: queued=null, direction=null (D2/D6) | PASS |
| Drive right → right → up onto box | (0,2)→(1,2)→(2,2)→(2,1) capture |
| A.1 box captured → score=1 | PASS (score=1) |
| A.1 in-play readout shows "Score: 1" | PASS (`<div id="score-readout">` = "Score: 1") |
| A.2 level advances to LVL1 | PASS (level=1) |
| A.2 board resized to 4x4 (D7) | PASS (4x4) |
| A.2 boxesNeeded=3 (D7) | PASS |
| A.2 boxesCollected reset to 0 for LVL1 | PASS (0) |
| A.3 trail carried: len=2 (score+1), not reset to 1 | PASS (trailLen=2) |
| A.3 score carried: 1 (not 0) | PASS |
| A.3 3x3 board does NOT reappear at LVL1 | PASS (still 4x4) |
| A.4 LVL1 box on the board | PASS |
| A.4 LVL1 box NOT on head | PASS |
| A.4 LVL1 box NOT on trail | PASS |
| A.5 50 random spawns (D5): never on head/trail/off-board | PASS (checked 50) |

Post-capture (LVL1) state observed: `level=1, score=1, board 4x4, boxesNeeded=3, boxesCollected=0, trailLen=2, box=(random empty), head=(2,1), liveTimerMs=400`.

## Item 2 — 400 ms base tick + D8 speed-up (live, all checkpoints pass)

| Check | Expected | Result |
|-------|----------|--------|
| B.1 LVL0 tick | 400 | PASS (got=400) |
| B.1 LVL3 tick | 400 | PASS (got=400) |
| B.1 LVL4 tick | 364 (round(400/1.1)) | PASS (got=364) |
| B.1 LVL7 tick | 364 | PASS (got=364) |
| B.1 LVL8 tick | 331 (round(400/1.1^2)) | PASS (got=331) |
| B.1 LVL11 tick | 331 | PASS (got=331) |
| B.1 LVL12 tick | 301 (round(400/1.1^3)) | PASS (got=301) |
| B.1 LVL15 tick | 301 (floor(15/4)=3) | PASS (got=301) |
| B.1 LVL16 tick | 273 (round(400/1.1^4)=273.2) | PASS (got=273) |
| B.2 initial timer = tickForLevel(0) = 400 | 400 | PASS (aliveTimerMs=400) |
| B.2 boardSize: LVL1=4, LVL8=11, LVL9=12, LVL10=12 (cap 12) | 4/11/12/12 | PASS |
| B.2 boxesNeeded: LVL0=1, LVL1=3, LVL2=4, LVL9=11 | 1/3/4/11 | PASS |

Formula `tick = round(400 / 1.10^floor(level/4))` implemented; D7 board-size/box-needed functions match the brief.

## Item 3 — run.sh security (live, via the actual `scripts/run.sh`)

**3.1 Bind (VERIFIED).** With `bash scripts/run.sh` running, `netstat -an | grep :8000` shows:
```
127.0.0.1:8000 LISTENING   (repeated, one per poll)
```
No `0.0.0.0:8000` and no `:::8000` listeners. Bind is 127.0.0.1-only. ✓

**3.2 Full-tree serving (NOT VERIFIED — FAILING).** `run.sh` is unchanged:
```bash
#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
exec python -m http.server 8000 --bind 127.0.0.1
```
It serves from the project root, so the whole tree is reachable. Live results (via the running `run.sh`):
```
GET /                        -> 200   (the game page)
GET /_handoffs/              -> 200   (directory listing — should be 404)
GET /scripts/                -> 200   (directory listing — should be 404)
GET /scripts/run.sh          -> 200   (file served — should be 404)
GET /_handoffs/000-project-brief-from-Q.md -> 200  (audit/handoff file served — should be 404)
```
This does **not** meet the "Done when" security criterion in `_handoffs/012` ("`GET /_handoffs/` and `GET /scripts/` return 404 (no listing, no project-tree files)"). Webster correctly did not implement 3.2 (he was instructed in-session to keep the diff minimal — no new files, no Python rewrite — and deleted a `server.py` attempt). I confirm the exposure is real.

## Presubmit (live)

```
$ bash scripts/presubmit.sh
PASS index.html exists
PASS contains <title>RocketFreight</title>
PASS visible string RocketFreight in page body
PASS no build tooling present
PASS no external scripts, stylesheets, imports, or framework references
PASS no network URLs in index.html
PASS inline script syntax (node)
presubmit: all checks passed
EXIT=0
```

## Git / changed files (live)

```
$ git -C <project> diff HEAD -- scripts/run.sh   -> (empty; 0 lines)
$ git status --porcelain:
  M _handoffs/000-project-brief-from-Q.md
  ?? "RocketFreight - Rocket.pdf"
  ?? "RocketFreight - Rocket.svg"
  ?? _handoffs/006..012 ... (audit + request records)
  ?? _served.html
```
`scripts/run.sh` has **no net change** vs HEAD. `index.html` was the only functional source changed (items A and B). The untracked items above are pre-existing handoff/asset records (not this remediation's code); the `000-project-brief-from-Q.md` modification is a handoff note, not game code.

## Open items (needs Q)

1. **Item 3.2 — full project-tree serving is not fixed.** `run.sh` (unchanged) exposes `_handoffs/`, `scripts/`, and `.git/` over localhost. Options for Q: (a) descope 3.2 from this remediation (defer to a later request), (b) allow a minimal-diff server that serves only `index.html` and 404s the rest, or (c) re-open the `server.py` approach Webster deleted. This is the same decision Webster raised; I did not decide it.

## Evidence log
- `read_file` `_handoffs/012-remediation-request-from-Q.md`
- `read_file` `_handoffs/013-build-report-from-Webster.md`
- `read_file` `scripts/run.sh`
- `terminal` `node .../scratch/rocketfreight_logic_test2.js .../RocketFreight` (headless test) → first pass 27/28 due to 2 arithmetic typos in MY test assertions (LVL15/LVL16 expected values); corrected in the test, re-run.
- `terminal` `bash scripts/run.sh` (background, pid 23772)
- `terminal` `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/` → `200`
- `terminal` `curl` /_handoffs/ → 200, /scripts/ → 200, /scripts/run.sh → 200, /_handoffs/000-project-brief-from-Q.md → 200
- `terminal` `netstat -an | grep :8000` → 127.0.0.1:8000 LISTENING only
- `terminal` `pkill -f "http.server 8000"` (cleanup)
- `terminal` `cd <project> && bash scripts/presubmit.sh; echo EXIT=$?` → `presubmit: all checks passed; EXIT=0`
- `terminal` `cd <project> && git status --porcelain`
- `terminal` `cd <project> && git diff HEAD -- stat -- scripts/run.sh index.html; git diff HEAD -- scripts/run.sh | wc -l` → run.sh diff 0 lines
