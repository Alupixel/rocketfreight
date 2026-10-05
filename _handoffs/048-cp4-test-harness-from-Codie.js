// Headless Section 3 CP4 test (3.5 level+score HUD, 3.6 localStorage high score, 3.9 where-am-I label).
// Runs index.html's inline script in vm sandboxes with a stub DOM, fake timers, a recording
// canvas context and a swappable localStorage, then re-runs the CP1-CP3 harnesses.
// Usage, from the project root: node _handoffs/048-cp4-test-harness-from-Codie.js index.html
const fs = require("fs");
const vm = require("vm");
const { execFileSync } = require("child_process");

const htmlPath = process.argv[2];
const html = fs.readFileSync(htmlPath, "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const KEY = "rocketfreight-best";
const HUD_RE = /^LVL \d+.*Score: \d+$/;

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
  };
}

// Boots a fresh page. storage: an object to expose as localStorage, "absent" for an
// undefined global, or "throws" for a getter that throws (blocked storage).
function boot(storage) {
  const els = {};
  const makeEl = () => ({ hidden: false, textContent: "", width: 300, height: 150, style: {} });
  ["ready-screen", "game-over", "best-start", "best-over"].forEach((id) => { els[id] = makeEl(); els[id].hidden = true; });
  const calls = [];
  const ctxState = { fillStyle: null, strokeStyle: null, font: null, textAlign: null, textBaseline: null };
  const ctx = new Proxy(ctxState, {
    get: (t, p) => (p in t ? t[p] : (...args) => { calls.push({ fn: p, args, fillStyle: t.fillStyle, font: t.font, textAlign: t.textAlign, textBaseline: t.textBaseline }); }),
    set: (t, p, v) => { t[p] = v; return true; },
  });
  const intervals = new Map();
  let nextId = 1;
  const env = { els, calls, intervals, listener: null };
  const sandbox = {
    document: { getElementById: (id) => els[id] || (els[id] = Object.assign(makeEl(), id === "board" ? { getContext: () => ctx } : {})) },
    window: { addEventListener: (type, fn) => { env.listener = fn; } },
    setInterval: (fn, ms) => { const id = nextId++; intervals.set(id, { fn, ms }); return id; },
    clearInterval: (id) => { intervals.delete(id); },
    Image: class {},
    Math,
  };
  if (storage === "throws") Object.defineProperty(sandbox, "localStorage", { get() { throw new Error("SecurityError: storage blocked"); } });
  else if (storage !== "absent") sandbox.localStorage = storage;
  vm.createContext(sandbox);
  vm.runInContext(script + "\nthis.__state = state; this.__draw = draw; this.__advanceLevel = advanceLevel; this.__cellSize = cellSize; this.__COLORS = COLORS; this.__crash = crash;", sandbox);
  env.S = sandbox;
  env.state = sandbox.__state;
  env.key = (code) => env.listener({ code, preventDefault() {} });
  env.tick = () => { if (intervals.size !== 1) throw new Error("expected one interval, got " + intervals.size); [...intervals.values()][0].fn(); };
  env.hud = () => els.hud.textContent;
  env.hudShown = () => els.hud.style.visibility === "visible";
  // Training run: right, right, up collects the box at (2,1) -> LVL1 ready beat (score 1).
  env.collectTraining = () => { env.key("ArrowRight"); env.tick(); env.tick(); env.key("ArrowUp"); env.tick(); };
  // Ends the run through the game's own crash() (high-score update, overlays, HUD).
  env.crashNow = () => sandbox.__crash();
  return env;
}

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log("PASS " + name); }
  else { fail++; console.log("FAIL " + name + (detail ? " :: " + detail : "")); }
}

