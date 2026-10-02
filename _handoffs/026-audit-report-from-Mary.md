# Audit Report 026 — Customer Perspective (from Mary)

Project: RocketFreight
Auditor: Mary (Customer / end-user perspective)
Build audited: HEAD `86b1298` (verified with `git rev-parse --short HEAD` -> `86b1298`)
Run: started fresh server with `bash scripts/run.sh` -> Python `http.server` bound to 127.0.0.1:8000; opened http://127.0.0.1:8000/. Server stopped and confirmed down at the end of the audit.

## Overall customer verdict

As a first-time user with no instructions, I understood what this is (a small keyboard-controlled "don't crash" game), I was able to start without help, I understood the core loop (move the head, collect green boxes, watch my fire-trail grow, board gets bigger), I understood how I lost, and I could restart with R. Everything in scope worked. There are a few fair "feel" observations (continuous movement makes first moves risky; no level label) but none are spec defects for this build.

## 1. Discoverability / first impression — PASS

What I saw on first load (fresh, no key pressed):
- A large title "ROCKETFREIGHT" in the center (the start overlay), with the instruction "Press an arrow key or W/A/S/D to begin".
- A 3x3 dark grid board with a small yellow rocket head (with a dark notch) sitting in the bottom-left corner and a single green box in the middle of the right column.
- A "Score: 0" readout in the top-right.

A first-time user can clearly tell this is a playable little game, not a blank page or a broken app. The instruction line tells me exactly what to do to begin. Fair nit: the centered title text partly overlaps the green box's left edge on first load, so the box is slightly harder to see before I press anything. This is a small legibility nit, not a blocker.

## 2. Learnability — PASS

The start screen tells me to press an arrow or WASD. I pressed a key and the ship moved. From the 3x3 board with a single green box, a reasonable first instinct is to move the head toward the box — that is what I did. After I collected it, the score changed to 1 and a fire-trail appeared behind the head (an orange cell at the front fading to red at the tail). That payoff is legible and clearly communicates "collecting grows me".

Fair feel observation (designed mechanic, not a spec defect): movement is continuous — the head moves one cell every tick and keeps going until the next committed move. From the bottom-left start corner, pressing Right or Down drives the ship straight into the wall and I crash immediately at Score 0 (I saw this happen: a single Right press from the start corner ended in GAME OVER / Score 0). So a naive first press has a high chance of an "instant fail" before a user has understood the game. Per the request, continuous movement (no hold-to-stop, no pause — pause is a deferred Section 3 item) is the intended mechanic, so I record this only as a feel signal, not a defect.

Also noted (out of scope, flagged for the record only): there is no level label, so I cannot tell "what level am I on?" The only explicit feedback is the board growing and the score number. This is intentionally absent per the brief; I flag it as a legitimate customer signal ("I don't know where I am") without docking points.

## 3. Core loop clarity — PASS

Verified end-to-end:
- Moving the head with arrow keys (and WASD) works — I confirmed a real "d" key press dismissed the start screen and moved the head right, exactly like ArrowRight.
- Collecting a green box added 1 to the score and grew the fire-trail. I observed this concretely: after a restart (Score: 0, board 360x360 i.e. 3x3), I moved to the box; the readout went to "Score: 1" and the board grew to 480x480 (4x4), with the green box respawning in a random empty cell. This matches LVL0 (3x3, 1 fixed box) -> LVL1 (4x4, 3 boxes).
- The trail grows visibly (orange head cell -> red tail) and the head, trail, box, and score are all legible at once on the dark theme.
- The board visibly getting bigger when a level is reached makes sense as feedback for "I'm progressing".

## 4. Win/lose feedback — PASS

When I crashed into a wall (or into my own trail), the screen went dark with a large "GAME OVER", a final score number, and "Press R to restart". It is clear that I lost and it is easy to read. The ship, trail, and box remain visible behind the overlay.

## 5. Replay clarity — PASS

"Press R to restart" is understandable and easy. Verified with a real keypress: from GAME OVER, pressing R returned the page to a fresh 3x3 board, Score: 0, and the start screen. This is a proper R-restart (not the old "reload the page to replay" state).

Additional R-behaviors confirmed (in scope and correct):
- R is ignored during active play. I reached a state of Score: 1 on a 4x4 board (playing), then pressed R; the state did not reset (score and board size unchanged) — proving R was ignored while playing.
- R is ignored when a modifier is held. The source guards R-restart with `if (event.code === "KeyR" && state.over && !event.ctrlKey && !event.metaKey && !event.altKey)`, so Ctrl+R / Meta+R / Alt+R are left to the browser (e.g. reload). Confirmed from the source; the design intent is that a modified R stays with the browser.

