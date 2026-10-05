// Headless Section 3 CP2 test (rocket-SVG head + rotation, fallback head).
// Runs index.html's inline script in a vm sandbox with a stub DOM, a recording
// canvas context and a stub Image whose load the test triggers by hand.
// Usage, from the project root: node _handoffs/035-cp2-test-harness-from-Codie.js index.html
const fs = require("fs");
const vm = require("vm");

const html = fs.readFileSync(process.argv[2], "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function makeEl() {
  return { hidden: false, textContent: "", width: 0, height: 0, style: {} };
}
const ids = ["start-screen", "ready-screen", "game-over", "final-score", "score-readout", "board"];
const els = Object.fromEntries(ids.map((id) => [id, makeEl()]));
els["game-over"].hidden = true;
els["ready-screen"].hidden = true;

// Recording context: every method call is logged with the fillStyle in force.
let calls = [];
const ctxState = { fillStyle: null };
const ctxStub = new Proxy(ctxState, {
  get: (target, prop) => (prop in target ? target[prop] : (...args) => { calls.push({ fn: prop, args, fillStyle: target.fillStyle }); }),
  set: (target, prop, value) => { target[prop] = value; return true; },
});
els.board.getContext = () => ctxStub;

const images = [];
class FakeImage { constructor() { images.push(this); } }

let listener = null;
const sandbox = {
  document: { getElementById: (id) => els[id] || (els[id] = makeEl()) }, // later checkpoints add elements
  window: { addEventListener: (type, fn) => { listener = fn; } },
  setInterval: () => 1,
  clearInterval: () => {},
  Image: FakeImage,
  Math,
};
vm.createContext(sandbox);
vm.runInContext(script + "\nthis.__state = state; this.__draw = draw;", sandbox);
const state = sandbox.__state;

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log("PASS " + name); }
  else { fail++; console.log("FAIL " + name + (detail ? " :: " + detail : "")); }
}
function redraw() { calls = []; sandbox.__draw(); return calls; }
function named(list, fn) { return list.filter((c) => c.fn === fn); }
const close = (a, b) => Math.abs(a - b) < 1e-9;
const CELL = 120;

// --- L. Loading ---
check("L1 exactly one Image created", images.length === 1);
const rocket = images[0];
check("L2 src is assets/rocket.svg (relative, no URL scheme)", rocket.src === "assets/rocket.svg", rocket.src);
check("L3 onload handler attached", typeof rocket.onload === "function");
// Line endings are normalized: .gitattributes stores the committed copy with LF.
const lf = (path) => fs.readFileSync(path, "utf8").replace(/\r\n/g, "\n");
check("L4 asset file exists and matches the source art",
  fs.existsSync("assets/rocket.svg") && lf("assets/rocket.svg") === lf("RocketFreight - Rocket.svg"));

// --- F. Fallback before/without load (D14) ---
let c = redraw();
check("F1 not loaded: no drawImage", named(c, "drawImage").length === 0);
check("F2 not loaded: head square in #ffd11a", named(c, "fillRect").some((f) => f.fillStyle === "#ffd11a"));
check("F3 not loaded: notch triangle drawn", named(c, "fill").length === 1 && named(c, "rotate").length === 1);

// --- S. SVG head after load ---
calls = [];
rocket.onload();
check("S1 onload triggers a redraw that draws the image", named(calls, "drawImage").length === 1);
c = redraw();
const img = named(c, "drawImage")[0];
check("S2 draws the loaded Image object", img && img.args[0] === rocket);
check("S3 scaled to 80% of the cell, centered on the origin",
  img && img.args[1] === -48 && img.args[2] === -48 && img.args[3] === 96 && img.args[4] === 96, JSON.stringify(img && img.args.slice(1)));
const tr = named(c, "translate")[0];
check("S4 translated to the head cell centre (0,2) -> (60,300)", tr && tr.args[0] === 60 && tr.args[1] === 300, JSON.stringify(tr && tr.args));
check("S5 no yellow head square once loaded", !named(c, "fillRect").some((f) => f.fillStyle === "#ffd11a"));
check("S6 head cell cleared to the background before the rocket",
  named(c, "fillRect").some((f) => f.fillStyle === "#0b0b0d" && f.args[0] === 0 && f.args[1] === 240 && f.args[2] === CELL && f.args[3] === CELL));
check("S7 save/restore balanced", named(c, "save").length === named(c, "restore").length);

// --- R. Rotation mapping (corrected by decision 040): up 0, right 90, down 180, left 270 degrees ---
for (const [dir, deg] of [["up", 0], ["right", 90], ["down", 180], ["left", 270]]) {
  state.facing = dir;
  const rot = named(redraw(), "rotate");
  check(`R ${dir} -> ${deg} deg`, rot.length === 1 && close(rot[0].args[0], deg * Math.PI / 180), JSON.stringify(rot.map((r) => r.args[0])));
}
// Facing follows a key press on the start screen (CP1), and the rocket redraws.
state.facing = "up";
calls = [];
listener({ code: "ArrowRight", preventDefault() {} });
const rot = named(calls, "rotate");
check("R5 key on start screen redraws the rocket facing right (90 deg)",
  rot.length === 1 && close(rot[0].args[0], 90 * Math.PI / 180) && named(calls, "drawImage").length === 1);

// --- T. Head follows the ship to another cell ---
state.head = { col: 2, row: 1 };
const t2 = named(redraw(), "translate")[0];
check("T1 rocket centred on (2,1) -> (300,180)", t2 && t2.args[0] === 300 && t2.args[1] === 180, JSON.stringify(t2 && t2.args));

console.log(`PASS=${pass} FAIL=${fail}`);
process.exit(fail ? 1 : 0);