// ---------- H. Level + score HUD (3.5) ----------
{
  const g = boot(memoryStorage());
  check("H1 load: HUD text LVL 0 · Score: 0, hidden on the start screen", g.hud() === "LVL 0 · Score: 0" && g.els.hud.style.visibility === "hidden", `${g.hud()} / ${g.els.hud.style.visibility}`);
  g.key("ArrowRight");
  check("H2 first key (hold window): HUD still hidden", g.els.hud.style.visibility === "hidden");
  g.tick();
  check("H3 first committed move: HUD visible during play", g.hudShown() && HUD_RE.test(g.hud()), g.hud());
  g.tick(); g.key("ArrowUp"); g.tick(); // capture training box -> LVL1 ready beat
  check("H4 level advance: HUD text updates to LVL 1 · Score: 1", g.hud() === "LVL 1 · Score: 1", g.hud());
  check("H5 ready beat: HUD hidden", g.els.hud.style.visibility === "hidden");
  const st = g.state;
  // Put a box right in front of the ship for a mid-level pickup.
  st.box = { col: st.head.col, row: st.head.row - 1 };
  g.key("ArrowUp"); g.tick();
  check("H6 box pickup: HUD shows live score, visible again", g.hud() === "LVL 1 · Score: 2" && g.hudShown() && HUD_RE.test(g.hud()), g.hud());
  // Level advance during play: force the next capture to complete the level.
  st.boxesNeeded = st.boxesCollected + 1; st.box = { col: st.head.col + 1, row: st.head.row };
  g.key("ArrowRight"); g.tick();
  check("H7 second level advance: LVL 2 · Score: 3", g.hud() === "LVL 2 · Score: 3" && st.level === 2, g.hud());
  g.crashNow();
  check("H8 game over: HUD hidden, last text kept", g.state.over && g.els.hud.style.visibility === "hidden" && HUD_RE.test(g.hud()));
  g.key("KeyR");
  check("H9 restart: HUD reset to LVL 0 · Score: 0 and hidden", g.hud() === "LVL 0 · Score: 0" && g.els.hud.style.visibility === "hidden");
  check("H10 HUD element is the page-level #hud (separate from the canvas)", !!g.els.hud && g.els.hud !== g.els.board);
  check("H11 HTML has #hud and no stale #score-readout", /<div id="hud"/.test(html) && !/score-readout/.test(html));
}

// ---------- S. localStorage high score (3.6) ----------
{
  const store = memoryStorage();
  let g = boot(store);
  check("S1 empty storage: start screen shows Best: 0, key not written yet", !g.els["best-start"].hidden && g.els["best-start"].textContent === "Best: 0" && !store.data.has(KEY));
  g.collectTraining(); g.crashNow(); // score 1
  check("S2 run ends with score 1: storage holds \"1\"", store.getItem(KEY) === "1", String(store.getItem(KEY)));
  check("S3 game-over screen shows Best: 1", !g.els["best-over"].hidden && g.els["best-over"].textContent === "Best: 1");
  g.key("KeyR");
  check("S4 after R, start screen shows Best: 1", g.els["best-start"].textContent === "Best: 1");
  g.crashNow(); // score 0
  check("S5 lower score (0) leaves the stored best at 1", store.getItem(KEY) === "1" && g.els["best-over"].textContent === "Best: 1");

  g = boot(store); // simulated reload with the same storage
  check("S6 reload: stored best read back and shown on the start screen", g.els["best-start"].textContent === "Best: 1" && !g.els["best-start"].hidden);
  g.collectTraining();
  g.state.box = { col: g.state.head.col, row: g.state.head.row - 1 };
  g.key("ArrowUp"); g.tick(); // score 2
  g.crashNow();
  check("S7 beating the best (2 > 1) updates storage and display", store.getItem(KEY) === "2" && g.els["best-over"].textContent === "Best: 2", String(store.getItem(KEY)));
  g = boot(store);
  check("S8 second reload shows Best: 2", g.els["best-start"].textContent === "Best: 2");

  const junk = memoryStorage({ [KEY]: "abc" });
  g = boot(junk);
  check("S9 corrupt stored value reads as 0", g.els["best-start"].textContent === "Best: 0");
  g.collectTraining(); g.crashNow();
  check("S10 corrupt value is replaced by a real best", junk.getItem(KEY) === "1");

  for (const [label, storage] of [["undefined", "absent"], ["throwing getter", "throws"]]) {
    let ok = true, err = "";
    try {
      g = boot(storage);
      g.collectTraining();
      g.state.box = { col: 3, row: 3 }; // keep the random box out of the next cell
      g.key("ArrowUp"); g.tick();
      ok = g.hud() === "LVL 1 · Score: 1" && g.hudShown();
      g.crashNow();
      ok = ok && g.state.over && g.els["best-start"].hidden && g.els["best-over"].hidden;
    } catch (e) { ok = false; err = e.message; }
    check(`S11 localStorage ${label}: no crash, HUD works, best score hidden`, ok, err);
  }

  const quota = memoryStorage();
  quota.setItem = () => { throw new Error("QuotaExceededError"); };
  let ok = true, err = "";
  try {
    g = boot(quota); g.collectTraining(); g.crashNow();
    ok = g.els["best-over"].textContent === "Best: 1" && !g.els["best-over"].hidden;
  } catch (e) { ok = false; err = e.message; }
  check("S12 setItem throws: no crash, best still shown for the session", ok, err);
}

