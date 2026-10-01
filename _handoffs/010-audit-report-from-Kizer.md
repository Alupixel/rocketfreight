# Audit Report 010 — Section 1 Security/Adversarial Audit (from Kizer)

Project: RocketFreight
Auditor: Kizer (Security & Adversarial)
Scope: Section 1 only (Core loop), per `_handoffs/009-audit-request-from-Q.md`. Localhost server (`bash scripts/run.sh` → `python -m http.server 8000 --bind 127.0.0.1`) and the single artifact `index.html`. Sections 2/3 out of scope and not built.

## Summary

Section 1's client-side code (`index.html`) is safe: no network calls, no eval of untrusted input, no storage/cookie use, no URL-param handling, no secrets. However, the **run method specified for this product exposes far more than the single artifact**: `python -m http.server` serves the entire project root, with directory listing enabled, so an attacker (or a curious client) on localhost can read the full `.git` repository, all `_handoffs/` agent communications, `scripts/*.sh`, and every other file in the project tree — not just `index.html`. This is a confirmed vulnerability relative to the stated intent ("the single artifact: `index.html`"), though its real-world impact is bounded because the server is localhost-only and the exposed content (agent handoffs, git history, shell scripts) contains no credentials or secrets that I found.

I also observed, via `netstat`, other pre-existing python.exe processes on this machine with port 8000 bound to `0.0.0.0` and `[::]` (all interfaces), not just `127.0.0.1`. This was **not** the process my own `scripts/run.sh` invocation started (mine correctly bound to `127.0.0.1` only, confirmed by successful requests to `127.0.0.1:8000` and the script's own `--bind 127.0.0.1` flag). I did not attribute this process further (no command-line/owner inspection performed, and no connection attempt from outside localhost — both would have gone beyond authorized scope and past the Owner/Director's guidance during this session). Flagging it to Q as an operational observation, not a RocketFreight code defect.

## Findings by area

### 1. No network / no external resources — CONFIRMED safe
Read the full `index.html` source (single file, 234 lines). No `<script src>`, no external stylesheets, no `fetch`/`XHR`, no `import`/`require`, no `http(s)://` references anywhere in the file. The only HTTP request the page itself causes is the browser's initial GET of the document (and its own canvas/DOM are rendered client-side with no further requests). Confirmed by reading source; did not separately instrument a browser network panel, but the absence of any script/fetch/URL token in the source is conclusive for a static single file with no build step.

### 2. No secrets / sensitive data in the served file — CONFIRMED safe
Read the entire `index.html`. Contains only game constants (board geometry, colors, key bindings, tick rate) and rendering/game-loop logic. No credentials, API keys, tokens, or debug/admin data present.

### 3. No dangerous evaluation of untrusted input — CONFIRMED safe
No `eval`, `Function`, `new Function`, or dynamic `import` anywhere in the source. The only external input is `event.code` from `keydown`, looked up in a static `KEY_TO_DIRECTION` map (`index.html:91-96,128-137`); unmapped keys are ignored (`if (!next) return;`). No URL parameters are read or parsed anywhere in the script.

### 4. Input handling / injection — CONFIRMED safe
Tested reasoning from source (keyboard is the only input path): `onKeyDown` only reacts to 8 known `event.code` values, ignores everything else, and the 180°-reversal guard (`index.html:135`) is checked against `state.direction` (the last *committed* move), which the code comment notes specifically prevents two rapid keypresses within one tick from sneaking a reversal through. I did not find a way to make input reach anything other than the `KEY_TO_DIRECTION` lookup — there is no `eval`, no template/string interpolation of key values into code, and no DOM injection (no `innerHTML`/`document.write` use in the file at all). No URL-param handling exists to test for reflected/DOM-based injection.

