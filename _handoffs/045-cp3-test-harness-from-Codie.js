// Headless Section 3 CP3 test (3.11 fixed canvas + scaled cells, 3.2 brighter grid, 3.8 start title).
// Runs index.html's inline script in a vm sandbox with a stub DOM, fake timers and a
// recording canvas context. Usage, from the project root:
//   node _handoffs/045-cp3-test-harness-from-Codie.js index.html
const fs = require("fs");
const vm = require("vm");

const html = fs.readFileSync(process.argv[2], "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];

function makeEl() {
  return { hidden: false, textContent: "", width: 300, height: 150, style: {} }; // browser default canvas size
}
const ids = ["start-screen", "ready-screen", "game-over", "final-score", "score-readout", "board"];
const els = Object.fromEntries(ids.map((id) => [id, makeEl()]));
els["game-over"].hidden = true;
els["ready-screen"].hidden = true;

let calls = [];
const ctxState = { fillStyle: null, strokeStyle: null };
const ctxStub = new Proxy(ctxState, {
  get: (t, p) => (p in t ? t[p] : (...args) => { calls.push({ fn: p, args, fillStyle: t.fillStyle, strokeStyle: t.strokeStyle }); }),
  set: (t, p, v) => { t[p] = v; return true; },
});
els.board.getContext = () => ctxStub;

const images = [];
const intervals = new Map();
let nextId = 1;
let listener = null;
const sandbox = {
  document: { getElementById: (id) => els[id] || (els[id] = makeEl()) }, // later checkpoints add elements
  window: { addEventListener: (type, fn) => { listener = fn; } },
  setInterval: (fn, ms) => { const id = nextId++; intervals.set(id, { fn, ms }); return id; },
  clearInterval: (id) => { intervals.delete(id); },
  Image: class { constructor() { images.push(this); } },
  Math,
};
vm.createContext(sandbox);
vm.runInContext(script + `
this.__state = state; this.__draw = draw; this.__cellSize = cellSize; this.__advanceLevel = advanceLevel;
this.__newGame = newGame; this.__COLORS = COLORS; this.__CANVAS_SIZE = CANVAS_SIZE;
this.__boardSizeForLevel = boardSizeForLevel;`, sandbox);
const S = sandbox;
const state = S.__state;

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log("PASS " + name); }
  else { fail++; console.log("FAIL " + name + (detail ? " :: " + detail : "")); }
}
const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
function key(code) { listener({ code, preventDefault() {} }); }
function tick() { [...intervals.values()][0].fn(); }
function redraw() { calls = []; S.__draw(); return calls; }
const named = (list, fn) => list.filter((c) => c.fn === fn);
function canvasIs360() { return els.board.width === 360 && els.board.height === 360; }

// --- C. Fixed square canvas (3.11) ---
check("C1 CANVAS_SIZE is 360", S.__CANVAS_SIZE === 360);
check("C2 load: canvas set to 360x360 by the script", canvasIs360(), `${els.board.width}x${els.board.height}`);
check("C3 html canvas attributes are 360x360", /<canvas id="board" width="360" height="360">/.test(html));

// Real play: training box -> LVL1 keeps the canvas size.
key("ArrowRight"); tick(); tick(); key("ArrowUp"); tick();
check("C4 real level-up to LVL1 (4x4) keeps 360x360", state.level === 1 && state.cols === 4 && canvasIs360(), `${els.board.width}x${els.board.height}`);

