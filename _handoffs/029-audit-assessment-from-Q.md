# Audit Assessment 029 — RocketFreight Full Re-Audit (from Q)

Project: RocketFreight
Build audited: HEAD `86b1298`, branch (main), clean tree.
Stage: Testing (audit) — re-audit of the current verified build.
Auditors completed (one at a time, Bob -> Mary -> Kizer): Bob, Mary, Kizer.
This assessment is the consolidation of the three independent reports:
  025-audit-report-from-Bob.md   (Administrative & Functional)
  026-audit-report-from-Mary.md  (Customer / end-user)
  028-audit-report-from-Kizer.md (Security / Adversarial)

## Overall verdict

The build is sound for everything in scope. All in-scope core behaviors
passed Bob's functional audit (severity none) and Mary's customer-experience
audit (all six areas PASS, no in-scope defects). Kizer's security/adversarial
audit passed on the server/HTTP, client-side, and secrets/supply-chain axes,
but confirmed ONE genuine game-logic defect (a latent box-respawn-exhaustion
crash) and two low-severity informational items. There is NO security
vulnerability, no secret, no external dependency, no traversal, no XSS.

Bottom line: one correctable product-defect finding (F1 below) needs a
routing decision. Everything else is either PASS, out of scope, or
informational. No action is required on the informational items.

## Auditor verdicts

| Auditor | Perspective        | Verdict                                  |
|---------|--------------------|------------------------------------------|
| Bob     | Admin & Functional | PASS — all in-scope requirements work    |
| Mary    | Customer           | PASS — all 6 experience areas, no defect |
| Kizer   | Security/Adversarial | PASS on security axes; 1 logic defect   |

## Consolidated findings (duplicates merged)

### F1 — CONFIRMED product defect: undefined box crashes the render loop (Kizer 3c/3f)
- What: `spawnBox()` picks from every empty cell. If the board is completely
  filled (head + trail occupying all 12x12 = 144 cells), `candidates.length ===
  0`, so `state.box = undefined`. The next `draw()` calls `fillCell(state.box, ...)`
  and reads `state.box.col`/`.row` on `undefined`, throwing an uncaught
  `TypeError` inside the render loop.
- Why it is reachable: `boardSizeForLevel()` caps the board at 12x12 (level>=9),
  but `boxesNeededForLevel(level) = level + 2` has no cap and keeps growing. The
  trail (length = score+1) fills the fixed 12x12 board partway through level ~15.
  Kizer reproduced the mechanism directly with a faithful Node harness (spawnBox
  -> undefined, draw() -> TypeError). Reachability via legal keypresses alone is
  "likely, not independently demonstrated" (Kizer's two play-bots self-trapped
  at levels 3-4) — but the arithmetic is deterministic and path-independent.
- Kizer's recommendation: cap `boxesNeededForLevel` once the board stops growing
  (freeze it at the 12x12 cap), OR guard `spawnBox`/`draw` against an
  empty-candidates/undefined-box case.
- My decision: CONFIRMED defect. This is a correctable product-defect finding,
  not a security finding, and it does not change the approved brief. Per the
  Testing rule it is a "findings to fix" item -> a consolidated remediation
  request for the active Build Group (Webster, BG2). Per your instruction I am
  NOT starting remediation; I am escalating this routing decision to you.
- Severity: Medium (latent crash; reachable only after sustained high-level play;
  does not expose data or allow bypass).

### F2 — LOW / informational: double-slash path re-serves the intended file (Kizer 1)
- What: `GET //index.html` (literal double leading slash) returns 200 with the
  real `index.html`, rather than a plain 404. Kizer confirmed this is server-side
  (raw socket, bypassing curl), not a client artifact.
- My decision: NOT a traversal or disclosure vulnerability — it only re-serves the
  one intended file, no other path is reachable. Root cause not fully traced
  (likely stdlib `http.server` normalization before `translate_path`). No action
  required. Optional, only if the "exactly `/` and `/index.html`" single-path
  guarantee matters: have Codie/Webster confirm the exact cause.

