# Build Report 041 (from Codie) — CP2 fix: rotation table + serve `/assets/rocket.svg`

**Request:** `_handoffs/041-build-request-for-cp2-fix-from-Q.md` (decision 040)
**Code commit:** `2a97f0e`. It is one commit: `index.html` +1/−1 and `scripts/server.py` +17/−7.
**Status:** Built and self-tested. Needs Watson's verification.

## 1. Rotation table (`index.html`)

```diff
-const ROCKET_ROTATION_DEG = { up: 0, down: 90, left: 180, right: 270 };
+const ROCKET_ROTATION_DEG = { up: 0, right: 90, down: 180, left: 270 };
```
Nothing else in `index.html` changed. With clockwise `ctx.rotate()` and art that points up, the rocket now faces its direction of travel in all four directions.

## 2. Single asset path (`scripts/server.py`)

```python
ROCKET_PATH = "/assets/rocket.svg"
ROCKET = os.path.join(PROJECT_ROOT, "assets", "rocket.svg")

class SinglePageHandler(http.server.SimpleHTTPRequestHandler):
    # Pin the SVG type so the Windows registry's MIME map cannot change it.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".svg": "image/svg+xml"}

    def translate_path(self, path):
        if path in ("/", "/index.html"):
            return PAGE
        if path == ROCKET_PATH:
            return ROCKET
        return ""
```
The docstring was updated to name the third path and decision 040. The bind is still `("127.0.0.1", 8000)`. The server still uses the standard library only.

**How this maps to the request's wording.** The request says to add a branch "in `do_GET` before the `translate_path(...)` empty-check". `server.py` has no `do_GET`. Its whole design is the `translate_path` allow-list, which the inherited `do_GET`/`do_HEAD` → `send_head` use. So I added the exact-match branch to that same allow-list instead of adding a second routing layer. The result meets each point in the request:
- **Exact match only.** A string comparison against `/assets/rocket.svg`, with no prefix or wildcard.
- **Resolved to `<ROOT>/assets/rocket.svg`.**
- **Content-Type `image/svg+xml`.** Set through `extensions_map`. Without this pin, Python 3.12 falls back to `mimetypes`, which on Windows reads the registry and could return something else.
- **Correct Content-Length.** `send_head` sets it from `fstat` on the opened file.
- **Missing file → 404.** `send_head`'s open fails and it sends "File not found". This is tested.
- **`/` and `/index.html` unchanged; everything else still 404.** No directory listing, because the only paths that resolve are files.

## Tests
- **New `_handoffs/041-server-test-from-Codie.py`** (run from the project root: `python _handoffs/041-server-test-from-Codie.py`): **PASS=30 FAIL=0**. It runs the real `SinglePageHandler` on an ephemeral 127.0.0.1 port in a thread, so port 8000 is not used.
  - `/` and `/index.html` → 200, the page.
  - `/assets/rocket.svg` → 200 with `image/svg+xml`. Content-Length equals the file size and the body equals the file. HEAD gives the same headers with no body.
  - 404 for: `/assets/`, `/assets`, `/assets/rocket.svg/`, `/assets/rocket.svg?v=1`, `/ASSETS/rocket.svg`, `/assets/../index.html`, `/assets/%2e%2e/index.html`, `/assets/rocket.SVG`, `/assets/other.svg`, the root SVG and PDF, `/scripts/server.py`, `/.git/HEAD`, `/_handoffs/`, `/index.html?x=1`, `/favicon.ico`, `//.git/HEAD`, `//assets/`.
  - With `rocket.svg` missing → 404. POST → 501, which is unchanged inherited behavior.
- **`node _handoffs/035-cp2-test-harness-from-Codie.js index.html`: PASS=20 FAIL=0.** I updated its expectations to the corrected table (R up 0 / right 90 / down 180 / left 270, and R5 right → 90°). Before this fix it asserted the old table.
- **`node _handoffs/035-cp1-test-harness-from-Codie.js index.html`: PASS=37 FAIL=0.** No CP1 regression.
- **`bash scripts/presubmit.sh`: all checks passed** (exit 0).
- **Live browser rendering not done:** I have no browser tool. Per 037, it goes to the audit stage.

## Note for Watson: leading `//`
`//index.html` and `//assets/rocket.svg` return 200. Python 3.12's `BaseHTTPRequestHandler.parse_request` collapses a leading `//` to `/` before `translate_path` sees the path. Those requests therefore reach the same two allowed files and nothing else (`//.git/HEAD` and `//assets/` are 404). This is existing standard-library behavior. The same rule should have applied to `//index.html` before this change too, but that is inferred from the standard-library code path; I did not run the old server to confirm it. The test records the current behavior. It is not a widening of the allow-list.

## Security
The served surface grows by exactly one public art file. There is no directory listing and no access to the project tree or `.git`. Traversal and encoded-traversal attempts return 404. The server is still localhost-only, standard-library-only, and has no new dependencies. The test imports `server.py`, which writes `scripts/__pycache__/`; `.gitignore` already ignores it.

## Assumptions
- The `translate_path` placement explained above instead of a new `do_GET`.
- Pinning `.svg` in `extensions_map`: the request requires `image/svg+xml`, and this makes that independent of the host's registry.

## Learning
Updated: the stdlib `//` collapse when testing a path allow-list, and pinning MIME types in `SimpleHTTPRequestHandler` on Windows.
