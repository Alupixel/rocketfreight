// Headless Section 4 CP1 test (60 fps requestAnimationFrame render loop + smooth glide).
// Runs index.html's inline script in vm sandboxes with a stub DOM, fake timers, a fake
// requestAnimationFrame and a recording canvas context. It also runs the pre-build script
// (git 8d49e5a) side by side under identical inputs and random numbers to show the grid
// logic is unchanged, then re-runs the Section 3 harnesses.
// Usage, from the project root: node _handoffs/064-cp1-test-harness-from-Codie.js index.html
const fs = require("fs");
const vm = require("vm");
const { execFileSync } = require("child_process");

const htmlPath = process.argv[2];
const extract = (html) => html.match(/<script>([\s\S]*?)<\/script>/)[1];
const script = extract(fs.readFileSync(htmlPath, "utf8"));
const PRE_BUILD = "8d49e5a";
const oldScript = extract(execFileSync("git", ["show", `${PRE_BUILD}:index.html`], { encoding: "utf8" }));

// Deterministic Math.random so both scripts see the same box spawns.
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// opts.raf: provide requestAnimationFrame; opts.rocket: fire the rocket image's onload.
function boot(src, opts = {}) {
  const els = {};
  const makeEl = () => ({ hidden: false, textContent: "", width: 300, height: 150, style: {} });
  ["ready-screen", "game-over", "best-start", "best-over"].forEach((id) => { els[id] = makeEl(); els[id].hidden = true; });
  const calls = [];
  const ctxStub = new Proxy({}, {
    get: (t, p) => (p in t ? t[p] : (...args) => calls.push({ fn: p, args, fillStyle: t.fillStyle })),
    set: (t, p, v) => { t[p] = v; return true; },
  });
  const intervals = new Map();
  const frames = [];
  let nextId = 1;
  let image = null;
  const env = { els, intervals, frames, calls, listener: null };
  const sandbox = {
    document: { getElementById: (id) => els[id] || (els[id] = Object.assign(makeEl(), id === "board" ? { getContext: () => ctxStub } : {})) },
    window: { addEventListener: (type, fn) => { env.listener = fn; } },
    setInterval: (fn, ms) => { const id = nextId++; intervals.set(id, { fn, ms }); return id; },
    clearInterval: (id) => { intervals.delete(id); },
    setTimeout: () => nextId++,
    localStorage: { getItem: () => null, setItem: () => {} },
    Image: class { constructor() { image = this; } },
    Math: Object.assign(Object.create(Math), { random: opts.random || Math.random }),
  };
  if (opts.raf) sandbox.requestAnimationFrame = (fn) => { frames.push(fn); return nextId++; };
  vm.createContext(sandbox);
  const exposeGlide = src.includes("const glide") ? "this.__glide = glide; this.__headCell = headCell; this.__cellSize = cellSize;" : "";
  vm.runInContext(src + `\nthis.__state = state; this.__timer = () => timer; this.__tickForLevel = tickForLevel; ${exposeGlide}`, sandbox);
  if (opts.rocket) image.onload();
  env.S = sandbox;
  env.state = sandbox.__state;
  env.key = (code) => env.listener({ code, preventDefault() {} });
  env.tick = () => { if (intervals.size !== 1) throw new Error("expected one interval, got " + intervals.size); [...intervals.values()][0].fn(); };
  // Run the one pending animation frame at timestamp `now`; returns the draw calls it made.
  env.frame = (now) => {
    if (frames.length !== 1) throw new Error("expected one pending frame, got " + frames.length);
    const fn = frames.pop();
    calls.length = 0;
    fn(now);
    return calls.slice();
  };
  return env;
}

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log("PASS " + name); }
  else { fail++; console.log("FAIL " + name + (detail ? " :: " + detail : "")); }
}

// The rocket head's translate (the only translate in a frame while the SVG is ready).
const headTranslate = (calls) => calls.filter((c) => c.fn === "translate").map((c) => c.args);
const center = (g, cell) => { const s = g.S.__cellSize(); return [cell.col * s + s / 2, cell.row * s + s / 2]; };

