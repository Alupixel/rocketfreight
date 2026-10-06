# Audit Assessment 058 — Section 3 Full Build, All Three Auditors (from Q)

**Project:** RocketFreight
**Stage:** Testing (audit) — Section 3 full build, HEAD `087f6db`
**Date:** 2026-10-05
**Report:** 058-audit-assessment-from-Q.md
**Status:** Assessment complete. Findings-to-fix consolidated into the Webster (BG2) remediation request at the end of this handoff.

## Three reports reviewed (all in)
- **055** Bob — Administrative & Functional (PASS overall on D1–D15 mechanics)
- **056** Mary — Customer perspective
- **057** Kizer — Security & Adversarial (no client-side vulns; Section-1 server exposure REMEDIATED)

Each auditor independently ran the product on localhost and drove the real engine/DOM or source. Findings below are consolidated; duplicates merged; each carries my decision and reason.

## Auditor conflict, resolved by primary source
**Bob (055) and Mary (056) disagreed on the start-screen content and the "Paused" HUD.** I resolved both by reading `index.html` at HEAD `087f6db` directly (the authoritative artifact).

- **Start screen (lines 82–86):** The file contains only the title `ROCKETFREIGHT` and `<p>Press an arrow key or W/A/S/D to begin</p>` (plus a hidden `#best-start`). It does **NOT** contain the goal line ("collect boxes before they run out") or the P-pause / R-restart control text that Bob quoted. Mary's live read (no goal, no P/R controls) matches the source. Bob's quoted start-screen copy does not match the current file — it appears to predate the current build. **Decision: Mary is correct on this finding.**
- **"Paused" HUD (line 408–410, `updateHUD`):** The HUD text is set only to `LVL {level} · Score: {score}`; visibility is toggled but no "Paused" string is ever written. So there is **no visible "Paused" indication**. Mary is correct. Bob's claim that "the HUD text 'Paused' is shown" does not match the source (the pause *behavior* — head freeze — is real, but the label is absent). **Decision: Mary is correct on this finding.**

Both resolved in Mary's favor by source inspection. The rest of Bob's live mechanics findings (movement, reversal, trail, spawn, level, crash, restart, best score, localhost binding) were independently valid and are re-confirmed below.

## Consolidated findings

### 1. Start screen learnability — FAIL (Mary 056; confirmed by source)
The start screen explains how to begin and how to steer, but not:
- the **goal** (collect the boxes to grow the trail; the grid shrinks and boxes run out),
- the **P to pause** control,
- the **R to restart** control (after a crash).
This is the customer's main "how do I win / what are the other keys" gap on first load.
**Decision:** FIX. In scope — D6 of the approved brief requires the start screen to "show the game title and controls," and the brief's D1 framing is "collect the boxes." Adding a one-line goal + P/R controls is within the approved scope (no brief change).
**Severity:** Medium (first-run learnability).

### 2. Pause visibility — no "Paused" indication (Mary 056 FAIL; confirmed by source)
When the game is paused (state.paused=true), the board renders normally with **no "Paused" banner, dim, or label**. The spec (D9) states the HUD should show "Paused." The head correctly freezes, but the player has no visible confirmation they are paused. This is also deferred live-visual point **052**.
**Decision:** FIX. In scope — D9 explicitly requires the "Paused" HUD. Adding a visible "Paused" overlay/label is within the approved scope (no brief change).
**Severity:** Medium.

### 3. Server directory-listing exposure — REMEDIATED (Kizer 010 → re-verified 057)
Kizer confirmed in report 010 that plain `python -m http.server` from the project root exposed the whole tree (`.git`, `_handoffs/`, `scripts/`). The current `scripts/run.sh` now execs `scripts/server.py`, whose `translate_path` allowlists only `/`, `/index.html`, and `/assets/rocket.svg`; everything else (including `.git`, `_handoffs/`, `scripts/`, and all traversal/encoding/case/verb-tampering attempts) returns 404. Re-verified live in 057.
**Decision:** CONFIRMED safe / closed. No action. Bob (055) independently confirmed the same 404s / no-listing / localhost-only binding.