### 5. Exposed admin / debug / out-of-spec functionality — CONFIRMED vulnerability (server-level, not app-level)
The client itself (`index.html`) exposes no admin/debug feature — confirmed by full source read. However, the **serving method** exposes the whole project directory, which functions as an out-of-spec "debug" surface:
- `curl -si http://127.0.0.1:8000/_handoffs/` returned an **HTTP 200 directory listing** of all 12 files in `_handoffs/`, including every prior build/verify/audit handoff (`000`–`009`).
- `curl -si http://127.0.0.1:8000/_handoffs/009-audit-request-from-Q.md` returned the full file content (HTTP 200), i.e. the audit-request text itself is retrievable by any local client, not just the game page.
- `curl -si http://127.0.0.1:8000/.git/config` returned the repository's `.git/config` (HTTP 200) — the entire `.git` directory (objects, refs, logs, `COMMIT_EDITMSG`) is served and readable, meaning the full commit history could be reconstructed by any client that can reach the port.
- `curl -si http://127.0.0.1:8000/scripts/run.sh` returned the run script's source (HTTP 200).

None of the retrieved content contained credentials or secrets, but this is **broader exposure than the approved scope** ("the single artifact: `index.html`"). The request 009 itself says to confirm "there is no server-side data to leak" — there is server-side data (the whole repo) technically reachable, even though none of it is currently sensitive. I classify this as a confirmed vulnerability against the stated design intent (single-artifact serving), with **low current impact** since (a) it is localhost-bound and (b) no secrets were found in the exposed tree.

**Recommendation to Q/Codie:** if `scripts/run.sh` is meant to serve only the playable artifact, it should serve from a directory containing just `index.html` (and any assets it needs), or the http.server root should be restricted (e.g. `python -m http.server --directory <public-dir>`), so `.git`, `_handoffs/`, and `scripts/` are not reachable over HTTP even from localhost.

### 6. Data access / leakage — CONFIRMED vulnerability (same root cause as #5)
Client-side: confirmed no cookies/localStorage/other-origin reads in the JS (full source reviewed, no `localStorage`, `sessionStorage`, or `document.cookie` references at all). Server-side: as in #5, the server exposes the project's git history and internal agent handoff files to any local HTTP client — this is data the product should not expose, even though it is not "secret" in content today.

### 7. CORS / cross-origin — CONFIRMED safe
No `fetch`/`XHR` calls exist in the source, so there is nothing that could be cross-origin. `python -m http.server`'s default response headers (observed: `Server`, `Date`, `Content-type`, `Content-Length`, `Last-Modified`) include no `Access-Control-Allow-Origin` header, and none is needed since the page issues no cross-origin requests.

### 8. Local storage / cookies — CONFIRMED safe
No `localStorage`, `sessionStorage`, or cookie usage anywhere in `index.html`. Server responses observed carried no `Set-Cookie` header.

### 9. Session / state — CONFIRMED safe
All game state (`state.head`, `state.trail`, `state.score`, `state.over`, etc.) lives in an in-memory JS object (`index.html:103-114`) with no persistence mechanism. A reload re-executes the script from scratch, reinitializing `state` to its literal defaults — there is no code path that writes state anywhere durable, so nothing carries over between reloads.

### 10. Server exposure (localhost only) — SUSPICIOUS BEHAVIOR (not attributable to RocketFreight's own script)
`scripts/run.sh` itself is correct: `exec python -m http.server 8000 --bind 127.0.0.1` explicitly binds to loopback only, and I verified this is what actually ran (successful `curl` to `127.0.0.1:8000` while my invocation was live).