// ---------- L. Loop: one requestAnimationFrame chain that only draws ----------
{
  const g = boot(script, { raf: true, rocket: true });
  check("L1 one animation frame requested at page load", g.frames.length === 1);
  const c1 = g.frame(0);
  check("L2 each frame redraws (full background fill + rocket drawImage) and requests exactly one next frame",
    g.frames.length === 1 && c1.some((c) => c.fn === "fillRect" && c.args.join() === "0,0,360,360") && c1.some((c) => c.fn === "drawImage"));
  const snap = JSON.stringify(g.state);
  for (let t = 16; t <= 2000; t += 16) g.frame(t);
  check("L3 frames never start a timer or change game state on the start screen", g.intervals.size === 0 && JSON.stringify(g.state) === snap);
  g.key("ArrowRight"); g.tick();
  const snap2 = JSON.stringify(g.state);
  for (let t = 2016; t <= 4000; t += 16) g.frame(t);
  check("L4 frames mid-play never tick the game (state unchanged, still one 400 ms interval)",
    JSON.stringify(g.state) === snap2 && [...g.intervals.values()].map((i) => i.ms).join() === "400");
  check("L5 the render loop is driven by requestAnimationFrame, tick cadence still by setInterval(tick, tickForLevel(level))",
    /requestAnimationFrame\(renderFrame\)/.test(script) && (script.match(/setInterval\(tick, tickForLevel\(state\.level\)\)/g) || []).length === 2);
}

// ---------- G. Glide: continuous between centers, exact on centers ----------
{
  const g = boot(script, { raf: true, rocket: true });
  g.frame(0);
  check("G1 at rest on the start screen the head is drawn exactly at START's center",
    JSON.stringify(headTranslate(g.frame(16))) === JSON.stringify([center(g, { col: 0, row: 2 })]));
  g.key("ArrowRight");
  g.frame(32);
  g.calls.length = 0;
  g.tick(); // head (0,2) -> (1,2); the glide starts here
  const from = center(g, { col: 0, row: 2 }), to = center(g, g.state.head);
  check("G2 tick draws the head at the cell it left (no jump at the tick)",
    JSON.stringify(headTranslate(g.calls)) === JSON.stringify([from]), JSON.stringify(headTranslate(g.calls)));
  const xs = [];
  for (let t = 48; t <= 32 + 400; t += 16) xs.push(headTranslate(g.frame(t))[0]);
  const mid = xs[11]; // t = 224, progress (224 - 32) / 400 = 0.48
  check("G3 mid-glide the head is drawn between the two centers, on the row's center line",
    mid[0] > from[0] && mid[0] < to[0] && mid[1] === to[1] && Math.abs(mid[0] - (from[0] + 0.48 * 120)) < 1e-9, JSON.stringify(mid));
  check("G4 the glide is monotonic and continuous (no step over 1/25 of a cell per 16 ms frame at 400 ms)",
    xs.every((p, i) => i === 0 || (p[0] >= xs[i - 1][0] && p[0] - xs[i - 1][0] <= 120 * 16 / 400 + 1e-9)));
  const end = headTranslate(g.frame(32 + 400 + 16))[0];
  check("G5 at the center the drawn position is exactly state.head.col*size+size/2, state.head.row*size+size/2 (===)",
    end[0] === g.state.head.col * 120 + 120 / 2 && end[1] === g.state.head.row * 120 + 120 / 2, JSON.stringify(end));
  check("G6 headCell() returns state.head itself once the glide ends", g.S.__headCell() === g.state.head);
  for (let t = 464; t <= 600; t += 16) g.frame(t);
  check("G7 the head rests exactly on the center until the next tick", JSON.stringify(headTranslate(g.frame(616))[0]) === JSON.stringify(to));

  // Vertical glide and the fallback head use the same position.
  const f = boot(script, { raf: true });
  f.frame(0);
  f.key("ArrowUp"); f.tick(); // (0,2) -> (0,1)
  f.frame(200); // progress 0.5
  const headFill = f.calls.filter((c) => c.fn === "fillRect" && c.fillStyle === "#ffd11a").map((c) => c.args);
  check("G8 fallback head (SVG not loaded) glides too: drawn half-way at progress 0.5",
    headFill.length === 1 && headFill[0][0] === 6 && headFill[0][1] === 1.5 * 120 + 6, JSON.stringify(headFill));
  f.frame(400);
  const restFill = f.calls.filter((c) => c.fn === "fillRect" && c.fillStyle === "#ffd11a").map((c) => c.args);
  check("G9 fallback head ends exactly on the logical cell", JSON.stringify(restFill) === JSON.stringify([[6, 126, 108, 108]]), JSON.stringify(restFill));
}

