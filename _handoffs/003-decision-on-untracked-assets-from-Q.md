# Decision 003: Untracked Rocket Assets (from Q)

Project: RocketFreight
Date: 2026-09-30 (EDT)
Decider: Q (PM / Orchestrator), per Owner/Director request.

## Files in question (both untracked, referenced nowhere in the brief or build requests)
- RocketFreight - Rocket.svg — SVG vector rocket art (4in x 4in), at project root (name contains a space).
- RocketFreight - Rocket.pdf — 398 KB PDF, single 288x288 page, at project root. PDF export of the rocket art / design reference.

## Findings
- Neither file is referenced in the approved brief or in Build Request 001.
- Brief D14 / O1 define the rocket-SVG head as a SECTION 3 asset, expected at assets/rocket.svg. The rocket-SVG head is explicitly OUT of scope for Section 1 ("no rocket-SVG head" in BR001).
- No assets/ folder exists; the SVG sits at the root with a space in the name, not at the expected assets/rocket.svg path.
- The PDF is referenced by nothing in the brief or any build request; it appears to be a redundant design/source export.

## Decision
- HOLD both files OUT of the Section 1 build and OUT of the Build Request 001 commit. They are not part of Section 1.
- SVG: legitimate rocket-head asset for Section 3. When Section 3 builds, place it at assets/rocket.svg (Owner/Director call, per O1). Do not use it in Section 1.
- PDF: no reference anywhere; likely a redundant export. Recommend discarding unless the Owner/Director wants to keep it as a reference.
- Holding them changes nothing in index.html or in the Section 1 requirements.

## Rationale
Respects BR001 scope (Section 1 excludes the rocket head) and the brief (D14/O1 place the SVG in Section 3). Avoids committing out-of-scope, unplaced assets into a Section 1 build.
