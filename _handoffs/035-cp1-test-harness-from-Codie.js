// Headless Section 3 CP1 test (ready beat + first-press safety).
// Runs index.html's inline script in a vm sandbox with a stub DOM and fake timers.
// Usage, from the project root: node _handoffs/035-cp1-test-harness-from-Codie.js index.html
const fs = require("fs");
const vm = require("vm");

const html = fs.readFileSync(process.argv[2], "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function makeEl() {
  return { hidden: false, textContent: "", width: 0, height: 0, style: {} };
}
const ids = ["start-screen", "ready-screen", "game-over", "final-score", "score-readout", "board"];
const els = Object.fromEntries(ids.map((id) => [id, makeEl()]));
els["game-over"].hidden = true; // matches the HTML attributes
els["ready-screen"].hidden = true;
const ctxStub = new Proxy({}, { get: () => () => {}, set: () => true });
els.board.getContext = () => ctxStub;

const intervals = new Map();
let nextId = 1;
let listener = null;
const sandbox = {
  document: { getElementById: (id) => els[id] || (els[id] = makeEl()) }, // later checkpoints add elements
  window: { addEventListener: (type, fn) => { listener = fn; } },
  setInterval: (fn, ms) => { const id = nextId++; intervals.set(id, { fn, ms }); return id; },
  clearInterval: (id) => { intervals.delete(id); },
  Image: class {}, // CP2 loads the rocket SVG; it never loads here, so the fallback head draws
  Math,
};
vm.createContext(sandbox);
vm.runInContext(script + "\nthis.__state = state;", sandbox);
const state = sandbox.__state;

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log("PASS " + name); }
  else { fail++; console.log("FAIL " + name + (detail ? " :: " + detail : "")); }
}
function key(code, mods = {}) {
  let prevented = false;
  listener({ code, ...mods, preventDefault: () => { prevented = true; } });
  return prevented;
}
function tick() {
  if (intervals.size !== 1) throw new Error("expected exactly one live interval, got " + intervals.size);
  [...intervals.values()][0].fn();
}
function liveMs() { return JSON.stringify([...intervals.values()].map((t) => t.ms)); }
function at(col, row) { return state.head.col === col && state.head.row === row; }
function shown(id) { return els[id].hidden === false; }
// Set up a capture that completes the level on the next tick: the ship at `head`
// moving `dir` into the box at `box`.
function primeLevelUp(level, head, dir, box) {
  state.level = level;
  state.cols = state.rows = Math.min(level + 3, 12);
  state.head = { ...head };
  state.trail = [{ col: head.col - (dir === "right" ? 1 : 0), row: head.row + (dir === "up" ? 1 : 0) }];
  state.direction = dir;
  state.facing = dir;
  state.queued = null;
  state.box = { ...box };
  state.boxesNeeded = 1;
  state.boxesCollected = 0;
}

// --- A. Start screen: no timer, no movement until a key ---
check("A1 load: start overlay shown, ready + game-over hidden",
  shown("start-screen") && !shown("ready-screen") && !shown("game-over"));
check("A2 load: waiting, no timer", state.waiting === true && intervals.size === 0, liveMs());
check("A3 load: ship at (0,2) facing up", at(0, 2) && state.facing === "up" && state.direction === null);
key("KeyR"); key("KeyX"); key("Space");
check("A4 non-direction keys leave the start screen alone", shown("start-screen") && intervals.size === 0);

// --- F. First-press safety on the start screen ---
key("ArrowLeft");
check("F1 first key hides start overlay", !shown("start-screen"));
check("F2 first key turns the ship at once", state.facing === "left");
check("F3 first key does not move the ship in the same frame", at(0, 2) && state.direction === null);
check("F4 first key starts one timer at the level tick (400 ms)", liveMs() === "[400]", liveMs());
tick();
check("F5 off-board opening move (left) not committed: no crash", state.over === false && !shown("game-over"));
check("F6 ship holds position and keeps facing left", at(0, 2) && state.facing === "left" && state.direction === null);
check("F7 timer stopped, still waiting", intervals.size === 0 && state.waiting === true);
key("ArrowDown"); tick();
check("F8 off-board opening move (down) not committed either", state.over === false && at(0, 2) && state.facing === "down");
key("ArrowRight");
check("F9 valid key after a refused move restarts the hold (one 400 ms timer)", liveMs() === "[400]" && at(0, 2));
key("ArrowUp");
check("F10 second key in the window does not add a timer", liveMs() === "[400]");
check("F11 second key replaces the intended move and the facing", state.queued === "up" && state.facing === "up");
tick();
check("F12 replaced move committed after one tick", at(0, 1) && state.direction === "up" && state.waiting === false);
check("F13 play continues on the same timer", liveMs() === "[400]");

