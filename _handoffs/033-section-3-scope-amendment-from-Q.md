# Section 3 Scope Amendment (from Q)

Project: RocketFreight
Date: 2026-10-04 (EDT)
Status: APPROVED by the Owner/Director on 2026-10-04 (all 10 items in scope)
Type: Scope amendment to the project brief (handoff 000), Section 3 only.

## Purpose
The Owner/Directed requested the Section 3 (Game UX and polish) scope be written as a DRAFT amendment with a clear done-when criterion for each item, for approval. **Nothing in Section 3 is to be built until this amendment is approved.** Sections 1 and 2 remain approved and complete (as of 2026-09-30).

## Scope: the 10 Section 3 items
Written into the brief (Section 8, item 3) verbatim with done-when criteria:

1. **Level-up ready beat.** On completing a level and loading the new larger board, render the new board but hold the rocket still and wait for a keypress before it begins moving — a "ready" beat in the same form as the start screen. Done-when: after every level advance the larger board is visible and the rocket does not move until a keypress starts play at the new level's speed.
2. **Brighter grid / cell outlines.** Brighten the grid lines and cell outlines so the board reads clearly before play and is not too dim on the start screen. Done-when: on the start screen and ready-beat the grid/cell outlines are clearly visible at normal brightness; background color unchanged.
3. **Rocket-SVG head.** Replace the placeholder head with the project's single rocket SVG (source art at project root `RocketFreight - Rocket.svg`, placed at `assets/rocket.svg` per decision 003), oriented pointing straight up and centered on the cell per the Owner/Director, rendered as the ship head and rotated to face direction of travel — up/down/left/right = 0/90/180/270 degrees (as specified). Done-when: the head is the SVG rocket, rotated to face each direction per the Owner/Director's mapping, with arrow/square fallback only if the SVG is absent.
4. **Pause.** Pause with P or Space; resume with P or Space. Done-when: P/Space mid-play halts movement and freezes score/level; pressing again resumes; pausing on a ready-beat or game-over screen is ignored.
5. **Level + score HUD.** On-screen display of level label (LVL n) and running score. Done-when: during active play the HUD shows current level and live score, updating in real time.
6. **localStorage high score.** Persist the high score in localStorage and display it. Done-when: after a run the high score survives a reload, is shown on the HUD and/or start/game-over screen, and beating it updates the stored value.
7. **Sound.** A short low "boop" on box pickup and a double "boop" on level-up. Done-when: box pickup plays one short low boop; completing a level (ready-beat) plays a double boop; no other sounds play.
8. **Start-title legibility.** Fix the start-title overlapping the box. Done-when: on the start screen the title text and the box do not overlap and both are legible at their rendered positions.
9. **Level / where-am-I label.** Add a level label / where-am-I indicator on the board. Done-when: a distinct where-am-I indicator (separate from the numeric level+score HUD in item 5) shows the player's current level/context on the board or screen.
10. **First-press safety (relates to item 1).** Soften the naive-first-press instant-crash so a player gets a moment before movement begins. Done-when: on the start screen and on a level-up ready-beat, an initial press does not instantly crash the ship; the ready beat gives a moment before movement so a mistimed first press is not fatal.

Opening items already approved and retained in Section 3: start screen; game-over screen with final score and `R` restart (per the 2026-10-01 scope decision).

## Affected rules — flagged, NOT silently changed
Approval of this amendment implies the following changes to the already-approved brief; I flag them and leave the final wording to the Owner/Director. None of these is changed by this DRAFT amendment itself.

- **O3 (Open question, sound):** currently PENDING approval and out of scope. Item 7 makes sound in scope for Section 3. **Approval of this amendment is taken as the Owner/Director approving O3.** Once approved, O3 should be marked resolved and removed from "Open questions."
- **D12 ("No sound"):** conflicts with item 7 and must be superseded by this amendment (sound is now in Section 3 scope).
- **Section 3 "Out of scope (for now)" list:** currently says "sound ... remains out of scope until the Owner/Director approves O3." Item 7 moves sound into scope, so that clause must be removed/updated on approval.
- **2026-10-01 scope decision (build plan):** it deferred the remaining Section 3 items (pause, level+score HUD, localStorage high score, rocket-SVG head) until the Owner/Director directed. This amendment is that direction: all of Section 3, including those items and the new ones, is now in scope. That deferral paragraph is superseded on approval.

## Decision (2026-10-04)
**APPROVED by the Owner/Director on 2026-10-04.** All 10 Section 3 items are in scope. Sound is in scope: D12's "No sound" clause superseded, O3 approved, the sound out-of-scope clause removed. The 2026-10-01 deferral of the remaining Section 3 items is lifted. Brief updated (Section 3 status → APPROVED; D12, O3, the out-of-scope clause, and the 2026-10-01 scope-decision paragraph updated to match). Section 3 is now being built check-as-you-go (build request 034, Checkpoints 1–5).

## Notes
- The rocket SVG is the single source art at `RocketFreight - Rocket.svg` (project root); the redundant `RocketFreight - Rocket.pdf` is still flagged as likely disposable (decision 003) — not part of this amendment.
- Item 3's asset orientation ("points straight up, centered") and the 0/90/180/270 rotation mapping are recorded exactly as stated by the Owner/Director; the builder will implement them verbatim.