## 6. Anything confusing or out of spec

Genuine customer-experience observations (fair, not spec defects):
1. Continuous movement feel: from the start corner, 2 of the 4 first-press directions (Right, Down) crash immediately at Score 0. A first-time user may "instant-fail" before grasping the game. This is the designed mechanic (continuous movement; pause deliberately deferred), so I report it as a feel signal only.
2. No level label / HUD: I cannot tell my level beyond the board size changing and the score number. Intentionally out of scope; flagged as a customer signal ("I don't know where I am") for the record.
3. Minor: the start-screen title text slightly overlaps the green box on first load, reducing its initial visibility. A small legibility nit.

Nothing broken; no in-scope behavior failed.

## Out of scope — NOT required / NOT docked (judged only what exists)

- Full HUD with a level label and score panel (only the minimal "Score: N" exists).
- Pause (P/Space).
- localStorage high score.
- Rocket-SVG head rendering (a simple head/notch renders instead).
- Sound.

These are Section 3 deferred items. I did not fail the audit on their absence.

## Summary

| Area | Verdict |
|------|---------|
| 1. Discoverability / first impression | PASS |
| 2. Learnability | PASS |
| 3. Core loop clarity | PASS |
| 4. Win/lose feedback | PASS |
| 5. Replay clarity | PASS |
| 6. Confusing / out of spec | PASS (feel observations noted, no defects) |

## Evidence log (tool calls, in order)

1. `read_file` -> `_handoffs/026-audit-request-from-Q.md` (read the full audit request).
2. `read_file` -> `_handoffs/000-project-brief-from-Q.md` (project brief context).
3. `read_file` -> `index.html` (source, lines 104-259 read across calls; verified key mapping, tick, crash, advanceLevel, R-restart guard).
4. `terminal` `git rev-parse --short HEAD` -> `86b1298` (confirmed build HEAD).
5. `terminal` `bash scripts/presubmit.sh` -> exit 0 (gate passes).
6. `terminal` `bash scripts/run.sh` (started fresh server, background).
7. `terminal` curl probes: `GET /` = 200, `GET /index.html` = 200, `GET /_handoffs/` = 404, `GET /nonexistent` = 404 (no directory listing).
8. `browser_navigate` http://127.0.0.1:8000/ (loaded start screen).
9. `browser_snapshot` (full) -> interactive elements (title, Score readout, canvas, game-over overlay).
10. `browser_vision` (multiple) -> inspected start screen, first-move crash (Right from corner -> GAME OVER/Score 0), post-collect 4x4 board with trail, GAME OVER screen, mid-play state.
11. `browser_press` ArrowRight / ArrowUp / ArrowLeft / ArrowDown / r / d (real keys: first-move crash, restart, WASD "d" moved the head and dismissed start).
12. `browser_console` JavaScript (read-only state reads and injected input events, no project-file edits):
    - Fresh reset -> over:false, start:true, Score: 0, size 360x360.
    - Right+Up (collect) -> Score: 1, size 480x480 (board grew), score readout "Score: 1".
    - Down from start corner -> GAME OVER at Score: 0 (instant crash).
    - R during active play (Score 1 / 480x480) -> state did not reset (score/size unchanged) after R; R ignored.
    - WASD "KeyD"/"KeyW" -> head moved (dismissed start, moved right then up).
13. `read_file` source of `index.html` lines 104-205 (KEY_TO_DIRECTION includes KeyW/A/S/D; tick = one cell per tick; no-180-degree-reversal check; crash(); advanceLevel(); R-restart guard with modifier check).
14. `search_files` for KEY_TO_DIRECTION (confirmed line 115 mapping Arrow/WASD).
15. `terminal` `bash scripts/run.sh` (restarted for the final WASD check), then `pkill`/probe -> server stopped: "NO LISTENER ON 8000", curl probe failed (server down).

## Notes on completeness

All six customer-experience areas were exercised and judged. Every in-scope behavior in the request (start screen, keyboard movement incl. WASD, one-cell-per-tick, no 180-degree reversal, trail grows on collect, boxes respawn in empty cells, level progression 3x3->4x4, minimal score readout, GAME OVER + final score, R-restart, R-ignored during play and with modifiers) was confirmed working either by direct observation or by the source. I did not modify, commit, push, install, or download anything, and I read no secrets.

## Learning update

No new durable general facts to file beyond what is already recorded in my Learning; the customer-audit / dogfood workflow for this project (start server, play as a customer, read state via console, cite source for in-scope guarantees) is already captured in my skills. Nothing new to add this session.
