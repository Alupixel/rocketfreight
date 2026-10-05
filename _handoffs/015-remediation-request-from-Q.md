# Remediation Request 015 (from Q)

**Project:** RocketFreight
**Brief:** `_handoffs/000-project-brief-from-Q.md` (APPROVED; D15 now permits a small standard-library-only server that serves only `index.html` on 127.0.0.1:8000 and 404s everything else)
**Section:** Section 1 — Core loop (server hardening) — item 3.2 ONLY
**Build Group:** BG2 — **Webster**
**Verification:** Watson (alongside)
**Stage:** READY TO BUILD

## Background
Remediation Request 012 is done. Watson verified items 1 (training scoring+advance), 2 (400 ms base tick + D8 speed-up), and 3.1 (run.sh binds 127.0.0.1 only) in Verification Report 014. The one open item is 3.2: "serve only index.html / 404 everything else" — not implemented because the stdlib `http.server` always serves the whole directory (no flag to serve one file). The Owner/Director approved option (b): keep it stdlib-only and add a small custom server.

## Task (item 3.2 only — keep the diff minimal)
Serve ONLY the game page; return 404 for every other path. Bound to 127.0.0.1:8000. No installs, no external dependencies, no build tools.

Reference implementation (Python 3 stdlib only, in `scripts/server.py`):

    import http.server, os
    ROOT = os.path.dirname(os.path.abspath(__file__))
    PAGE = os.path.join(ROOT, "index.html")
    class H(http.server.SimpleHTTPRequestHandler):
        def translate_path(self, path):
            return PAGE if path in ("/", "/index.html") else ""
        def end_headers(self):
            pass
    http.server.HTTPServer(("127.0.0.1", 8000), H).serve_forever()

Minimal changes required:
1. Add `scripts/server.py` with the above logic (serve only `/` and `/index.html`; 404 for everything else, no directory listing).
2. Update `scripts/run.sh` to start it:
       `cd "$(dirname "$0")/.."` then `exec python3 "$(dirname "$0")/server.py"`
   (bind 127.0.0.1 is inside server.py; do NOT add a `--bind`/`--directory` to a plain http.server).

That is the whole change. Do not touch `index.html`, do not add anything else.

## Done when (Watson will re-verify)
With `scripts/run.sh` running:
- `GET http://127.0.0.1:8000/` -> 200 (the game page).
- `GET http://127.0.0.1:8000/index.html` -> 200.
- `GET /_handoffs/`, `GET /scripts/`, `GET /scripts/run.sh`, `GET /_handoffs/000-project-brief-from-Q.md`, `GET /` of the server root for any non-page path -> 404 (no directory listing, no project-tree files, no `.git`).
- `netstat` shows 127.0.0.1:8000 LISTENING only (still 3.1 — unchanged).
- `bash scripts/presubmit.sh` exits 0.

## Constraints
- Python 3 standard library only; no `pip`, no new packages, no external dependencies.
- Bound to 127.0.0.1 only — not 0.0.0.0, not `::`.
- Only `index.html` (GET `/` and `/index.html`) is reachable; everything else is 404.
- Sound (item 5 / O3) is still PENDING Owner approval — OUT OF SCOPE.
- Items 1, 2 and 3.1 are already done; do not regress them.

## Then
1. Write your Build Report to `_handoffs/016-build-report-from-Webster.md` (what changed in run.sh / server.py and how each 404 case is reached).
2. Commit the handoff records separately.
3. Send Watson a VERIFICATION REQUEST pointing to your report, then finish your turn.

## 2026-10-04 Amendment (Section 3, Checkpoint 2)
Per the Owner/Director's 2026-10-04 decision (record 040) on the CP2 SVG 404, `scripts/server.py` is extended to also serve the single explicit asset path `GET /assets/rocket.svg`. This is the only additional path permitted; everything else remains 404. All security properties of this decision are preserved: no directory listing, no access to the project tree or `.git`, localhost 127.0.0.1 only, standard-library-only, nothing installed.