### F3 — LOW / informational: Python version disclosed in Server header (Kizer 1)
- What: `Server: SimpleHTTP/0.6 Python/3.12.10` is disclosed.
- My decision: informational, low severity, loopback-only (127.0.0.1). No action.

### F4 — Customer "feel" signal, not a spec defect (Mary 2/6)
- What: continuous movement means a naive first press from the bottom-left start
  corner (Right or Down) instantly crashes at Score 0 before a user has learned
  the game.
- My decision: not a spec defect. Continuous movement (one cell per tick, no
  hold-to-stop, no pause) is the designed mechanic; pause is an intentionally
  deferred Section-3 item. Record for the record. No action in this build;
  revisit feel when pause/UX is added in Section 3.

### F5 — Intentionally out of scope (Mary 2/6)
- What: no level label / "where am I" signal; only the score number and board
  size change communicate level.
- My decision: intentional, out of scope for this build (deferred Section-3
  item). Flagged as a legitimate customer signal ("I don't know where I am") for
  the record. No action in this build.

### F6 — Minor UX nit (Mary 1/6)
- What: on first load, the centered start-screen title text slightly overlaps the
  green box's left edge, making the box slightly harder to see before any keypress.
- My decision: minor legibility nit, not a defect. Low priority; optional
  polish. No action required.

### Resolved (no open item): server bind address (carried from the old Section-1 audit)
- History: a prior Section-1 audit had a conflicting bind report (one auditor
  measured 127.0.0.1-only, Kizer measured an all-interfaces listener on 8000)
  and was left unresolved.
- Now resolved: Bob confirmed 127.0.0.1:8000 only (no directory listing, all
  other paths 404); Kizer independently re-verified live with `netstat -ano`
  (exactly one listener, `127.0.0.1:8000`, no 0.0.0.0 or [::] entry) and read
  `server.py` (`HTTPServer(("127.0.0.1", 8000), ...)`). Kizer noted the prior
  all-interfaces listeners were unrelated stray listeners from other agents'
  sessions (host/process hygiene), not this server's own bind. Closed.

## Duplicates / overlaps removed

- Kizer's "no traversal / no other file reachable" and Bob's "no directory
  listing / all other paths 404" describe the same confirmed state — merged into
  the "resolved: server bind & serving" note and the server/HTTP pass.
- The old Section-1 bind conflict is the same subject as F2's server discussion;
  it is recorded separately as the resolved history, not as a new open finding.

## What I need a decision on

1. **F1 (confirmed defect).** This is the only item that is a "findings to fix"
   route to the active Build Group (Webster, BG2). Per your instruction I have
   NOT started any remediation. Please decide:
     - (a) authorize me to write the remediation request to Webster (BG2) for F1
       (recommended fix: cap `boxesNeededForLevel` at the 12x12 board cap, or
       guard `spawnBox`/`draw` against an undefined box), OR
     - (b) you will handle F1 differently / defer it.
2. **F2 (double-slash) and F3 (Server header).** Informational, low severity. No
   action recommended. Confirm you are fine leaving these as-is, or ask me to
   note F2 as optional polish.
3. **F4/F5/F6 (Mary's feel signals).** Out of scope / non-defects for this build.
   Confirm you are comfortable carrying these as "record for Section 3" rather
   than requiring changes now.

No security finding. Nothing that changes the approved brief. The build is safe
to ship as-is except for the latent F1 crash, which I recommend fixing via Webster
before considering the build complete.

## Evidence basis

Every finding above is grounded in the three reports:
- F1: Kizer 028, section 3(c)/(f), evidence items 8-11 (Node harness reproducing
  spawnBox -> undefined -> draw() TypeError) and the per-level cumulative-score
  arithmetic.
- F2: Kizer 028, section 1, evidence items 20-22 (raw socket double-slash test).
- F3: Kizer 028, section 1 (Server header observation).
- F4/F5/F6: Mary 026, sections 1, 2, 6.
- Resolved bind: Bob 025 (HTTP verification) + Kizer 028 (netstat, evidence 12,
  evidence 13).
