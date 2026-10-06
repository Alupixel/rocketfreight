# Audit Report 057 — Full Verified Build, Security/Adversarial (from Kizer)

Project: RocketFreight
Auditor: Kizer (Security & Adversarial)
Scope: Full build (Sections 1-3) at git HEAD `087f6db`, per `_handoffs/057-audit-request-from-Q.md`. Localhost server (`bash scripts/run.sh` -> `scripts/server.py`, `127.0.0.1:8000`) and the single artifact `index.html` (plus `assets/rocket.svg`).

## Summary

The client-side code (`index.html`, full 549-line source read) is safe: no network calls, no eval of untrusted input, no cross-origin behavior, and the only persisted data is a non-sensitive integer high score in `localStorage`. This repeats and reconfirms the Section 1 findings from my earlier audit (report 010).

The server-exposure issue I confirmed as a vulnerability in report 010 (plain `python -m http.server` serving the whole project root, including `.git` and `_handoffs/`) has been **remediated**. `scripts/run.sh` now execs `scripts/server.py`, a custom handler whose `translate_path` only maps `/`, `/index.html`, and `/assets/rocket.svg` to real files; every other path falls through to the stock 404 response. I re-tested this directly and could not get directory listing, `.git`, `_handoffs/`, or `scripts/` content to serve, including with path-traversal and encoding attempts. The remediation holds.

No new vulnerabilities found in this full-build pass.

## Findings by area

### 1. No network / no external resources — CONFIRMED safe
Read the full `index.html` (549 lines). No `<script src>`, no external stylesheet, no `fetch`/`XHR`, no `import`/`require`, no `http(s)://` reference anywhere except the SVG DOCTYPE's W3C DTD URL inside `assets/rocket.svg` (a static string in an XML header, never fetched or parsed as a network reference by the browser's `<img>`-style `Image()` load). The only image reference is the same-origin relative path `assets/rocket.svg` (`ROCKET_SVG` constant, loaded via `new Image()` at `index.html:263-269`). The only HTTP request observed is the browser's own GET of the page and of that one same-origin SVG.

### 2. No secrets / sensitive data in the served file — CONFIRMED safe
Full read of `index.html`. Contents are game constants (board geometry, tick timing, colors, key bindings) and game-loop/rendering logic plus a `localStorage` best-score read/write. No credentials, tokens, API keys, or debug/admin data anywhere.

### 3. No dangerous evaluation of untrusted input — CONFIRMED safe
No `eval`, `Function`, `new Function`, or dynamic `import` anywhere in the source. No URL parameters are read anywhere in the script (confirmed by source read; no `location.search`, `URLSearchParams`, or similar). The only external inputs are `event.code` from `keydown` (looked up in the static `KEY_TO_DIRECTION` map, `index.html:152-157`, with unmapped keys ignored at `index.html:347`) and whatever integer was previously written to `localStorage` under `rocketfreight-best`, which is read back through `Number()` and range/integer-validated before use (`index.html:243-250`) — a non-numeric or hostile stored value simply yields `0`/`null`, not code execution.

### 4. Input handling / injection — CONFIRMED safe
Keyboard is the only live input surface. `onKeyDown` (`index.html:323-364`) only branches on `KeyR`, `KeyP`/`Space`, and the 8 `KEY_TO_DIRECTION` codes; everything else returns with no effect. No `innerHTML`, `document.write`, or any string-to-DOM/code interpolation exists anywhere in the file (verified by full read), so there is no injection surface even in principle. The 180-degree reversal guard and ready-beat/pause logic are state-machine checks, not parsing of untrusted strings.