// --- R. Ready beat after training -> LVL1 ---
key("ArrowRight"); tick(); tick(); // (0,1) -> (1,1) -> (2,1) training box
// CP3 (3.11): the canvas stays a fixed 360x360 square; the 4x4 board uses 90 px cells.
check("R1 training box collected: LVL1 4x4", state.level === 1 && state.score === 1 && state.cols === 4 && els.board.width === 360 && els.board.height === 360);
check("R2 ready overlay shown", shown("ready-screen") && !shown("start-screen"));
check("R3 tick stopped on level up", intervals.size === 0, liveMs());
check("R4 waiting, ship holds at the capture cell", state.waiting === true && at(2, 1) && state.facing === "right");
check("R5 new box spawned on an empty cell",
  state.box && !(state.box.col === 2 && state.box.row === 1) &&
  !state.trail.some((c) => c.col === state.box.col && c.row === state.box.row) &&
  state.box.col < 4 && state.box.row < 4, JSON.stringify(state.box));
key("ArrowLeft");
check("R6 reversal on ready beat ignored (overlay stays, no timer)", shown("ready-screen") && intervals.size === 0 && state.facing === "right");
key("ArrowDown");
check("R7 valid key hides ready overlay, faces down, holds still", !shown("ready-screen") && state.facing === "down" && at(2, 1));
check("R8 timer at tickForLevel(1) = 400 ms", liveMs() === "[400]", liveMs());
tick();
check("R9 first move committed after the hold", at(2, 2) && state.direction === "down" && state.waiting === false);

// --- P. During active play a crash is still a crash (no regression) ---
key("ArrowRight"); tick(); // (3,2)
tick(); // (4,2) off the 4x4 board
check("P1 wall during play still crashes", state.over === true && shown("game-over") && intervals.size === 0);
key("KeyR");
check("P2 R restart: start screen, no timer, fresh state",
  shown("start-screen") && !shown("ready-screen") && intervals.size === 0 && state.waiting === true && state.level === 0 && at(0, 2));

// --- S. Ready-beat first-press safety into wall and trail; speed at deeper levels ---
key("ArrowUp"); tick(); // start play
primeLevelUp(1, { col: 0, row: 1 }, "up", { col: 0, row: 0 });
tick(); // capture at (0,0) -> LVL2 5x5
check("S1 forced level-up to LVL2 at the top-left corner", state.level === 2 && at(0, 0) && state.waiting === true && shown("ready-screen"));
key("ArrowUp"); tick();
check("S2 ready-beat opening move off the board not committed", state.over === false && at(0, 0) && state.facing === "up" && intervals.size === 0);
key("ArrowLeft"); tick();
check("S3 ready-beat opening move left off the board not committed", state.over === false && at(0, 0) && state.facing === "left");
state.trail.unshift({ col: 1, row: 0 }); // put trail to the right of the head
key("ArrowRight"); tick();
check("S4 ready-beat opening move into the trail not committed", state.over === false && at(0, 0) && state.facing === "right" && intervals.size === 0);
state.trail.shift();
key("ArrowRight"); tick();
check("S5 valid opening move then commits", at(1, 0) && state.waiting === false && state.over === false);
primeLevelUp(3, { col: 4, row: 3 }, "right", { col: 5, row: 3 });
tick(); // -> LVL4
check("S6 LVL4 ready beat: no timer", state.level === 4 && intervals.size === 0 && state.waiting === true);
key("ArrowUp");
check("S7 LVL4 resumes at tickForLevel(4) = 364 ms", liveMs() === "[364]", liveMs());
tick();
check("S8 LVL4 first move committed", at(5, 2) && state.direction === "up");

// --- D. D2 no-reversal during play unchanged ---
key("ArrowDown"); tick();
check("D1 reversal during play ignored", at(5, 1) && state.direction === "up");

console.log(`PASS=${pass} FAIL=${fail}`);
process.exit(fail ? 1 : 0);
