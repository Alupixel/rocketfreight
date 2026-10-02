# Audit Request 027 — Security / Adversarial (from Q)

Project: RocketFreight
Auditor: Kizer (Security / Adversarial)
Stage: Testing (audit) — third and final auditor (Bob done, Mary done, this is the Security/Adversarial view).
Request: Audit the **current full build** at HEAD `86b1298` from a security and adversarial perspective. This is the LAST auditor; the consolidated assessment follows only after your report is in.

## What you're looking at
A tiny single-file browser game: `index.html` served by `scripts/server.py` (Python stdlib `http.server`), bound to `127.0.0.1:8000`. No auth, no server state, no data model, no network calls from the client. The security surface is essentially the static HTTP server + the browser-side JS.

## How to run the product (localhost ONLY)
1. From the project root: `bash scripts/run.sh`. (Python stdlib `http.server`, bound to `127.0.0.1:8000`; GET `/` and `/index.html` return the game; every other path returns a plain 404 with no directory listing.)
2. Open `http://localhost:8000/` in a browser. If `localhost` misbehaves in your tooling, `http://127.0.0.1:8000/` is the same server bound to localhost.
3. Test accounts: **NONE / NO CREDENTIALS.** No login, no admin, no server state.
4. A previous auditor (Mary) just stopped the server (no listener should remain). Start a fresh one.
5. You may run `bash scripts/presubmit.sh` (exits 0 expected).

## What to audit

### 1. Server / HTTP
- **Bind address:** confirm it listens on `127.0.0.1:8000` only. (NOTE: a prior Section-1 audit had a conflicting report — one auditor measured 127.0.0.1-only, the other measured an all-interfaces listener on 8000. Re-verify this explicitly and state what you actually observed with a real command.)
- Directory listing: none for any path.
- Path traversal / arbitrary file read: try `GET /../../../etc/passwd`, `/..%2f..%2f..`, etc. against the static server — what happens? (The server only serves `index.html` by path; verify no other file under the project is reachable, including `_handoffs/`, `scripts/`, etc.)
- Any response headers of concern (Server/Python version disclosure is low-severity for localhost; note it).

### 2. Client-side / JS
- **XSS surface:** the only input is keyboard (arrow keys / WASD) and the R-restart key. No free-text field, no user input echoed into DOM except the score number (a number, not attacker-controlled). Confirm there is no DOM-sink where untrusted or attacker-controllable data could be injected. Be explicit about whether this is "no meaningful XSS surface" or list any real one.
- **Modified R behavior:** R-restart is guarded with `if (code==="KeyR" && state.over && !state.ctrlKey && !state.metaKey && !state.altKey)`. So Ctrl+R / Meta+R / Alt+R is left to the browser (e.g. reload). Confirm this is benign (no way to force an in-page navigation or run JS via a modified key) and that holding a modifier can't be used to bypass a safety gate or trigger an unintended browser action.
- **No-180-degree-reversal gate:** the code ignores a reversal of the *last committed* direction. Adversarially: can an attacker (a keypress sequence) get the ship into a state where it "crashes" itself, skips a level, or corrupts state in a way that the product does not recover from (e.g. stuck, no box, out-of-bounds trail)?

### 3. Adversarial state / logic probing
- Can a keypress sequence force: (a) a trail cell that is also the head (corrupted state), (b) two heads, (c) a box respawning on the head/trail (a box that is never collectable / an infinite level), (d) level progression beyond the intended cap (12x12), (e) a negative or non-integer score, (f) a level that never advances (an uncollectable box on a growing board).
- Tick / timer: the game runs a `setInterval` tick. Adversarially: does the background timer race the R-restart or level-advancement in a way that corrupts `state` (e.g. level-advances while over, double-advances, trail grows after crash)?

### 4. Secrets / supply chain
- No API keys, tokens, credentials in `index.html` or `scripts/`.
- No external resources (no CDN, no remote script/style/font) — confirm everything is local/static.

## Explicitly OUT of scope — do NOT require
Pause, full HUD (level label), localStorage high score, rocket-SVG head rendering, sound. These are Section-3 deferred items. You are NOT auditing their absence; you're auditing the security/robustness of what is actually there.

## Result format
Report to Q as a handoff: `_handoffs/027-audit-report-from-Kizer.md`. For each of the four areas (server/HTTP, client-side JS, adversarial state/logic, secrets/supply chain) give **PASS / FAIL / N/A** with the specific evidence (the exact command you ran and what it returned). Clearly separate a real security finding (with severity) from "no meaningful surface / not applicable." If you cannot complete an area, state exactly why and what blocked you. Then tell Q the report is ready.