### 5. Exposed admin / debug / out-of-spec functionality — CONFIRMED safe (remediated since report 010)
Live-tested against the running server (`scripts/run.sh`, which execs `scripts/server.py`):
- `curl -si http://127.0.0.1:8000/` -> HTTP 200, exact `index.html` content (17166 bytes).
- `curl -si http://127.0.0.1:8000/assets/rocket.svg` -> HTTP 200, the SVG, correctly typed `image/svg+xml`.
- `curl -si http://127.0.0.1:8000/_handoffs/` -> HTTP 404, no directory listing.
- `curl -si http://127.0.0.1:8000/.git/config` -> HTTP 404.
- `curl -si http://127.0.0.1:8000/scripts/run.sh` -> HTTP 404.
- Path-traversal attempts all blocked (404): `http://127.0.0.1:8000/../scripts/run.sh`, `http://127.0.0.1:8000/index.html/../.git/config`, `http://127.0.0.1:8000/%2e%2e/scripts/run.sh`.
- Case-variant `http://127.0.0.1:8000/INDEX.HTML` -> HTTP 404 (the handler's exact-string match is case-sensitive, so it fails closed rather than open — no risk, just stricter than necessary).
- `OPTIONS /` -> HTTP 501 Unsupported method (no verb-based bypass).
No admin/debug panel or out-of-spec endpoint exists; `scripts/server.py`'s allowlist-based `translate_path` override (reviewed in full: 34 lines) only ever returns one of three fixed real paths or `""` (which the base handler turns into 404). This closes the vulnerability I reported in 010.

**Minor non-security observation (not a vulnerability):** `curl -si "http://127.0.0.1:8000/?debug=1"` returned 404, not 200 — the `translate_path` check is an exact string match against `"/"` and does not strip a query string first, so a URL like `/?anything` currently fails to serve the page at all. This is a strictness/availability quirk in the allowlist, not a security weakness (it fails closed, exposing nothing), but worth noting to Q/Codie in case anyone later links to the page with query parameters (e.g. for cache-busting) and finds it 404s.

### 6. Data access / leakage — CONFIRMED safe
Client-side: the only persisted data is `localStorage["rocketfreight-best"]`, an integer high score (`index.html:137,243-259`) — not sensitive, not another origin's data, not a cookie. No `document.cookie` use anywhere. Server-side: confirmed under #5 that the server exposes only the two intended files; no project-tree data (git history, agent handoffs, scripts) is reachable.

### 7. CORS / cross-origin — CONFIRMED safe
No `fetch`/`XHR` calls exist in the source, so nothing is cross-origin by construction. Server responses carry no `Access-Control-Allow-Origin` header (checked in the `curl -si` output above), and none is needed.

### 8. Local storage / cookies — CONFIRMED safe, appropriate
`localStorage` is used for exactly one key, `rocketfreight-best`, storing the player's own best score as a plain integer string. This is appropriate: non-sensitive, same-origin, no PII, and the read path (`readBest`, `index.html:243-250`) defensively validates the stored value (`Number.isInteger(stored) && stored > 0`) before trusting it, and wraps both read and write in `try/catch` so a blocked/unavailable storage degrades gracefully (best score simply not shown) rather than throwing. No cookies are set (confirmed: no `Set-Cookie` in server responses, no `document.cookie` in source).

### 9. Session / state — CONFIRMED safe
All game state lives in the in-memory `state` object, rebuilt from scratch by `freshState()` on every load and on every restart (`newGame()`, `index.html:533-542`). The only thing that survives a reload is the single `localStorage` best-score integer; no privilege, flag, or mode persists across reloads.

### 10. Server exposure (localhost only) — CONFIRMED safe
`scripts/server.py:33` instantiates `http.server.HTTPServer(("127.0.0.1", 8000), SinglePageHandler)` — hardcoded loopback bind, not configurable via argument or environment variable, so there is no way to launch it mistakenly bound to `0.0.0.0`. `netstat -ano | grep ":8000"` while my test server was running showed only `127.0.0.1:8000` LISTENING (plus TIME_WAIT entries from my own closed test connections) — no `0.0.0.0:8000` or `[::]:8000` listener this time (unlike the stray all-interfaces listener I flagged as unattributed in report 010; none was present during this session's testing).

### 11. Server directory listing / broader exposure — CONFIRMED safe (remediated since report 010)
Directly re-tests the same concern raised in my Section 1 audit (report 010): back then, plain `python -m http.server` from the project root served the entire tree (`.git`, `_handoffs/`, `scripts/`) via directory listing and direct fetch. The current `scripts/run.sh` no longer invokes `python -m http.server` directly — it execs `scripts/server.py`, whose `SinglePageHandler.translate_path` allowlists exactly three paths and 404s everything else (verified live, see #5). The whole-project-tree exposure is fixed. Real-world impact of the *old* behavior remains as previously assessed (localhost-only, no secrets found in the exposed tree) — now moot, since the exposure itself is closed.

## Failed attempts / non-findings worth noting
- Path traversal (`../`, `%2e%2e`, double-dot-segment-after-filename) — all failed to reach any file outside the three allowlisted paths. No bypass found.
- Case-variation (`INDEX.HTML`) — failed (404), no case-insensitive match that could be abused; also confirms the allowlist is strict rather than loose.
- HTTP verb tampering (`OPTIONS`) — rejected with 501, not routed to any unexpected handler.
- Attempted to verify literal double-slash path handling (`GET //` as a raw request line) via a raw TCP/socket probe; this was flagged as overstepping the "simple curl command" constraint for this audit and was not completed. I have **no confirmed result** for genuinely malformed/duplicate-slash request lines — `curl`'s own URL normalization meant my `curl` attempts (`http://127.0.0.1:8000//`, `.../ /index.html`) could not be shown to actually send a raw `"//"` or `"//index.html"` on the wire, so those results are inconclusive and I am not reporting them either way. This does not change the overall conclusion: the handler's `translate_path` only recognizes three exact strings, and normal and encoded traversal attempts were conclusively blocked.

## Limitations
- Did not use a browser devtools network/console panel directly; relied on full source review (appropriate for a single static file with no build step) plus `curl` against the live server to confirm what is actually servable. This matches the method used in report 010.
- Did not test genuinely malformed HTTP request lines (raw duplicate slashes, unusual whitespace) beyond what `curl` could send normally/with standard encoding — see the failed-attempt note above. I judge this a low-value gap given the allowlist design (exact-string match on a handful of fixed values), but flagging it as untested rather than claiming it as safe.
- Did not find any other `0.0.0.0`/all-interfaces listener on port 8000 during this session (unlike report 010's observation); did not go looking for other unrelated processes, as that would be outside this audit's scope.

## Conclusion
The full verified build (Sections 1-3, HEAD `087f6db`) has no client-side security issues: no network calls beyond the same-origin page and SVG, no eval of untrusted input, no injection surface, no cookies, and the single `localStorage` value is non-sensitive and defensively validated. The server-side vulnerability I confirmed in report 010 (whole-project-tree exposure via plain `http.server`) has been remediated by `scripts/server.py`'s allowlist-based `translate_path`, which I re-verified live: directory listing, `.git`, `_handoffs/`, and `scripts/` are all now unreachable (404), and traversal/encoding/case/verb-tampering attempts all failed. The server binds to `127.0.0.1` only, with no all-interfaces listener observed this session. No new vulnerabilities found. One minor non-security quirk noted (query strings on `/` currently 404 instead of serving the page) for Q/Codie's awareness, not as a finding requiring remediation.

## Evidence log
1. Read `_handoffs/057-audit-request-from-Q.md` (audit request, full text).
2. Read `Agents/Kizer/Learning/Learning.md` (own prior learning on local server exposure).
3. Read `scripts/run.sh` (full source) — now execs `scripts/server.py` instead of raw `http.server`.
4. Read `_handoffs/010-audit-report-from-Kizer.md` (own prior Section 1 audit, for continuity).
5. Read `scripts/server.py` (full source, 34 lines) — allowlist `translate_path` override.
6. Read `index.html` (full source, 549 lines).
7. `curl -s -o /dev/null -w "%{http_code}"` to `http://127.0.0.1:8000/` before starting — confirmed port free (`000`/no response).
8. Started server: `bash .../RocketFreight/scripts/run.sh` (background task `bu23jm5kb`).
9. `curl -si http://127.0.0.1:8000/` -> HTTP 200, exact `index.html` content.
10. `curl -si http://127.0.0.1:8000/_handoffs/` -> HTTP 404.
11. `curl -si http://127.0.0.1:8000/.git/config` -> HTTP 404.
12. `curl -si http://127.0.0.1:8000/scripts/run.sh` -> HTTP 404.
13. `curl -si http://127.0.0.1:8000/assets/rocket.svg` -> HTTP 200, `image/svg+xml`.
14. `curl -si http://127.0.0.1:8000/../scripts/run.sh` -> HTTP 404.
15. `curl -si http://127.0.0.1:8000/index.html/../.git/config` -> HTTP 404.
16. `curl -si http://127.0.0.1:8000/%2e%2e/scripts/run.sh` -> HTTP 404.
17. `curl -si http://127.0.0.1:8000/INDEX.HTML` -> HTTP 404.
18. `netstat -ano | grep ":8000"` -> only `127.0.0.1:8000` LISTENING plus TIME_WAIT entries from my own test connections; no `0.0.0.0`/`[::]` listener this session.
19. `curl -si "http://127.0.0.1:8000/?debug=1"` -> HTTP 404 (noted as a non-security availability quirk).
20. `curl -si -X OPTIONS http://127.0.0.1:8000/` -> HTTP 501 Unsupported method.
21. `curl -si "http://127.0.0.1:8000//"` and `http://127.0.0.1:8000//index.html` -> HTTP 200; judged inconclusive for genuine raw double-slash behavior due to `curl`'s own URL normalization (see Limitations); attempted raw-socket verification, which was flagged as out of the simple-command constraint and not completed — reported as untested, not as a finding.
22. Stopped server: `taskkill //F //PID 13000` -> success.
23. `curl -s -o /dev/null -w "%{http_code}"` to `http://127.0.0.1:8000/` after stopping -> `000`/no response, confirming port 8000 is free.