// --- K/F/G/E. Every level 0..11 (boards 3x3 .. 12x12) ---
const expected = { 3: 120, 4: 90, 5: 72, 6: 60, 7: 360 / 7, 8: 45, 9: 40, 10: 36, 11: 360 / 11, 12: 30 };
S.__newGame();
let allCanvas = true, allCell = true, allFill = true, allGrid = true, allInside = true, allVisible = true;
const notes = [];
for (let level = 0; level <= 11; level++) {
  if (level > 0) S.__advanceLevel();
  const board = S.__boardSizeForLevel(level);
  const cs = S.__cellSize();
  if (!(state.level === level && state.cols === board && canvasIs360())) { allCanvas = false; notes.push(`canvas L${level}`); }
  if (!(near(cs, 360 / board) && near(cs, expected[board]))) { allCell = false; notes.push(`cell L${level}=${cs}`); }
  if (!near(state.cols * cs, 360) || !near(state.rows * cs, 360)) { allFill = false; notes.push(`fill L${level}`); }

  // Put the box and a trail cell in the far corner so their pixels are measured at the edge.
  state.box = { col: board - 1, row: board - 1 };
  state.trail = [{ col: board - 1, row: 0 }];
  state.head = { col: 0, row: board - 1 };
  const c = redraw();
  // Grid: board+1 vertical and board+1 horizontal lines (outer border included), all on-canvas.
  // A grid line is a moveTo immediately followed by a lineTo across the whole canvas.
  const vx = [], hy = [];
  c.forEach((m, i) => {
    const l = c[i + 1];
    if (m.fn !== "moveTo" || !l || l.fn !== "lineTo") return;
    if (m.args[1] === 0 && l.args[1] === 360 && l.args[0] === m.args[0]) vx.push(m.args[0]);
    if (m.args[0] === 0 && l.args[0] === 360 && l.args[1] === m.args[1]) hy.push(m.args[1]);
  });
  const lines = vx.length === board + 1 && hy.length === board + 1 &&
    vx[0] === 0.5 && vx[board] === 359.5 && hy[0] === 0.5 && hy[board] === 359.5 &&
    named(c, "stroke").length === 2 * (board + 1) &&
    named(c, "stroke").every((s) => s.strokeStyle === S.__COLORS.grid) &&
    vx.every((x, i) => Math.abs(x - 0.5 - Math.min(i * cs, 359)) <= 0.5);
  if (!lines) { allGrid = false; notes.push(`grid L${level} vx=${vx.length}`); }
  // Every filled rectangle lies inside the 360x360 canvas.
  const rects = named(c, "fillRect");
  if (!rects.every((r) => r.args[0] >= 0 && r.args[1] >= 0 && r.args[0] + r.args[2] <= 360 + 1e-9 && r.args[1] + r.args[3] <= 360 + 1e-9)) {
    allInside = false; notes.push(`inside L${level}`);
  }
  // Box and trail keep proportional, visible sizes (box 50% of the cell, trail 90%).
  const box = rects.find((r) => r.fillStyle === S.__COLORS.box);
  const trail = rects.find((r) => r.fillStyle.startsWith("rgb("));
  if (!(box && near(box.args[2], cs * 0.5) && box.args[2] >= 15 && trail && near(trail.args[2], cs * 0.9))) {
    allVisible = false; notes.push(`sizes L${level} box=${box && box.args[2]}`);
  }
}
check("K1 cellSize === 360 / boardSizeForLevel(level) for levels 0..11 (120, 90, 72, 60, 51.43, 45, 40, 36, 32.73, 30)", allCell, notes.join("; "));
check("C5 canvas stays 360x360 across advanceLevel() for levels 0..11", allCanvas, notes.join("; "));
check("F1 board fills the canvas: cols * cellSize === 360 at every level", allFill, notes.join("; "));
check("G1 grid draws every line incl. outer border (0.5 .. 359.5), each stroked with COLORS.grid", allGrid, notes.join("; "));
check("F2 every cell rectangle stays inside the canvas (no cropping) at every level", allInside, notes.join("; "));
check("E1 box (50% of cell, >= 15 px at 12x12) and trail (90% of cell) scale with the cell", allVisible, notes.join("; "));

// Rocket and fallback head scale with the cell (12x12: cell 30).
images[0].onload();
state.facing = "up";
let c = redraw();
const img = named(c, "drawImage")[0];
check("E2 rocket at 12x12 is 80% of a 30 px cell (24 px), centred on the head cell",
  img && near(img.args[3], 24) && near(img.args[1], -12) && named(c, "translate")[0].args[0] === 15 && named(c, "translate")[0].args[1] === 345,
  JSON.stringify(img && img.args.slice(1)));

