# 041 — Build Request: CP2 one-commit fix (Section 3, item 3.3)

**Status:** APPROVED build request (records 040 decision 2026-10-04). One commit. Two minimal changes only.
**Built by:** Codie. **Verified by:** Watson.
**Context:** CP2 (rocket-SVG head + rotation, item 3.3) was NOT verified by Watson (`038`). Both defects are confirmed real and spec-rooted. The Owner/Director approved both fixes (record `040-cp2-approval-from-Q.md`), which contains the full detail. This request is the minimal code change.

## The two changes (exactly these, nothing else)

### 1. Correct the rotation table in `index.html`
- Change `ROCKET_ROTATION_DEG` (line 122) from the current `{up: 0, down: 90, left: 180, right: 270}` to:
  `{up: 0, right: 90, down: 180, left: 270}`
- This is the only code change for the rotation defect. The SVG natively points straight up; standard clockwise `ctx.rotate()` with this table makes the rocket face its direction of travel.
- The spec was already corrected to match (brief item 3.3 and build request 034 CP2 now read `up/right/down/left = 0/90/180/270`).

### 2. Make `scripts/server.py` serve the single explicit asset path `/assets/rocket.svg`
- In `do_GET` (and any POST that reads the path), **before** the `translate_path(...)` empty-check, handle the exact path `/assets/rocket.svg`:
  - Resolve it to `<ROOT>/assets/rocket.svg` and serve that file with `Content-Type: image/svg+xml` and the correct `Content-Length`.
  - Confirm the file exists at that path before serving; if missing, 404.
- Leave `/` and `/index.html` serving **unchanged**.
- **Everything else remains 404.** Do NOT add wildcard asset serving, do NOT enable directory listing, do NOT change the bind (`127.0.0.1:8000`), do NOT add external network or installs.
- Rationale (record 040 / brief D15 / decision 015 amendment): the SVG is the one asset the game needs at runtime; serving exactly one explicit path preserves every decision-015 security property (no directory listing, no project-tree or `.git` access, localhost-only, standard-library-only).

## Why
- Defect 1 (rotation): the old table made the rocket face the wrong way for down, left, right. Corrected by the Owner/Director.
- Defect 2 (404): `index.html` loads the head from `assets/rocket.svg`; the server 404ed that path so the SVG never loaded and the D14 square/notch fallback always showed.

## Build report
Write the build report to `_handoffs/041-build-report-from-Codie.md`: the exact change to `ROCKET_ROTATION_DEG`, the exact change in `server.py` (the added `/assets/rocket.svg` branch and confirmation that everything else still 404s), the commit hash, and any harness / presubmit result.

## Commit
Commit both code changes in a **single commit** with a clear message (e.g. "CP2 fix: correct rocket rotation table; serve single path /assets/rocket.svg"). Then commit the handoff records separately.

## Verification handoff
Send Watson a VERIFICATION REQUEST pointing to your report, then finish your turn.