// ---------- T. Timing: glide period equals the tick period; pause freezes; restart resets ----------
{
  const g = boot(script, { raf: true, rocket: true });
  g.frame(0); g.key("ArrowRight"); g.tick();
  check("T1 glide period = tickForLevel(0) = 400 ms", g.S.__glide.ms === 400 && g.S.__glide.progress === 0);
  g.frame(100); // progress 0.25
  g.key("KeyP");
  const p = g.S.__glide.progress;
  for (let t = 116; t <= 3000; t += 16) g.frame(t);
  check("T2 paused: the glide freezes mid-cell (progress unchanged over 2.9 s of frames)", g.S.__glide.progress === p && p === 0.25, String(g.S.__glide.progress));
  g.key("KeyP");
  g.frame(3016); g.frame(3016 + 300);
  check("T3 resume: the glide continues from where it froze and ends on the center", g.S.__glide.progress === 1 && g.S.__headCell() === g.state.head);

  // LVL4 glide period follows the speed ramp.
  const st = g.state;
  st.level = 3; st.cols = st.rows = 6; st.boxesNeeded = st.boxesCollected + 1;
  st.box = { col: st.head.col + 1, row: st.head.row };
  g.tick(); // capture -> LVL4 ready beat
  check("T4 the capturing tick's glide uses that tick's period (400 ms at LVL3)", g.S.__glide.ms === 400);
  st.box = { col: 0, row: 0 };
  g.key("ArrowUp"); g.tick();
  check("T5 at LVL4 the glide period is tickForLevel(4) = 364 ms, same as the interval",
    g.S.__glide.ms === 364 && [...g.intervals.values()][0].ms === 364);

  // A long gap (hidden tab) clamps the glide to the center, never past it.
  g.frame(100000);
  check("T6 a long frame gap clamps progress to 1 (no overshoot)", g.S.__glide.progress === 1);

  // Restart mid-glide: the new run starts at rest on START.
  const r = boot(script, { raf: true, rocket: true });
  r.frame(0); r.key("ArrowUp"); r.tick(); r.tick(); // (0,2) -> (0,1) -> (0,0)
  r.key("ArrowUp"); r.tick(); // into the top wall: crash
  check("T7 setup: crashed", r.state.over === true);
  r.key("KeyR");
  check("T8 R restart: no glide carried over, head drawn exactly on START",
    r.S.__glide.progress === 1 && JSON.stringify(headTranslate(r.frame(16))[0]) === JSON.stringify(center(r, { col: 0, row: 2 })));
  // Blocked opening move: the ship does not glide anywhere.
  const b = boot(script, { raf: true, rocket: true });
  b.frame(0); b.key("ArrowDown"); b.tick(); // bottom wall at START: not committed (3.10)
  check("T9 blocked opening move starts no glide", b.S.__glide.progress === 1 && b.state.waiting === true && b.intervals.size === 0);
}