// ---------- L. Where-am-I label on the canvas (3.9) ----------
{
  const g = boot(memoryStorage());
  const labels = () => { g.calls.length = 0; g.S.__draw(); return g.calls.filter((c) => c.fn === "fillText"); };
  let t = labels();
  check("L1 LVL0 label reads Training", t.length === 1 && t[0].args[0] === "Training", JSON.stringify(t.map((x) => x.args[0])));
  check("L2 LVL0 label at bottom-right, inset 8% of the 120 px cell (350.4, 350.4), right/bottom aligned",
    t[0].args[1] === 360 - 9.6 && t[0].args[2] === 360 - 9.6 && t[0].textAlign === "right" && t[0].textBaseline === "bottom", JSON.stringify(t[0].args));
  check("L3 LVL0 font 24px (0.2 x cell)", /^24px /.test(t[0].font), t[0].font);
  check("L4 label colour is the muted COLORS.label", t[0].fillStyle === g.S.__COLORS.label && /rgba\(208, 208, 208, 0\.5\)/.test(g.S.__COLORS.label));
  const order = g.calls.map((c) => c.fn === "fillText" ? "label" : c.fn === "fillRect" && c.fillStyle === g.S.__COLORS.box ? "box" : c.fn === "fillRect" && /^rgb\(/.test(c.fillStyle) ? "trail" : null).filter(Boolean);
  check("L5 drawn after the box and before the trail", order.indexOf("box") < order.indexOf("label") && order.indexOf("label") < order.indexOf("trail"), order.join(","));
  let allOk = true; const notes = [];
  for (let level = 1; level <= 11; level++) {
    g.S.__advanceLevel();
    const cs = g.S.__cellSize();
    const [l] = labels();
    const px = Math.max(8, cs * 0.2);
    const okHere = l && l.args[0] === `LVL ${level}` && Math.abs(l.args[1] - (360 - cs * 0.08)) < 1e-9 && l.args[1] === l.args[2] &&
      l.font.startsWith(`${px}px `) && px >= 8;
    if (!okHere) { allOk = false; notes.push(`L${level}: ${l && l.args.join(",")} ${l && l.font}`); }
  }
  check("L6 levels 1..11: text LVL n, corner position 360 - 0.08*cell, font max(8, 0.2*cell) px", allOk, notes.join("; "));
  const [last] = labels();
  check("L7 12x12: font 8px (floor), label still inside the canvas", last.font.startsWith("8px ") && last.args[1] > 350 && last.args[1] < 360, last.font);
}

// ---------- R. Regression: CP1, CP2, CP3 harnesses ----------
for (const h of ["035-cp1-test-harness-from-Codie.js", "035-cp2-test-harness-from-Codie.js", "045-cp3-test-harness-from-Codie.js"]) {
  let out = "", ok = true;
  try { out = execFileSync(process.execPath, [`_handoffs/${h}`, htmlPath], { encoding: "utf8" }); }
  catch (e) { ok = false; out = e.stdout || e.message; }
  const summary = (out.match(/PASS=\d+ FAIL=\d+/) || ["no summary"])[0];
  check(`R ${h}: ${summary}`, ok && / FAIL=0$/.test(summary), out.split("\n").filter((l) => l.startsWith("FAIL")).join(" | "));
}

console.log(`PASS=${pass} FAIL=${fail}`);
process.exit(fail ? 1 : 0);
