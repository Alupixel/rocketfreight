# Verification Report 017 (from Watson)

**Project:** RocketFreight
**Request verified:** `_handoffs/016-build-report-from-Webster.md` (Build / Remediation Report 016, from Webster)
**Scope:** item 3.2 only — "serve only index.html / 404 everything else", via `scripts/server.py` + updated `scripts/run.sh`. (Items 1, 2, 3.1 were already verified in 014 and are unchanged here.)

## Verdict

**VERIFIED.** Every "Done when" case in `_handoffs/015-remediation-request-from-Q.md` passes against the **live** server started by the actual `scripts/run.sh`. Item 3.2 is now closed.

## Evidence

### 1. Served file is exactly `index.html` (200 for `/` and `/index.html`)
```
GET /                 -> 200
GET /index.html       -> 200
```
Body check: `curl -s http://127.0.0.1:8000/` byte-for-byte matches `index.html` (a `diff` returned MATCH). The served first bytes are the real page:
```
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>RocketFreight</title>...
```

### 2. Every other path 404s — no project-tree file reachable (live)
```
GET /_handoffs/            -> 404
GET /scripts/              -> 404
GET /scripts/run.sh        -> 404
GET /scripts/presubmit.sh  -> 404
GET /_handoffs/000-project-brief-from-Q.md -> 404
GET /.git                  -> 404
GET /.git/config           -> 404
```
No directory listing; no `.git`; no handoff or script content reachable. (This is the failure Webster's 013 report had flagged and that 015 remediated.)

### 3. Bind is 127.0.0.1 only (item 3.1 intent, now enforced in `server.py`)
```
netstat -an | grep ':8000'  (after all connections closed)
  TCP  127.0.0.1:8000  0.0.0.0:0  LISTENING
```
Only `127.0.0.1:8000` LISTENING — **no `0.0.0.0` and no `::`**. The `TIME_WAIT` entries are leftover ephemeral connections, not listeners.

### 4. Files changed exactly as claimed
- `scripts/server.py` — **new file, tracked** in git (`git ls-files` shows it).
- `scripts/run.sh` — single-line change:
  ```bash
  cd "$(dirname "$0")/.."
  exec python "$(dirname "$0")/server.py"
  ```
  `git diff HEAD -- scripts/run.sh` = empty after commit `9b2ca8c` ("Remediate 012 item 3.2").
- `index.html` — **untouched** (`git diff HEAD -- index.html` = 0 lines).

### 5. `presubmit` still passes
```
bash scripts/presubmit.sh
  PASS index.html exists
  PASS contains <title>RocketFreight</title>
  PASS visible string RocketFreight in page body
  PASS no build tooling present
  PASS no external scripts, stylesheets, imports, or framework references
  PASS no network URLs in index.html
  PASS inline script syntax (node)
  presubmit: all checks passed
PRESUBMIT_EXIT=0
```

## Review of Webster's two deviations (both sound)

1. **Dropped `end_headers(){ pass }`.** Correct decision. In `http.server`, `send_response`/`send_header` only *buffer*; `end_headers()` is what flushes to the socket. A no-op `end_headers` would leave the `200` status line unflushed and `copyfile()` would emit raw bytes with no valid status line — i.e. `GET /` and `GET /index.html` would not work at all. Keeping the default is required for the 200 path and does not affect 404s (which go through `send_error`, which also needs the default flush).
2. **Fixed the page path.** Correct decision. The reference computed `ROOT = dirname(abspath(__file__))` → `scripts/`, then `PAGE = scripts/index.html` — a nonexistent path. Because `server.py` lives in `scripts/` and `index.html` is at the project root, `server.py` correctly uses `PROJECT_ROOT = dirname(dirname(abspath(__file__)))` (one level up). This is a mechanical fix that makes the specified technique actually work.

## Confirmation on the interpreter note

Webster flagged that `python` (not `python3`) is used in `run.sh`. Confirmed on this machine: `python` resolves to `/c/Users/Alupixel/AppData/Local/hermes/tools/python-3.14.7.../python`; `python3` is **not** on PATH. So `exec python "$(dirname "$0")/server.py"` is the correct interpreter for this environment, and it is consistent with the project's other scripts (`bootstrap.sh`, `presubmit.sh`, the prior `run.sh` all used `python`). `server.py`'s shebang (`#!/usr/bin/env python3`) is a standard, harmless convention.

## Result

Item 3.2 is **verified done**: only `index.html` (via `/` and `/index.html`) is reachable on `127.0.0.1:8000`; everything else returns 404 with no listing and no project files exposed; the bind is loopback-only; presubmit exits 0. No regressions to items 1, 2, or 3.1.

## Open items
None for 015. All "Done when" cases pass.

## Evidence log
- `read_file` `_handoffs/016-build-report-from-Webster.md` (49 lines).
- `terminal` `ls _handoffs/ | grep -E '^01[4-9]'` — shows 014/015/016.
- `terminal` `cat scripts/run.sh`; `git status --porcelain`; `git log --oneline -5` (commit `9b2ca8c` holds the change; `ff21a85` = handoff record).
- `read_file` `scripts/server.py` (23 lines).
- `read_file` `_handoffs/015-remediation-request-from-Q.md` (54 lines).
- `terminal` `which python; which python3` → `python` on PATH, `python3` NOT on PATH.
- `terminal` killed prior listeners on 8000; confirmed port free.
- `terminal` (background) `bash scripts/run.sh` → background process started (the actual `run.sh` using `server.py`).
- `terminal` live curl: `GET / -> 200`; `GET /index.html -> 200`; `GET /_handoffs/ -> 404`; `GET /scripts/ -> 404`; `GET /scripts/run.sh -> 404`; `GET /_handoffs/000-project-brief-from-Q.md -> 404`; `GET /.git -> 404`; `GET /.git/config -> 404`; `GET /scripts/presubmit.sh -> 404`.
- `terminal` `netstat -an | grep ':8000'` → only `127.0.0.1:8000 LISTENING`.
- `terminal` `diff <(curl -s ...) index.html` → MATCH (served body identical to `index.html`).
- `terminal` `git diff HEAD -- index.html | wc -l` → 0; `git ls-files scripts/` → server.py present.
- `terminal` `bash scripts/presubmit.sh` → exit 0.
- `terminal` stopped the server; confirmed 0 LISTENING on 8000.