// ---------- E. Equivalence: grid logic byte-identical to pre-build 8d49e5a ----------
{
  // A random player: arrows, ticks (most often), pause toggles, restarts, and "seek" (the
  // arrow toward the box, so runs reach later levels), over many seeds.
  const actions = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "KeyP", "Space", "KeyR",
    "seek", "seek", "seek", "seek", "tick", "tick", "tick", "tick", "tick", "tick"];
  const seekKey = (s) => {
    if (!s.box) return "ArrowUp";
    const dc = s.box.col - s.head.col, dr = s.box.row - s.head.row;
    return Math.abs(dc) >= Math.abs(dr) ? (dc > 0 ? "ArrowRight" : "ArrowLeft") : (dr > 0 ? "ArrowDown" : "ArrowUp");
  };
  let steps = 0, mismatch = null, levels = 0, crashes = 0, captures = 0;
  for (let seed = 1; seed <= 200 && !mismatch; seed++) {
    const oldG = boot(oldScript, { random: seeded(seed) });
    const newG = boot(script, { random: seeded(seed), raf: true });
    const pick = seeded(seed * 7919);
    let now = 0;
    for (let i = 0; i < 400; i++) {
      let a = actions[Math.floor(pick() * actions.length)];
      if (a === "seek") a = seekKey(oldG.state);
      for (const g of [oldG, newG]) {
        if (a === "tick") { if (g.intervals.size === 1) g.tick(); }
        else g.key(a);
      }
      newG.frame(now += 16);
      const view = (g) => JSON.stringify({ s: g.state, ms: [...g.intervals.values()].map((t) => t.ms), timer: g.S.__timer() !== null,
        overlays: ["start-screen", "ready-screen", "game-over"].map((id) => g.els[id].hidden), hud: g.els.hud.textContent + g.els.hud.style.visibility });
      steps++;
      if (view(oldG) !== view(newG)) { mismatch = `seed ${seed} step ${i} action ${a}\nold ${view(oldG)}\nnew ${view(newG)}`; break; }
      levels = Math.max(levels, newG.state.level);
    }
    crashes += newG.state.over ? 1 : 0;
    captures += newG.state.score;
  }
  check(`E1 ${steps} random steps over 200 seeds: state, interval periods, overlays and HUD identical to ${PRE_BUILD} after every step`, !mismatch, mismatch);
  check(`E2 the random play reached real coverage (max level ${levels}, ${crashes} runs ending crashed, ${captures} final-run points)`, levels >= 2 && crashes > 0 && captures > 0);
  // Source check: the logic functions are textually unchanged apart from the one startGlide line in tick().
  const fnText = (src, name) => src.match(new RegExp(`function ${name}\\([^]*?\\n}\\n`))[0];
  const same = ["tickForLevel", "boardSizeForLevel", "boxesNeededForLevel", "isOnBoard", "isTrailCell", "spawnBox", "advanceLevel", "onKeyDown", "crash", "updateHUD", "freshState"]
    .filter((n) => fnText(oldScript, n) !== fnText(script, n));
  check("E3 logic functions byte-identical to pre-build (tickForLevel, boardSize, boxesNeeded, isOnBoard, isTrailCell, spawnBox, advanceLevel, onKeyDown, crash, updateHUD, freshState)", same.length === 0, same.join(","));
  const tickDiff = fnText(script, "tick").replace("  startGlide(state.head, tickForLevel(state.level));\n", "");
  check("E4 tick() differs from pre-build only by the added startGlide(...) line", tickDiff === fnText(oldScript, "tick"));
}

// ---------- R. Regression: Section 3 harnesses (rAF absent there, loop guarded) ----------
for (const h of ["035-cp1-test-harness-from-Codie.js", "035-cp2-test-harness-from-Codie.js", "045-cp3-test-harness-from-Codie.js", "048-cp4-test-harness-from-Codie.js", "051-cp5-test-harness-from-Codie.js"]) {
  let out = "", ok = true;
  try { out = execFileSync(process.execPath, [`_handoffs/${h}`, htmlPath], { encoding: "utf8" }); }
  catch (e) { ok = false; out = e.stdout || e.message; }
  const summary = (out.match(/PASS=\d+ FAIL=\d+\s*$/) || ["no summary"])[0].trim();
  check(`R ${h}: ${summary}`, ok && / FAIL=0$/.test(summary), out.split("\n").filter((l) => l.startsWith("FAIL")).join(" | "));
}

console.log(`PASS=${pass} FAIL=${fail}`);
process.exit(fail ? 1 : 0);
