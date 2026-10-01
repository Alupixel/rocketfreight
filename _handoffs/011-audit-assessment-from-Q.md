# Audit Assessment 011 — Section 1 (from Q)

Project: RocketFreight
Stage: Testing (audit) — all three auditors complete, in order (Bob → Mary → Kizer)
Consolidated from: 006-audit-report-from-Bob.md (Admin/Functional), 008-audit-report-from-Mary.md (Customer), 010-audit-report-from-Kizer.md (Security/Adversarial)
Scope audited: Section 1 — Core loop (verified by Watson, report 005)
Server under test: http://localhost:8000, served by scripts/run.sh; localhost only; no credentials

## Overall verdict for Section 1 (product code)

**The Section 1 product meets its approved contract.** The core loop — 3×3 training level, grid movement, no reversal, head + fire-trail rendering and the trail-follows-head/length mechanics, one fixed box that grows the trail on collection, wall/self-collision crash to game over, and presubmit exit 0 — is implemented and behaves correctly. Bob (Admin/Functional) reports a full PASS; Kizer independently corroborates the movement, trail, box, and crash behavior. No Section 1 code remediation is required.

The remaining items are (a) customer-experience/feel observations that are either Section 3 scope or "working as designed," and (b) **two security/environment findings** (server directory listing + a server bind conflict) that go to the Owner/Director per the escalation rules. They are not Section 1 code defects, but they are security-relevant and warrant a decision.

## Per-finding decisions (duplicates merged)

1. Core loop: movement, trail, box growth, collision, training level, presubmit
   - Auditor(s): Bob (PASS); corroborated by Kizer (movement/trail/box/crash checks)
   - Decision: **PASS — no fix.**
   - Reason: Meets R1–R3 and the Section 1 acceptance ("How we know it works"): ship moves and trail follows; collecting the box grows the trail; wall/trail crash shows game over; presubmit.sh exits 0.

2. Trail color #c40000
   - Auditor: Bob
   - Decision: **PASS — no fix.**
   - Reason: Matches D13 (fire trail gradient #ff7a00 → #c40000). The "#c4dff9d" string found is a typo in the audit-request text only, not in the code.

3. "Ship cannot stop" / training level feels unplayable / box uncollectable in Mary's runs
   - Auditor: Mary (F2, F3)
   - Decision: **Working as designed — no Section 1 fix.** Customer-voice/feel note.
   - Reason: Continuous grid movement is the designed mechanic (D2 "one cell per tick"; D3 "the whole body translates forward" between boxes); a stop/idle mechanic is not part of the Section 1 contract (pause is a Section 3 item). Bob and Kizer independently confirmed the box IS collectable and the trail grows (0→1, trail +1). The experience is consistent with the design. If the Owner/Director wants a softer first-run feel (instructions, pacing, feel), that is a Section 3 (Game UX) consideration — not a Section 1 defect.

4. No in-page restart button
   - Auditor: Mary (F4)
   - Decision: **Out of scope for Section 1 — no fix.**
   - Reason: Game-over screen with final score and R to restart is a Section 3 item (build plan Section 3; D11). Section 1's contract is the core loop.

5. No start-screen instruction text
   - Auditor: Mary (F1)
   - Decision: **Out of scope / not a requirement — no fix.**
   - Reason: The approved brief contains no requirement for instruction text on the start screen. Not a defect vs. the contract.

6. No HUD (level label + score)
   - Auditor: Mary (F5)
   - Decision: **Out of scope for Section 1 — no fix.**
   - Reason: HUD (level + score) is a Section 3 item (build plan Section 3; D10). Section 1 does not require the HUD.

7. Server exposes the full project tree beyond index.html (directory listing)
   - Auditor: Kizer (F1)
   - Decision: **ESCALATE to Owner/Director (security finding).** Not a Section 1 build fix.
   - Reason: The approved brief (D15, N2) mandates serving with the Python standard-library static server, and directory listing is that server's default behavior; the brief does not require suppressing it, and suppressing it would change the serving mechanism the brief dictates. It is a legitimate privacy/privacy-of-internal-files observation (it discloses handoffs, briefs, and audit reports on the served tree) that warrants the Owner's decision.

8. Server bind conflict: Bob reports 127.0.0.1-only; Kizer reports an all-interfaces listener on port 8000
   - Auditor(s): Bob (127.0.0.1 only) vs. Kizer (all-interfaces, unattributed listener on 8000)
   - Decision: **ESCALATE to Owner/Director (security finding + spec discrepancy + auditor conflict).** I do not pick a winner.
   - Reason: D15 explicitly mandates `python -m http.server 8000 --bind 127.0.0.1`. If the actual listener on 8000 is all-interfaces, that (a) violates the spec, (b) contradicts the user's stated "localhost only" constraint (other devices on the network could reach the server), and (c) is a live security exposure. Bob and Kizer give directly conflicting measurements of the same security-relevant fact, and I cannot re-measure (I do not run the product or servers). This goes to the Owner/Director. Note Kizer describes the all-interfaces listener as "unattributed" — it may be the game server (in which case run.sh was not effectively binding to 127.0.0.1) or a separate process; it needs owner attention either way.

## What goes where

- To Webster (BG2) as a remediation request: **none.** The Section 1 product meets its approved contract; there is no code finding that requires a fix.
- To the Owner/Director (per "Security findings and anything that changes the approved brief go to the Owner/Director"):
  - Finding 7 — directory listing of the full project tree (security/privacy).
  - Finding 8 — the server bind conflict (all-interfaces listener on 8000 vs. the mandated 127.0.0.1 bind), including the direct Bob-vs-Kizer disagreement and the resulting "localhost only" concern.

## Open / unresolved

- The bind conflict (F8) is unresolved and is the one item that could indicate the game server is exposed beyond localhost. This is the top item for the Owner/Director to address before Section 1 is treated as fully secured.