While testing, `netstat -ano | grep 8000` showed, in addition to my own `127.0.0.1:8000` listener, **other pre-existing python.exe listeners**, including one bound to `0.0.0.0:8000` and `[::]:8000` (all interfaces, not just loopback):
```
TCP    0.0.0.0:8000           0.0.0.0:0              LISTENING       29340
TCP    127.0.0.1:8000         0.0.0.0:0              LISTENING       15948
TCP    127.0.0.1:8000         0.0.0.0:0              LISTENING       24596
TCP    127.0.0.1:8000         0.0.0.0:0              LISTENING       23372
TCP    [::]:8000              [::]:0                 LISTENING       29340
```
I did not inspect these processes' command lines or working directories (that step was stopped before completion), and I did not attempt any connection from outside localhost — both would exceed this audit's authorized scope. I cannot confirm whether PID 29340 is serving the RocketFreight directory, some other project, or is a stale leftover from an earlier agent's session (multiple `127.0.0.1:8000` listeners suggest other agents' prior `run.sh` invocations were also left running). **This is a genuine operational concern worth Q's attention independent of RocketFreight's code**: if PID 29340 is in fact serving this (or any) project directory, it would be reachable from other devices on the network, not just this machine — which would violate the "localhost only" requirement regardless of what `scripts/run.sh` itself specifies. I recommend Q or the Owner/Director identify and stop any stray `http.server` processes bound to all interfaces.

## Failed attempts / non-findings worth noting
- Attempted no actual injection payloads via keyboard beyond source analysis, since the input surface (a fixed `event.code`→direction map with no interpolation into executable code) gives no plausible injection vector to test live; static analysis was conclusive.
- Did not find any URL query-string handling in the script to test with crafted parameters (e.g. `?debug=1`) — confirmed by source read, not by exhaustive live probing of every possible query string.

## Limitations
- Did not use a browser devtools network/console panel directly; relied on full source review (appropriate for a single static file with no build step) plus `curl` against the server to confirm what is actually servable.
- Did not inspect or terminate the unattributed `0.0.0.0:8000`/`[::]:8000` listener (PID 29340) or the other stray `127.0.0.1:8000` listeners — flagged to Q rather than acted on, since attribution/cleanup could affect other agents' in-progress sessions.

## Conclusion
`index.html` itself (the approved Section 1 artifact) has no client-side vulnerabilities: no network calls, no eval of input, no storage/cookie use, no secrets, and sound input handling. The confirmed issue is at the serving layer: `python -m http.server` from the project root exposes the entire repository (including `.git` and all internal `_handoffs/` agent communications) via directory listing and direct file fetches, which is broader than the intended single-artifact scope, though no secrets were found in what's exposed and it is currently loopback-only for my own invocation. Separately, unattributed all-interfaces listeners on port 8000 were observed on the host and should be investigated by Q, as they are outside what I could verify within this audit's scope.

## Evidence log
1. Read `_handoffs/009-audit-request-from-Q.md` (audit request, full text).
2. Read `index.html` (full source, 234 lines).
3. Read `scripts/run.sh` (full source).
4. `Glob` project root — listed full file tree, noting `.git/`, `_handoffs/`, `scripts/`, `README.md`, `_served.html`, SVG/PDF assets alongside `index.html`.
5. Started server: `bash .../RocketFreight/scripts/run.sh` (background task `bek8hffx4`).
6. `curl -si http://127.0.0.1:8000/` → HTTP 200, returned exact `index.html` content.
7. `curl -si http://127.0.0.1:8000/_handoffs/009-audit-request-from-Q.md` → HTTP 200, full file content returned.
8. `curl -si http://127.0.0.1:8000/.git/config` → HTTP 200, returned `.git/config` contents.
9. `curl -si http://127.0.0.1:8000/_handoffs/` → HTTP 200, directory listing of all 12 handoff files.
10. `curl -si http://127.0.0.1:8000/scripts/run.sh` → HTTP 200, returned run script source.
11. `netstat -ano | grep 8000` → showed my own `127.0.0.1:8000` listener plus other pre-existing listeners, including `0.0.0.0:8000`/`[::]:8000` (PID 29340) and additional `127.0.0.1:8000` listeners (PIDs 15948, 24596, 23372).
12. `tasklist /FI "PID eq 29340"` → identified image name `python.exe` for PID 29340 (no further command-line/ownership inspection performed).
13. Attempted `wmic process where "ProcessId=29340" get ...` to get the command line — rejected/stopped before execution; did not retry or use an alternative method.
14. Stopped background task `bek8hffx4` (my own server instance) via TaskStop — confirmed stopped.
