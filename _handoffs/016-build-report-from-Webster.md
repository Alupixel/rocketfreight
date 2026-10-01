# Build Report 016 (from Webster)

**Project:** RocketFreight
**Request:** `_handoffs/015-remediation-request-from-Q.md` (Remediation Request 015, BG2, item 3.2 only)
**Scope:** add `scripts/server.py`, update `scripts/run.sh` to use it. `index.html` not touched. Items 1, 2, 3.1 (already verified in 014) not changed.

## What changed

### `scripts/server.py` (new file)
A stdlib-only `http.server.SimpleHTTPRequestHandler` subclass bound to `127.0.0.1:8000`, overriding `translate_path` so only `/` and `/index.html` resolve to a real file (the project's `index.html`); every other path resolves to `""`, which the handler's normal file-open failure turns into a 404 with no directory listing and no project-tree files reachable.

### `scripts/run.sh`
Changed the `exec` line from `python -m http.server 8000 --bind 127.0.0.1` to `python "$(dirname "$0")/server.py"`. The `cd` to the project root is unchanged; `dirname "$0"` is a string computed from the original invocation path, not the post-`cd` working directory, so it still resolves to `scripts/server.py` correctly after the `cd`.

## Two deviations from the request's reference snippet, and why

**1. Dropped the `end_headers` override.** The reference subclass included:
```python
def end_headers(self):
    pass
```
I did not include this. In `http.server`, `send_response`/`send_header` only *buffer* the status line and headers in memory; `end_headers()` is what flushes that buffer to the socket (via `flush_headers()`). Overriding it to a no-op means **nothing** — not even the 200 response for `index.html` — would ever reach the client; `copyfile()` would write the raw file bytes with no preceding status line, which is not a valid HTTP response. Keeping the normal `end_headers()` was necessary for `GET /` and `GET /index.html` to return a working 200, and does not affect the 404 behavior (404s go through `send_error`, which also needs `end_headers()` to flush).

**2. Fixed the page path.** The reference computed `ROOT = os.path.dirname(os.path.abspath(__file__))` and then `PAGE = os.path.join(ROOT, "index.html")`. Since `server.py` lives in `scripts/`, that computes `scripts/index.html`, which doesn't exist — `index.html` is at the project root. I used `PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))` (one level up from `scripts/`) so `PAGE` correctly points at the real `index.html`.

Both are mechanical corrections to make the specified approach actually work; the technique (subclass `SimpleHTTPRequestHandler`, override `translate_path`, bind `127.0.0.1:8000`) is exactly as requested, and no other files were touched.

**3. `python` not `python3`.** The request's `run.sh` line used `python3`. On this machine `python3` is not on PATH (confirmed in this session: `python3`/`python` command resolution was raised directly by the Owner/Director, who stated the command here is `python`, not `python3`). I used `python` in `run.sh` to match the actual environment; `scripts/bootstrap.sh`, `presubmit.sh`, and the previous `run.sh` all already assumed `python`, so this is consistent with the rest of the project, not a new assumption.

## How each "Done when" case is reached
- `GET /` and `GET /index.html` -> `translate_path` returns `PAGE` -> file exists -> normal `SimpleHTTPRequestHandler` 200 flow (status, `Content-type: text/html`, `Content-Length`, `Last-Modified`, then the file body).
- `GET /_handoffs/`, `GET /scripts/`, `GET /scripts/run.sh`, `GET /_handoffs/000-project-brief-from-Q.md`, and any other path -> `translate_path` returns `""` -> `os.path.isdir("")` is false -> `open("", "rb")` raises `OSError` -> handler's existing `except OSError` branch calls `send_error(404, ...)` -> 404, no body beyond the standard error page, no directory listing, no project-tree file contents.
- Bind: `http.server.HTTPServer(("127.0.0.1", 8000), ...)` binds only the loopback IPv4 address, never `0.0.0.0`/`::` (unchanged from items 3.1's intent, now enforced inside `server.py` instead of via a `--bind` flag).

## Tests performed
- `bash scripts/presubmit.sh` -> `presubmit: all checks passed` (re-run after the change; confirms `index.html` and the rest of the automated gate are unaffected).
- Read through `translate_path`/`send_head`/`send_error` in `http.server`'s documented behavior to trace both the 200 and 404 paths by hand (see above) — this is static/code-level verification, not a live run.
- Confirmed `git diff index.html` is empty (no changes to the page).
- **Did not start the server or issue live `curl`/`netstat` checks myself** — per standing instruction, running the server and confirming live behavior (the 200/404 cases, the `netstat` listener check) is Watson's verification step.

## Files changed
- `scripts/server.py` — new file.
- `scripts/run.sh` — one line changed (the `exec` command).
- `index.html` — untouched (confirmed via `git diff`).

## Outstanding / needs Watson's verification
- Live confirmation of all the `GET` cases in "Done when" (200 for `/` and `/index.html`; 404 for `_handoffs/`, `scripts/`, `scripts/run.sh`, `_handoffs/000-project-brief-from-Q.md`, and no directory listing).
- `netstat` confirmation that `127.0.0.1:8000` is the only listener and nothing binds `0.0.0.0`/`::`.
- Confirm `python` (not `python3`) is in fact the correct interpreter name in Watson's environment when running `scripts/run.sh`.
