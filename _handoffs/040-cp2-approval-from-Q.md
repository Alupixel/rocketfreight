# 040 — Decision: CP2 two-defect fixes (Owner/Director approved 2026-10-04)

**Status:** DECIDED — both CP2 defects approved for fix. CP2 is NOT yet re-verified.
**Recorded by:** Q. **Date:** 2026-10-04.
**Source:** Watson's CP2 verification report `038-verification-report-from-Watson.md` (NOT verified, 2 defects); my analysis `039-cp2-findings-from-Q.md` (both defects confirmed real, spec-rooted); Owner/Director approval.

## Decisions

### D-CP2-1 — Rocket rotation mapping (item 3.3)
- **Root cause:** spec mapping was `up=0, down=90, left=180, right=270`. The rocket SVG natively points straight up (nose/top narrow, wide tail at bottom; y-span 5106 > x-span 4419). With standard clockwise `ctx.rotate()`, that mapping makes the rocket face the WRONG direction for down, left, and right.
- **Decision:** corrected to **`up=0°, right=90°, down=180°, left=270°`** so the rocket faces its direction of travel.
- **Updates made:**
  - Brief `000-project-brief-from-Q.md` item 3.3 (heading line and Done-when) → corrected mapping with 2026-10-04 correction note.
  - Build request `034` CP2 rotation table (line 31-34) → corrected; CP2 Done-when (brief, verbatim) → corrected.
  - `ROCKET_ROTATION_DEG` in `index.html` to be updated by the one-commit code fix.

### D-CP2-2 — SVG asset serving / 404 (item 3.3)
- **Root cause:** `index.html` loads the head from `assets/rocket.svg`, but `scripts/server.py` (D15 / decision 015) serves ONLY `/` and `/index.html`; `translate_path` returns `""` for every other path → 404. The SVG never loads under the normal run; the D14 fallback always shows.
- **Decision:** extend `server.py` to serve the **single explicit path `/assets/rocket.svg`** (GET returns the rocket SVG), **404 for every other path**. All decision-015 security properties preserved: no directory listing, no access to the project tree or `.git`, localhost 127.0.0.1 only, standard-library-only, nothing installed, no external network.
- **Updates made:**
  - Brief `000-project-brief-from-Q.md` decision D15 → notes the single permitted asset path and 2026-10-04 amendment.
  - Decision `015-remediation-request-from-Q.md` → appended "2026-10-04 Amendment" section noting the one allowed asset path.
- **Implementation detail for the fix (minimal, in one commit):** in `scripts/server.py`, in `do_GET`, before the `translate_path(...)` empty-check, allow the exact path `/assets/rocket.svg` → serve `assets/rocket.svg` with `Content-Type: image/svg+xml` and correct `Content-Length`. Leave `/` and `/index.html` unchanged. Everything else remains 404. Do NOT add wildcard asset serving, do NOT enable directory listing, do NOT change the bind.

## Next step
- One commit from Codie (per 039): `ROCKET_ROTATION_DEG` table → corrected; `server.py` single-path allow-list for `/assets/rocket.svg`.
- Watson re-verifies CP2. Only then does CP3 begin.

## Verification (Q)
- Brief 3.3 corrected (both heading and Done-when): confirmed by patch diff.
- Brief D15 amended with single permitted path: confirmed by patch diff.
- Decision 015 amendment section appended: confirmed by patch diff.
- Build request 034 CP2 table + Done-when corrected: confirmed by patch diff.
- Code fix pending Codie commit; CP2 re-verification pending Watson.