// Restart: canvas unchanged, cells back to 120.
key("ArrowUp"); for (let i = 0; i < 20 && !state.over; i++) tick();
S.__newGame();
check("C6 newGame() keeps 360x360 and cell 120", canvasIs360() && S.__cellSize() === 120);

// --- B. Grid brightness and background (3.2) ---
const alpha = Number(S.__COLORS.grid.match(/rgba\(\s*\d+,\s*\d+,\s*\d+,\s*([\d.]+)\)/)[1]);
check("B1 grid alpha > 0.15", alpha > 0.15, String(alpha));
check("B2 background still #0b0b0d (canvas + page)", S.__COLORS.background === "#0b0b0d" && /background:\s*#0b0b0d/.test(css));
const ovl = css.match(/#start-screen,\s*#ready-screen\s*\{([^}]*)\}/);
const ovlAlpha = ovl && Number(ovl[1].match(/rgba\(11, 11, 13, ([\d.]+)\)/)[1]);
check("B3 start + ready overlays use a lighter tint than game-over (0.8)", ovlAlpha !== null && ovlAlpha < 0.8, String(ovlAlpha));
// Effective grid brightness behind the start/ready tint, on a 0..255 scale (bg 11).
const gridPx = 11 + (208 - 11) * alpha;
const behind = gridPx * (1 - ovlAlpha) + 11 * ovlAlpha;
const before = (11 + (208 - 11) * 0.08) * 0.2 + 11 * 0.8;
check("B4 grid behind the start/ready tint is at least 3x as bright as before (CP2 code: ~14 on a bg of 11)", behind >= 3 * before,
  `now ${behind.toFixed(1)}, before ${before.toFixed(1)}`);

// --- T. Start title vs training box (3.8) ---
// The title stack is laid out top-down from the overlay's top edge. Fonts are not
// measurable in Node, so this bounds the stack from the CSS values:
// - each line occupies font-size * line-height (#start-screen sets line-height);
// - worst case: title and prompt each wrap to 2 lines (even 1em per glyph keeps
//   either within 2 lines of 360 px).
const startRule = css.match(/#start-screen\s*\{([^}]*)\}/)[1];
const padTop = Number(startRule.match(/padding-top:\s*(\d+)px/)[1]);
const lineHeight = Number(startRule.match(/line-height:\s*([\d.]+)/)[1]);
const pMargin = Number(css.match(/\.overlay p\s*\{[^}]*margin:\s*(\d+)px/)[1]);
const titleSize = Number(css.match(/\.overlay-title\s*\{[^}]*font-size:\s*(\d+)px/)[1]);
const promptSize = 16; // browser default; the page sets no body font-size
check("T1 start overlay stacks from the top (justify-content: flex-start)", /justify-content:\s*flex-start/.test(startRule));
const stack = (titleLines, promptLines) =>
  padTop + 2 * pMargin + titleLines * titleSize * lineHeight + 2 * pMargin + promptLines * promptSize * lineHeight;
const box = { top: 1 * 120 + 0.25 * 120, cellTop: 120 }; // training box (2,1) on the 3x3 board
const typical = stack(1, 1);
const worst = stack(2, 2);
check("T2 typical title+prompt (1 line each) ends above the box's cell (row 1 starts at y=120)", typical < box.cellTop, `stack ${typical}px`);
check("T3 worst case (both wrap to 2 lines) still ends above the drawn box (y=150)", worst < box.top, `stack ${worst}px`);
check("T4 training box still fixed at (2,1)", state.box.col === 2 && state.box.row === 1);
check("T5 start screen keeps the overlay over the canvas (inset: 0)", /\.overlay\s*\{[^}]*inset:\s*0/.test(css));

console.log(`PASS=${pass} FAIL=${fail}`);
process.exit(fail ? 1 : 0);
