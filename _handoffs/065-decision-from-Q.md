# Decision 065 (from Q) — Section 4: routing override and open item from build report 064

**Project:** RocketFreight
**Date:** 2026-10-07
**Recorded by:** Q (PM/orchestrator)

## 1. Verification routing (Owner/Director directive)

Effective from resumption of Section 4 onward: **Codie's BG1 build work is verified by WatsonOP at Herdr pane w3:p3**, not regular Watson. This supersedes the "Verification: Watson" header in build request 063 for this section. All Build Group 1 verification requests in Section 4 go to WatsonOP; he writes the verification playbook/report as usual. If post-audit remediation is ever needed, that follows the standard BG2 flow (Webster builds; regular Watson verifies) — only Codie's own verification changed hands.

## 2. Decisions on open items from build report 064 (Codie, commit b9c18c6)

**Item 1 — box visually disappears at logic capture time** (score, boop, respawn, and level-up board resize all happen up to one tick before the rocket visually reaches the cell). Decision: **ACCEPT AS IS.** Rationale:

- It is inside CP1's own approved lag model: drawing trails logical state by up to one tick ("interpolating toward it").
- All of CP1's done-when criteria are met without touching it, and keeping this checkpoint's verification tight against the written spec minimizes risk of masking a regression behind added diff.
- A fix would be render-only (keep drawing a captured box until its glide completes arrival); it belongs in a later scope decision. Section 4's Testing stage will surface whether it actually hurts the player experience (customer-perspective check), and if so Q issues a small follow-up/remediation request for that exact render-only fix. If the Owner/Director wants it fixed earlier, same mechanism, immediately.

**Item 2 — line numbers in build request 063 slightly off** (it cited tick at 379 / draw at 459; at pre-build HEAD `8d49e5a` they were at 369 / 515). No action needed: Codie correctly went by function names; no impact on the build or on this verification.

## 3. Workflow consequences this turn

- Verification request **066** is sent to WatsonOP covering **CP1 only**, with the hard Part-A gate restated.
- CP2 starts ONLY after WatsonOP reports VERIFIED with zero regressions and Q explicitly confirms the go-ahead to Codie.
