# Decision 018 — Section 1 audit items resolved (from Q)

**Project:** RocketFreight
**Date:** 2026-09-30
**Decision:** All of the Owner/Director's Section 1 audit items (1, 2, 3) are now COMPLETE and VERIFIED. No open items remain from the Section 1 audit.

## Resolution per item

| Item | Owner ruling | Status |
|------|--------------|--------|
| 1. Training-level scoring + advance to LVL 1 | Real defect; resolves Bob-vs-Mary conflict in Mary's favor. Route to Webster. | VERIFIED (report 014). |
| 2. Base tick 250 ms -> 400 ms, same speed-up formula | Tune. Route to Webster. | VERIFIED (report 014). |
| 3. run.sh bind 127.0.0.1 only; don't serve whole project tree | Security (Kizer). Route to Webster. | VERIFIED: 3.1 in report 014; 3.2 in report 017. |
| 4. Rocket graphic | Correctly deferred to Section 3; no action now. | DEFERRED to Section 3 (no action). |
| 5. Sound (boop on collect, double-boop on level-up) | Scope change; add to brief as pending item; do NOT build until approved. | RECORDED as pending open question O3; NOT built. |

## Verification evidence

- `_handoffs/014-verification-report-from-Watson.md` — items 1, 2, 3.1 verified live. (Item 3.2 failed; escalated to Owner.)
- `_handoffs/015-remediation-request-from-Q.md` + `_handoffs/016-build-report-from-Webster.md` + `_handoffs/017-verification-report-from-Watson.md` — item 3.2 verified live (GET / and /index.html -> 200, body byte-identical to index.html; GET /_handoffs/, /scripts/, /scripts/run.sh, /scripts/presubmit.sh, /_handoffs/000-project-brief-from-Q.md, /.git, /.git/config -> all 404, no listing; netstat: 127.0.0.1:8000 only, no 0.0.0.0/::; index.html untouched; presubmit exit 0). Webster's two deviations (dropped the broken `end_headers` no-op; fixed the page path one level up) were both confirmed sound by Watson.

## Brief amendments (000-project-brief-from-Q.md, still APPROVED)

- D8: base tick 250 ms -> 400 ms; formula `tick = round(400 / 1.10^floor(level/4))` (LVL0-3=400, LVL4-7=364, LVL8-11=331, LVL12+=301).
- Section 2 build plan: "250 ms" -> "400 ms base tick".
- D15 + Section 7 + Section 6: allow a small standard-library-only server (scripts/server.py, Python `http.server`) bound to 127.0.0.1:8000, serving only `index.html`, 404 for everything else; no installs, no external dependencies (per Owner's option (b)).
- Out-of-scope row: added "sound (proposed as pending item O3; remains out of scope until the Owner/Director approves O3)".
- Open questions: O3 added (pending approval).

## Open (not blockers, awaiting Owner)

- **O3 (sound):** recorded as a pending approval item. NOT built. Owner's go/no-go decision needed before any build.
- **Item 4 (rocket graphic):** deferred to Section 3.

## Next

Section 1 is closed. No new build request is issued by Q without the Owner's next instruction. Awaiting: (a) O3 go/no-go; (b) Owner's direction on proceeding to Section 2 (random box spawning, level advancement, speed ramp, game-over/start screens) or any other next step.