### 4. Security surface — no client-side vulnerabilities (Kizer 057)
No network calls beyond same-origin page + rocket.svg; no eval/Function/new Function/dynamic import of untrusted input; keyboard is the only live input surface (fixed event.code map, unmapped keys ignored); no injection surface (no innerHTML/document.write/string-to-code); no cookies; the single `localStorage` key (`rocketfreight-best`) is a non-sensitive integer, read through `Number()` + `Number.isInteger && >0` validation, wrapped in try/catch; no cross-origin; server binds 127.0.0.1 only, no all-interfaces listener observed.
**Decision:** CONFIRMED safe. No action.

### 5. Query-string on `/` returns 404 — MINOR ROBUSTNESS QUIRK, non-security (Kizer 057, observation)
`curl http://127.0.0.1:8000/?debug=1` returned **404**, not 200, because `translate_path` exact-string-matches `"/"` without stripping the query string first. So a URL like `/?v=1` fails to serve the page at all. This fails closed (exposes nothing) — **not** a security weakness — but it means anyone who later links to the page with query parameters (cache-busting) will get a 404.
**Decision:** NOT a blocker; NOT a brief violation. Marked **low-priority / optional**. I include it here for the record. It is outside the approved brief's functional scope. Recommend Webster *consider* stripping the query string before matching (a one-line hardening) but it is **not required** for acceptance.

### 6. Where-am-I label contrast (Mary 056, note; deferred 3.9)
The on-board where-am-I label renders legible but with low contrast (muted `rgba(208,208,208,0.5)`).
**Decision:** Observation only; not a FAIL, not required for acceptance. No action required. (If you want it brighter, note it for a later polish.)

### 7. Best score not shown on start screen (Mary 056)
Best score appears only on the game-over screen, not the start screen. D10 requires it on game over; the brief does not require it on start.
**Decision:** CONFIRMED acceptable (PASS). No action.

### 8. All D1–D14 mechanics (Bob 055, re-confirmed)
Movement + WASD, 180° reversal ignored, trail = score+1, valid non-overlapping box spawn, level-up on full collect (size/speed formulas hold), crash on wall, R restart to L0 3×3, best-score persistence, SVG head with `<path>` fallback, canvas 360×360, localhost-only. All pass and were re-confirmed across all three audits.
**Decision:** CONFIRMED safe. No action.

## Summary of what needs fixing (consolidated)
Only **two real findings** require remediation, both in scope and both customer-facing:
1. Start screen: add goal + P/R controls (finding 1).
2. Pause: add visible "Paused" indication (finding 2).

Everything else (security, server exposure, all mechanics) is confirmed safe/pass. Findings 5 and 6 are optional/observations, not acceptance blockers.

## Webster (BG2) remediation request
Remediate the following, one at a time (checkpoints), committing code + a handoff-record commit, then send Watson a verification request per checkpoint:

- **CP-A — Start screen learnability.** Add to the start screen: (a) a one-line goal statement (e.g. "Steer your rocket; collect the boxes to grow your trail. The grid shrinks each level and boxes run out — don't run into a wall."); (b) control hints "P to pause" and "R to restart after a crash." Keep it compact and consistent with the existing overlay styling. Done when the start screen shows the title + goal + arrow/WASD begin + P-pause + R-restart hints, and no regression to the start-screen hide-on-first-key behavior.
- **CP-B — Visible "Paused" indication.** When the game is paused, show a visible "Paused" indicator (e.g., a dimmed overlay or a HUD text change to include "Paused"). It must appear while paused and disappear when unpaused. Done when the player can see a "Paused" state and the head is frozen, and the normal HUD returns when unpaused.

Both are within the approved brief (D6, D9). No brief change is required.

## Escalation
No finding changes the approved brief. No security finding requires escalation. The only out-of-scope item is the low-priority query-string quirk (finding 5), flagged as optional/your call. **Two in-scope findings (1, 2) need remediation.**

## Next step
This assessment is ready. The consolidated remediation request above is written for Webster (BG2). **Awaiting your go-ahead to dispatch Webster to start the CP-A / CP-B remediation.** I have not remediated anything myself and have not dispatched Webster.
