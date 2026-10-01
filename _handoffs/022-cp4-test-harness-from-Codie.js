// Headless CP4 test: runs index.html's inline script in a vm sandbox with a stub DOM.
const fs = require("fs");
const vm = require("vm");

const html = fs.readFileSync(process.argv[2], "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function makeEl() {
  return { hidden: false, textContent: "", width: 0, height: 0 };
}
const els = { "start-screen": makeEl(), "game-over": makeEl(), "final-score": makeEl(), "score-readout": makeEl(), board: makeEl() };
els["game-over"].hidden = true; // matches the HTML attribute
const ctxStub = new Proxy({}, { get: () => () => {}, set: () => true });
els.board.getContext = () => ctxStub;

const intervals = new Map();
let nextId = 1;
let listener = null;
const sandbox = {
  document: { getElementById: (id) => els[id] },
  window: { addEventListener: (type, fn) => { listener = fn; } },
  setInterval: (fn, ms) => { const id = nextId++; intervals.set(id, { fn, ms }); return id; },
  clearInterval: (id) => { intervals.delete(id); },
  Math,
};
vm.createContext(sandbox);
vm.runInContext(script + "\nthis.__state = state; this.__timer = () => timer;", sandbox);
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
function liveMs() { return [...intervals.values()].map((t) => t.ms); }
function snapshot() { return JSON.stringify(state); }
function isFresh() {
  return state.level === 0 && state.cols === 3 && state.rows === 3 &&
    state.head.col === 0 && state.head.row === 2 &&
    state.box.col === 2 && state.box.row === 1 &&
    state.trail.length === 1 && state.trail[0].col === 0 && state.trail[0].row === 2 &&
    state.score === 0 && state.boxesCollected === 0 && state.boxesNeeded === 1 &&
    state.facing === "up" && state.direction === null && state.queued === null && state.over === false;
}
function crashUp() { key("ArrowUp"); for (let i = 0; i < 10 && !state.over; i++) tick(); }

// --- A. Start screen ---
check("A1 load: start overlay visible", els["start-screen"].hidden === false);
check("A2 load: game-over hidden", els["game-over"].hidden === true);
check("A3 load: fresh state", isFresh(), snapshot());
check("A4 load: one timer at 400ms", JSON.stringify(liveMs()) === "[400]", JSON.stringify(liveMs()));
check("A5 load: canvas 360x360", els.board.width === 360 && els.board.height === 360);
const before = snapshot();
for (let i = 0; i < 5; i++) tick();
check("A6 no movement before first key (5 ticks)", snapshot() === before);
check("A7 R on start screen does nothing", key("KeyR") === false && snapshot() === before && els["start-screen"].hidden === false);
check("A8 non-game key leaves start screen up", (key("KeyX"), els["start-screen"].hidden === false));
key("ArrowRight");
check("A9 first direction key hides start overlay", els["start-screen"].hidden === true);
check("A10 first key queues the move", state.queued === "right");
tick();
check("A11 one key is enough: ship moved right", state.head.col === 1 && state.head.row === 2 && state.direction === "right");

// --- R during active play ---
const mid = snapshot();
const prevented = key("KeyR");
check("D1 R during active play ignored", prevented === false && snapshot() === mid && els["game-over"].hidden === true);

// --- Crash -> game over ---
key("ArrowUp"); tick(); tick(); tick(); // (1,2)->(1,1)->(1,0)->wall
check("B1 crash sets over", state.over === true);
check("B2 game-over overlay shown", els["game-over"].hidden === false);
check("B3 timer stopped on crash", intervals.size === 0);
check("B4 final score shown", els["final-score"].textContent === String(state.score));
check("B5 direction key ignored while over", (key("ArrowLeft"), state.over === true && els["game-over"].hidden === false));
check("B6 Ctrl+R left to the browser", key("KeyR", { ctrlKey: true }) === false && state.over === true);

// --- Restart ---
check("B7 R at game over handled", key("KeyR") === true);
check("B8 restart: fresh state", isFresh(), snapshot());
check("B9 restart: game-over hidden", els["game-over"].hidden === true);
check("B10 restart: start overlay shown", els["start-screen"].hidden === false);
check("B11 restart: exactly one timer at 400ms", JSON.stringify(liveMs()) === "[400]", JSON.stringify(liveMs()));
check("B12 restart: score readout reset", els["score-readout"].textContent === "Score: 0");
const afterRestart = snapshot();
tick(); tick();
check("B13 restart: no movement before first key", snapshot() === afterRestart);

// --- C. Fresh run after a scored, levelled run (no stale state) ---
// Collect the training box (2,1): right, right, up.
key("ArrowRight"); tick(); tick(); key("ArrowUp"); tick();
check("C1 training box collected, level 1", state.score === 1 && state.level === 1 && state.cols === 4);
check("C2 level-1 timer 400ms", JSON.stringify(liveMs()) === "[400]");
// Force a deep level to change the tick, then crash and restart.
state.level = 3; state.boxesNeeded = 1; state.boxesCollected = 0;
state.box = { col: state.head.col, row: state.head.row - 1 };
tick();
check("C3 level 4 timer 364ms", state.level === 4 && JSON.stringify(liveMs()) === "[364]", JSON.stringify(liveMs()));
crashUp();
check("C4 crashed at level 4", state.over === true && els["game-over"].hidden === false);
key("KeyR");
check("C5 restart from level 4: fresh state", isFresh(), snapshot());
check("C6 restart from level 4: canvas back to 360x360", els.board.width === 360 && els.board.height === 360);
check("C7 restart from level 4: one timer at 400ms", JSON.stringify(liveMs()) === "[400]", JSON.stringify(liveMs()));
check("C8 trail is a new array", state.trail.length === 1);
// Second fresh run plays to collection and crash again.
key("KeyD"); tick(); tick(); key("KeyW"); tick();
check("C9 second run collects and advances", state.score === 1 && state.level === 1);
crashUp();
check("C10 second run crash -> game over again", state.over === true && els["game-over"].hidden === false && intervals.size === 0);
check("C11 lowercase/any-case R (code KeyR) restarts", (key("KeyR"), isFresh()));
// D2 still enforced after restart: first key right, then left is a reversal.
key("ArrowRight"); tick(); key("ArrowLeft"); tick();
check("C12 no-reversal still enforced after restart", state.head.col === 2 && state.direction === "right");

console.log(`PASS=${pass} FAIL=${fail}`);
process.exit(fail ? 1 : 0);
