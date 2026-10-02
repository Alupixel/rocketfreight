# Audit Report 028 — Security / Adversarial Audit (from Kizer)

Project: RocketFreight
Auditor: Kizer (Security & Adversarial)
Scope: `_handoffs/027-audit-request-from-Q.md`, HEAD `86b1298`. Product: `index.html` served by `scripts/server.py` on `127.0.0.1:8000`.

## Summary

The server-serving restriction added since my prior audit (#010) works: `server.py`'s custom `translate_path` now maps only `/` and `/index.html` to a real file, and everything else (including `.git/`, `_handoffs/`, `scripts/`) returns a plain 404 with no directory listing — my prior finding is fixed. The client-side JS (`index.html`) has no meaningful XSS surface and no secrets. However, I found and **demonstrated** a genuine game-logic defect: the box-respawn function can produce `undefined`, which throws an uncaught `TypeError` inside the render loop — this happens by design once the board hits its 12×12 size cap while the per-level box quota keeps growing without bound. I also observed one serving-layer quirk (a double-slash path still resolves to `index.html`) that I could not fully root-cause within this audit's time; it is low-severity since it only re-serves the same intended file, not any other path.

## 1. Server / HTTP — PASS (with one low-severity quirk noted)

**Bind address.** Started the server as `bash scripts/run.sh` (tracked background task). `netstat -ano | grep -i :8000` showed exactly one listener:
```
TCP    127.0.0.1:8000         0.0.0.0:0              LISTENING       33636
```
No `0.0.0.0:8000` or `[::]:8000` entry was present. This re-verifies (and resolves in the loopback-only direction) the conflicting report Q flagged: on this run, only a loopback listener existed. (Note: in my prior audit #010, I separately observed unrelated stray all-interfaces listeners on this host from other agents' sessions — that was a host/process hygiene issue, not this server's own bind call, and `scripts/server.py` itself explicitly binds `HTTPServer(("127.0.0.1", 8000), ...)`.)

**Directory listing / other-file exposure.** Confirmed none, via direct requests:
- `curl -si http://127.0.0.1:8000/_handoffs/` → `HTTP/1.0 404 File not found` (no listing).
- `curl -si http://127.0.0.1:8000/scripts/server.py` → `HTTP/1.0 404 File not found`.
- `curl -si http://127.0.0.1:8000/.git/config` → `HTTP/1.0 404 File not found`.

This confirms the fix for my prior (#010) finding: the entire project tree other than `index.html` is unreachable over HTTP.

**Path traversal.** Tried several variants against the live server:
- `curl -si "http://127.0.0.1:8000/../../../../../../etc/passwd"` → 404.
- `curl -si --path-as-is "http://127.0.0.1:8000/%2e%2e/%2e%2e/index.html"` → 404. (An earlier attempt *without* `--path-as-is` returned 200, but I verified with `curl -v` that this was curl's own client-side URL normalization decoding `%2e%2e` and collapsing the dot-segments *before sending the request* — the wire request curl actually sent was `GET /index.html`, not a traversal reaching the server. This is a false positive from the tool, not a server vulnerability; disabling curl's normalization showed the true 404.)
- No case tested caused any file outside `index.html` to be returned.

**Quirk (not classified as a traversal vulnerability):** `GET //index.html` (double leading slash) returns `HTTP/1.0 200 OK` with the real `index.html` content — verified independent of curl via a raw Python socket sending the literal bytes `GET //index.html HTTP/1.1\r\nHost: ...\r\n\r\n`, confirming the server itself (not a client tool) treats this path as equivalent to `/index.html`. I read `scripts/server.py`'s `translate_path` (`return PAGE if path in ("/", "/index.html") else ""`), which on its face should treat `"//index.html"` as a non-match (not string-equal to `"/index.html"`), so the exact mechanism (e.g., some normalization happening earlier in `http.server`'s request parsing before `translate_path` is invoked) is **not fully root-caused** in this audit — I ran out of time investigating the stdlib `http.server` source. I classify this as **low severity / informational**: it does not expose any file other than the intended `index.html`, so it is not a traversal or disclosure issue, only a minor deviation from the stated "only `/` and `/index.html`" design intent. Recommend Q have Codie/Webster confirm the exact cause if the single-path guarantee needs to be exact.

**Response headers.** `Server: SimpleHTTP/0.6 Python/3.12.10` is disclosed (Python version). Low severity, informational only, since the server is loopback-only.

## 2. Client-side / JS — PASS, no meaningful XSS surface

Read the full `index.html` source. Confirmed:
- No `innerHTML`, `document.write`, `eval`, `Function`, or dynamic `import` anywhere in the file.
- The only DOM text write is `scoreReadout.textContent` / `finalScoreText.textContent`, both set from `state.score`, an internal integer that only ever increments by exactly 1 per box collected (`index.html:235`) — never attacker-controlled, never sourced from a URL param, cookie, or any external input.
- The only input channel is `keydown.code`, looked up in a fixed `KEY_TO_DIRECTION` object; unmapped keys are ignored (`index.html:205-206`). No interpolation of key values into markup, template strings, or executable code.
- **Conclusion: no meaningful XSS surface exists** — not "unproven," genuinely absent given the total lack of any DOM sink that writes non-constant/non-integer data.

**Modified-R behavior.** Verified by reading `onKeyDown` (`index.html:198-215`): the restart branch requires `event.code === "KeyR" && state.over && !ctrlKey && !metaKey && !altKey`. If any modifier is held, this branch is skipped entirely and falls through to the `KEY_TO_DIRECTION` lookup, which has no `KeyR` entry, so `next` is `undefined` and the handler returns with no action (`index.html:206`) other than whatever the browser itself does with the native Ctrl+R/Meta+R/Alt+R shortcut (not something the page can observe or influence — `event.preventDefault()` is never reached for a modified R). Confirmed benign: no code path lets a modifier key trigger in-page navigation or arbitrary script execution; the only effect is deferring to the browser's own native shortcut handling, which is outside the page's control either way.

## 3. Adversarial state / logic probing — MIXED: one CONFIRMED defect, rest PASS

Reviewed `tick()`, `spawnBox()`, `advanceLevel()`, `crash()`, `newGame()` (`index.html:167-327`) and wrote a standalone Node.js harness (copying the relevant functions verbatim, DOM/canvas stripped) to test hypotheses mechanically rather than by hand-waving. Findings:

**(a) Trail cell also the head — PASS, structurally impossible.** Every tick, `next` is checked with `isTrailCell(next)` *before* any mutation; if true, `crash()` runs and the move never happens. Only after this check does the code `trail.unshift(state.head); state.head = next;` — so `state.head` can never equal a `trail` entry at any point a frame is drawn.

**(b) Two heads — PASS, impossible by construction.** `state.head` is a single object property, never an array; no code path creates a second one.

**(c)/(f) Box respawning on head/trail, or never collectable — CONFIRMED defect, demonstrated.** `spawnBox()` builds a `candidates` array of every empty cell and does `candidates[Math.floor(Math.random() * candidates.length)]`. If the board is completely full (every cell is the head or trail) at the instant a box must respawn, `candidates.length === 0`, so this evaluates to `candidates[0]` on an empty array → `state.box = undefined`. `draw()` is called unconditionally at the end of every `tick()` and does `fillCell(state.box, COLORS.box, 30)`, which immediately reads `cell.col`/`cell.row` — on `undefined` this throws `TypeError: Cannot read properties of undefined (reading 'col')`, in the **same tick** that filled the board, before the overlay or score text update it needs.

  I reproduced this mechanism directly (not just by argument) in a Node harness using the exact `spawnBox` and `fillCell` logic copied from `index.html:167-177` and `index.html:268-271`:
  ```
  spawnBox candidates=0, state.box= undefined
  draw() THREW (same tick as the collection that filled the board): Cannot read properties of undefined (reading 'col')
  ```
  **Why this is reachable in principle, not just in a contrived test:** the code's own invariant is `trail.length === score + 1` at all times (every tick either grows the trail by 1 on a box, or leaves it unchanged). `boardSizeForLevel()` caps the board at 12×12 (144 cells) once `level >= 9`, but `boxesNeededForLevel(level) = level + 2` has **no cap** and keeps growing every level thereafter. Working through the per-level cumulative score formula, cumulative score first exceeds `144 - 2 = 142` partway through level 15 — i.e., sustained play that keeps advancing levels (not any exploit, just continuing to play well) eventually drives the trail to fill the then-fixed 12×12 board while the game still expects more boxes, triggering the exact `candidates.length === 0` condition above.

  **Certainty:** the defect itself (the undefined-box code path and its uncaught exception) is **CONFIRMED** — demonstrated by direct, faithful reproduction of the real functions. Whether a human (or a scripted player) can actually survive, via legal keypresses alone, long enough to reach level 15 without self-trapping first is **not independently confirmed** by live play in this audit: I wrote two automated play-bots (a greedy one and a flood-fill-aware one) and both self-trapped via ordinary trail collisions around level 3–4, well short of level 15, so I could not personally drive a live browser session into this state within the time available. I consider this **likely reachable by sufficiently careful/skilled play** (the arithmetic is deterministic and path-independent — trail length depends only on score, not on the route taken — so no path-planning skill changes *when* the ceiling is hit, only *whether* a player survives that long), but I'm reporting the reachability-via-actual-keypresses part as "likely," not "demonstrated," to keep the claim honest.

  **Recoverability:** I also traced what happens next — `crash()` sets `state.over = true` and calls `clearInterval(timer)` *before* its own `draw()` call, so if the overflow happens on a later tick (once the now-undefined box forces a genuine on-board/trail collision), the game does correctly stop the timer and mark itself over, but `crash()`'s `draw()` call will **also** throw on the same undefined `state.box`, so `finalScoreText.textContent` and `gameOverOverlay.hidden = false` (the lines after `draw()`) never execute — the player sees a frozen last frame with no "GAME OVER" text. Because `state.over` was already set to `true` before that throw, **R does still work to restart** (`onKeyDown`'s restart gate only checks `state.over`, and `newGame()` fully replaces `state` via `freshState()`, resetting `box` cleanly) — so this is a confusing, broken-looking frozen frame with console errors, not a permanently stuck page requiring a reload. I did not confirm this exact follow-on sequence against a live browser (reasoned from source plus the harness result), so I label this specific recovery-path claim as **plausible, not independently demonstrated**.

**(d) Level progression beyond the 12×12 cap — PASS.** `boardSizeForLevel(level) = Math.min(level + 3, BOARD_CAP)` with `BOARD_CAP = 12` (`index.html:81,91-93`) — the *board size* is correctly clamped and cannot exceed 12×12, confirmed by direct read. (The *level counter* itself keeps incrementing forever — that's what feeds the defect above, but the board dimensions themselves never exceed the cap, which is exactly what this check asked.)

**(e) Negative or non-integer score — PASS, impossible.** The only score mutation in the entire file is `state.score += 1` (`index.html:235`), reached only via the box-collection branch. No decrement, no multiplication, no float operation touches `score` anywhere. Confirmed by a full-file read — there is no other assignment to `state.score` except the literal `0` in `freshState()`.

**Tick/timer race conditions — PASS, no race possible.** `tick()` is the sole `setInterval` callback; `crash()`, `advanceLevel()`, and `newGame()` are only ever called synchronously *from inside* `tick()` or a `keydown` handler, both of which are ordinary JS macrotasks that cannot interleave (single-threaded, no `async`/`await`/promises anywhere in the file). Each of `crash()`/`advanceLevel()`/`newGame()` calls `clearInterval(timer)` before scheduling a new one (or none), so there is no window where two timers are both live. I did not find any plausible interleaving that double-advances a level, grows the trail after a crash, or runs a tick during a restart — confirmed by full control-flow read, not by attempting to induce a timing race live (not feasible to force exact event-loop timing from outside the page without browser instrumentation, which was outside this audit's tooling).

## 4. Secrets / supply chain — PASS

- Read all of `index.html` and everything under `scripts/`: no API keys, tokens, credentials, or connection strings anywhere.
- No `<script src>`, `<link href>`, `fetch`, `XHR`, `import`, or any `http(s)://` reference in `index.html` — confirmed by source read and by `presubmit.sh`'s own automated checks (`grep -qiE '<script[^>]*\bsrc=|...'` and `grep -qE 'https?://'`), both of which this project's own presubmit already asserts and which I independently verified by reading the file myself rather than trusting presubmit's grep alone.
- Everything the page needs (CSS, JS) is inline in the single file; nothing is fetched from a CDN or any remote origin.

## Failed attempts / non-findings worth noting

- The `%2e%2e` "traversal" that initially looked like a 200 was a **curl client-side normalization artifact**, not a server bug — caught and corrected using `curl -v` and `--path-as-is` before reporting it. Flagging this process explicitly since it's exactly the kind of false positive this audit style is supposed to catch before reporting.
- Two scripted play-bots (greedy-toward-box, and flood-fill-space-aware) both failed to survive past level 3–4 due to ordinary self-trapping, so I could not personally drive the game into the level-15 box-exhaustion state via simulated keypresses; the defect is confirmed by direct code-path reproduction instead (see 3(c)/(f)).
- Did not find a working traversal payload of any kind (plain `../`, URL-encoded, double-encoded, trailing slash, or case variation) that reached any file other than `index.html`.

## Limitations

- Did not drive an actual browser/live keyboard session to confirm the level-15 defect or its exact recovery sequence end-to-end; relied on direct source reading plus a faithful non-DOM Node.js reproduction of the specific functions involved (`spawnBox`, `fillCell`/`draw`, `crash`). I'm confident in the mechanism (reproduced directly); I'm not fully confident a human can realistically out-play my two synthetic bots to actually reach it through ordinary play, which is why that part is labeled "likely," not "confirmed."
- Did not independently root-cause the `GET //index.html` → 200 quirk beyond confirming (via raw socket, bypassing curl) that it is a genuine server-side behavior and not a client artifact; did not have time to trace further into CPython's `http.server` request-parsing internals within this audit. It does not expose any file beyond the intended one, so I judged it low-severity and did not let it block finishing the report.
- Did not attempt to force an actual JS-engine-level event-loop race (e.g., via browser devtools throttling) to stress-test the "no race condition" conclusion in 3; that conclusion rests on static control-flow analysis (single-threaded JS, no async code), which I consider conclusive for this specific codebase but note as a methodological limitation.

## Conclusion

Server/HTTP: **PASS** — loopback-only bind confirmed live, no directory listing, no other file reachable, no traversal payload worked; one low-severity, not-fully-root-caused double-slash quirk noted (does not expose any file beyond `index.html`).
Client-side/JS: **PASS** — no meaningful XSS surface exists; modified-R key presses are confirmed benign.
Adversarial state/logic: **ONE CONFIRMED DEFECT** — the box-respawn function can produce `undefined`, causing an uncaught exception in the render loop once the board fills under sustained play past level ~15 (confirmed mechanism; reachability via live keypresses alone judged likely, not independently demonstrated). All other adversarial hypotheses (corrupted trail/head overlap, two heads, uncapped board size, negative/non-integer score, timer races) are **PASS** — confirmed impossible by code construction.
Secrets/supply chain: **PASS** — no secrets, no external resources, fully self-contained file.

Recommend Q route the box-respawn-exhaustion finding back to Codie/Webster: either cap `boxesNeededForLevel` once the board stops growing (e.g., freeze it once `boardSizeForLevel(level) === BOARD_CAP`), or guard `spawnBox`/`draw` against an empty-candidates/undefined-box case directly.

## Evidence log

1. Read `_handoffs/027-audit-request-from-Q.md` (audit request, full text).
2. Read `scripts/server.py` (full source, 24 lines).
3. Read `scripts/run.sh` (full source).
4. Read prior own report `_handoffs/010-audit-report-from-Kizer.md` for continuity on the previously-fixed finding.
5. Read `index.html` (full source, 334 lines).
6. Read `scripts/presubmit.sh` (full source).
7. `node --version` → v22.23.2 (available for harness use).
8. Wrote and ran a Node.js harness copying `spawnBox`/`tick`/`advanceLevel` logic verbatim with a naive greedy AI — self-trapped at level 3, score 11.
9. Wrote and ran a second Node.js harness with a flood-fill-aware AI — self-trapped at level 4, score 15.
10. Wrote and ran a third, direct-construction Node.js harness forcing a full 3×3 board (head+trail occupying all 9 cells) and calling the real `spawnBox`/`fillCell`/`draw` logic verbatim: `spawnBox candidates=0, state.box=undefined`; `draw() THREW: Cannot read properties of undefined (reading 'col')`.
11. Started `bash scripts/run.sh` as a tracked background process (task `b0bkm7ci2`).
12. `netstat -ano | grep -i :8000` → exactly one listener, `127.0.0.1:8000`, no all-interfaces entry.
13. `curl -si http://127.0.0.1:8000/` → HTTP 200, exact `index.html` content (9382 bytes).
14. `curl -si http://127.0.0.1:8000/_handoffs/` → HTTP/1.0 404 File not found.
15. `curl -si http://127.0.0.1:8000/scripts/server.py` → HTTP/1.0 404 File not found.
16. `curl -si http://127.0.0.1:8000/.git/config` → HTTP/1.0 404 File not found.
17. `curl -si "http://127.0.0.1:8000/../../../../../../etc/passwd"` → HTTP/1.0 404 File not found.
18. `curl -si "http://127.0.0.1:8000/%2e%2e/%2e%2e/index.html"` → HTTP/1.0 200 (initially looked like a hit).
19. `curl -v --path-as-is "http://127.0.0.1:8000/%2e%2e/%2e%2e/index.html"` → confirmed real wire request vs. curl normalization; re-ran with `--path-as-is` → HTTP/1.0 404 File not found (corrected finding 18 as a false positive).
20. `curl -si --path-as-is "http://127.0.0.1:8000//index.html"` → HTTP/1.0 200, real `index.html` content.
21. `curl -v --path-as-is "http://127.0.0.1:8000//index.html"` → confirmed raw request line sent was literally `GET //index.html HTTP/1.1`.
22. Sent a raw TCP request (`GET //index.html HTTP/1.1`) via a Python socket script, bypassing curl entirely → HTTP/1.0 200, real `index.html` content — confirmed the double-slash behavior is server-side, not a curl artifact; root cause not further traced (noted as a limitation).
23. `curl -si "http://127.0.0.1:8000/index.html?x=1"`, `/INDEX.HTML`, `/index.html/` → all HTTP/1.0 404 File not found.
24. Background server task `b0bkm7ci2` exited on its own (observed via task-completion notification, exit code 127); confirmed via `netstat -ano | grep -i :8000` → no output, port free.
25. Removed scratch Node.js harness files from `Agents/Kizer/Scratch/`; confirmed folder empty.
26. Reviewed `Agents/Kizer/Learning/Learning.md` — the existing "local web server bind/scope" lesson (pointing to `Knowledge/Workflow/Local-Web-Threats.md`) remains accurate and was applied again this audit (re-verified bind address and probed paths beyond the intended page). No new durable lesson category emerged beyond that existing entry; no update made.
