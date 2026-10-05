// Headless Section 3 CP5 test (3.4 pause, 3.7 Web Audio boops).
// Runs index.html's inline script in vm sandboxes with a stub DOM, fake timers, a fake
// AudioContext that records every node, then re-runs the CP1-CP4 harnesses.
// Usage, from the project root: node _handoffs/051-cp5-test-harness-from-Codie.js index.html
const fs = require("fs");
const vm = require("vm");
const { execFileSync } = require("child_process");

const htmlPath = process.argv[2];
const html = fs.readFileSync(htmlPath, "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// Fake Web Audio: every context, oscillator and gain node is logged in `audio`.
function makeAudio() {
  const audio = { contexts: [], oscillators: [], gains: [], resumes: 0 };
  class FakeAudioContext {
    constructor() {
      this.state = "running";
      this.currentTime = 5;
      this.destination = { kind: "destination" };
      audio.contexts.push(this);
    }
    resume() { audio.resumes++; this.state = "running"; return Promise.resolve(); }
    createOscillator() {
      const osc = { type: null, frequency: { value: null }, starts: [], stops: [], connects: [],
        start(t) { this.starts.push(t); }, stop(t) { this.stops.push(t); }, connect(n) { this.connects.push(n); } };
      audio.oscillators.push(osc);
      return osc;
    }
    createGain() {
      const node = { connects: [], gain: { value: 1, set: [], ramps: [],
        setValueAtTime(v, t) { this.set.push([v, t]); this.value = v; },
        exponentialRampToValueAtTime(v, t) { this.ramps.push([v, t]); } },
        connect(n) { this.connects.push(n); } };
      audio.gains.push(node);
      return node;
    }
  }
  audio.FakeAudioContext = FakeAudioContext;
  return audio;
}

// audioMode: "audio" (window.AudioContext), "webkit" (only webkitAudioContext),
// "none" (no Web Audio), "throws" (constructor throws).
function boot(audioMode = "audio") {
  const els = {};
  const makeEl = () => ({ hidden: false, textContent: "", width: 300, height: 150,
    style: { display: "", visibility: "", margin: "" } });
  ["ready-screen", "game-over", "best-start", "best-over"].forEach((id) => { els[id] = makeEl(); els[id].hidden = true; });
  const ctxStub = new Proxy({}, { get: (t, p) => (p in t ? t[p] : () => {}), set: (t, p, v) => { t[p] = v; return true; } });
  const intervals = new Map();
  const timeouts = [];
  let nextId = 1;
  const audio = makeAudio();
  const win = { addEventListener: (type, fn) => { env.listener = fn; } };
  if (audioMode === "audio") win.AudioContext = audio.FakeAudioContext;
  if (audioMode === "webkit") win.webkitAudioContext = audio.FakeAudioContext;
  if (audioMode === "throws") win.AudioContext = class { constructor() { throw new Error("NotAllowedError"); } };
  const env = { els, intervals, timeouts, audio, listener: null };
  const sandbox = {
    document: { getElementById: (id) => els[id] || (els[id] = Object.assign(makeEl(), id === "board" ? { getContext: () => ctxStub } : {})) },
    window: win,
    setInterval: (fn, ms) => { const id = nextId++; intervals.set(id, { fn, ms }); return id; },
    clearInterval: (id) => { intervals.delete(id); },
    setTimeout: (fn, ms) => { timeouts.push({ fn, ms }); return nextId++; },
    localStorage: { getItem: () => null, setItem: () => {} },
    Image: class {},
    Math,
  };
  vm.createContext(sandbox);
  vm.runInContext(script + `
this.__state = state; this.__timer = () => timer; this.__audioCtx = () => audioCtx; this.__crash = crash;
this.__tick = tick; this.__tickForLevel = tickForLevel; this.__ensureAudioContext = ensureAudioContext;
this.__playBoop = playBoop; this.__playDoubleBoop = playDoubleBoop;`, sandbox);
  env.S = sandbox;
  env.state = sandbox.__state;
  env.key = (code, mods = {}) => { let prevented = false; env.listener({ code, ...mods, preventDefault() { prevented = true; } }); return prevented; };
  env.tick = () => { if (intervals.size !== 1) throw new Error("expected one interval, got " + intervals.size); [...intervals.values()][0].fn(); };
  env.liveMs = () => JSON.stringify([...intervals.values()].map((t) => t.ms));
  // Start play: first key, then the hold tick commits the move (ship at (1,2) moving right).
  env.startPlay = () => { env.key("ArrowRight"); env.tick(); };
  env.snapshot = () => JSON.stringify(env.state);
  return env;
}

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log("PASS " + name); }
  else { fail++; console.log("FAIL " + name + (detail ? " :: " + detail : "")); }
}

// ---------- P. Pause (3.4) ----------
{
  let g = boot();
  check("P1 fresh state: paused === false", g.state.paused === false);
  // Start screen (waiting).
  let before = g.snapshot();
  const prevP = g.key("KeyP");
  check("P3 P on the start screen (waiting) ignored", g.state.paused === false && g.snapshot() === before && g.S.__timer() === null);
  const prevSpace = g.key("Space");
  check("P5 Space on the start screen (waiting) ignored", g.state.paused === false && g.snapshot() === before);
  check("P13 P/Space default prevented even when ignored (Space must not scroll the page)", prevP && prevSpace);
  // Ready beat (waiting): collect the training box.
  g.key("ArrowRight"); g.tick(); g.tick(); g.key("ArrowUp"); g.tick();
  check("P14 setup: on the LVL1 ready beat", g.state.waiting === true && g.state.level === 1);
  before = g.snapshot();
  g.key("KeyP"); g.key("Space");
  check("P15 P/Space on a ready beat ignored (no timer, no state change)", g.state.paused === false && g.snapshot() === before && g.intervals.size === 0);
  // Game over.
  g.S.__crash();
  before = g.snapshot();
  g.key("KeyP");
  check("P2 P at game over ignored", g.state.paused === false && g.snapshot() === before);
  g.key("Space");
  check("P4 Space at game over ignored", g.state.paused === false && g.snapshot() === before && !g.els["game-over"].hidden);

  // Mid-play.
  g = boot(); g.startPlay();
  check("P16 setup: mid-play (waiting false, over false, one 400 ms timer)", !g.state.waiting && !g.state.over && g.liveMs() === "[400]");
  g.key("KeyP");
  check("P6 P mid-play pauses and stops the timer", g.state.paused === true && g.S.__timer() === null && g.intervals.size === 0);
  const frozen = g.snapshot();
  check("P17 while paused nothing can tick: head, score and level frozen", g.intervals.size === 0 && g.snapshot() === frozen);
  check("P18 HUD stays visible while paused", g.els.hud.style.visibility === "visible");
  g.key("KeyP");
  check("P8 P again resumes and restarts the timer", g.state.paused === false && g.S.__timer() !== null && g.intervals.size === 1);
  g.key("Space");
  check("P7 Space mid-play pauses and stops the timer", g.state.paused === true && g.S.__timer() === null && g.intervals.size === 0);
  g.key("Space");
  check("P9 Space again resumes and restarts the timer", g.state.paused === false && g.S.__timer() !== null && g.intervals.size === 1);
  const headBefore = { ...g.state.head };
  g.tick();
  check("P19 play continues after resume (ship moves right)", g.state.head.col === headBefore.col + 1 && g.state.head.row === headBefore.row);

  // Resume speed at LVL4: force a capture that completes LVL3, then start play.
  g = boot(); g.startPlay();
  const st = g.state;
  st.level = 3; st.cols = st.rows = 6; st.boxesNeeded = st.boxesCollected + 1;
  st.box = { col: st.head.col + 1, row: st.head.row };
  g.tick(); // -> LVL4 ready beat
  st.box = { col: 0, row: 0 };
  g.key("ArrowUp"); g.tick(); // first move at LVL4
  g.key("KeyP"); g.key("KeyP");
  const iv = [...g.intervals.values()][0];
  check("P10 resumed timer runs tick() at tickForLevel(4) = 364 ms", g.intervals.size === 1 && iv.ms === 364 && iv.ms === g.S.__tickForLevel(st.level) && iv.fn === g.S.__tick, g.liveMs());

  // Direction key while paused queues, does not resume.
  g = boot(); g.startPlay(); // moving right at (1,2)
  g.key("KeyP");
  g.key("ArrowUp");
  check("P11 direction key while paused is queued, timer stays stopped, still paused",
    g.state.queued === "up" && g.state.paused === true && g.intervals.size === 0 && g.state.head.col === 1 && g.state.head.row === 2);
  g.key("ArrowLeft");
  check("P20 D2 still applies while paused (reversal of 'right' ignored)", g.state.queued === "up");
  g.key("KeyP"); g.tick();
  check("P21 queued direction applied after resume", g.state.head.col === 1 && g.state.head.row === 1 && g.state.direction === "up");

  // crash() regardless of paused.
  g = boot(); g.startPlay(); g.key("KeyP");
  g.S.__crash();
  check("P12 crash() while paused still ends the game and shows game over", g.state.over === true && !g.els["game-over"].hidden && g.intervals.size === 0);
  g.key("KeyR");
  check("P22 R restart clears paused", g.state.paused === false && g.state.waiting === true && !g.els["start-screen"].hidden);

  // Modified P (Ctrl+P prints) is left to the browser.
  g = boot(); g.startPlay();
  const prevented = g.key("KeyP", { ctrlKey: true });
  check("P23 Ctrl+P not intercepted and does not pause", prevented === false && g.state.paused === false && g.intervals.size === 1);
}

// ---------- S. Sound (3.7) ----------
{
  let g = boot();
  check("S1 no AudioContext created on page load", g.audio.contexts.length === 0 && g.S.__audioCtx() === null);
  g.key("ArrowRight");
  check("S2 first keypress creates the AudioContext", g.audio.contexts.length === 1 && g.S.__audioCtx() === g.audio.contexts[0]);
  g.key("ArrowRight"); g.key("KeyX");
  check("S2b later keypresses reuse the same context (no new contexts)", g.audio.contexts.length === 1);
  g.audio.contexts[0].state = "suspended";
  g.key("KeyX");
  check("S2c a suspended context is resumed on the next keypress", g.audio.resumes === 1 && g.audio.contexts.length === 1);
  check("S2d no sound from keypresses alone", g.audio.oscillators.length === 0 && g.timeouts.length === 0);

  // Non-level-completing capture at LVL1: one boop.
  g.tick(); g.tick(); g.key("ArrowUp"); g.tick(); // training capture -> LVL1 (double boop, checked below)
  const afterTraining = g.audio.oscillators.length;
  const st = g.state;
  st.box = { col: st.head.col, row: st.head.row - 1 };
  g.key("ArrowUp"); g.tick();
  const newOsc = g.audio.oscillators.slice(afterTraining);
  check("S3 a box pickup plays exactly one boop: sine, 180 Hz", st.score === 2 && newOsc.length === 1 && newOsc[0].type === "sine" && newOsc[0].frequency.value === 180,
    JSON.stringify(newOsc.map((o) => [o.type, o.frequency.value])));
  const gain = g.audio.gains[g.audio.gains.length - 1];
  const osc = newOsc[0];
  const dest = g.audio.contexts[0].destination;
  check("S4 gain 0.15 at t, exponential decay to 0.001 at t+0.15; osc -> gain -> destination; start t, stop t+0.15",
    JSON.stringify(gain.gain.set) === "[[0.15,5]]" && JSON.stringify(gain.gain.ramps) === "[[0.001,5.15]]" &&
    osc.connects[0] === gain && gain.connects[0] === dest &&
    JSON.stringify(osc.starts) === "[5]" && JSON.stringify(osc.stops) === "[5.15]",
    JSON.stringify({ set: gain.gain.set, ramps: gain.gain.ramps, starts: osc.starts, stops: osc.stops }));
  check("S4b pickup schedules no timeout", g.timeouts.length === 1); // only the training level-up's second note

  // Level-up: double boop.
  g = boot(); g.key("ArrowRight"); g.tick(); g.tick(); g.key("ArrowUp");
  const base = g.audio.oscillators.length;
  g.tick(); // capture the training box -> advanceLevel
  check("S5a level-up plays the first note at once (one oscillator, not two)", g.audio.oscillators.length - base === 1 && g.state.waiting && g.state.level === 1,
    String(g.audio.oscillators.length - base));
  check("S5b second note scheduled once, 200 ms later", g.timeouts.length === 1 && g.timeouts[0].ms === 200);
  g.timeouts[0].fn();
  const two = g.audio.oscillators.slice(base);
  check("S5c after 200 ms: exactly two identical boops for the level-up", two.length === 2 && two.every((o) => o.type === "sine" && o.frequency.value === 180 && o.stops.length === 1));

  // Static: only one oscillator/gain creation site, one setTimeout, no other audio APIs.
  const count = (re) => (script.match(re) || []).length;
  check("S6 source creates oscillators/gains in one place only, and uses no other audio API",
    count(/createOscillator\(/g) === 1 && count(/createGain\(/g) === 1 && count(/setTimeout\(/g) === 1 &&
    !/<audio|HTMLAudioElement|new Audio\(|AudioBufferSourceNode|MediaRecorder|createBufferSource|https?:\/\//.test(html.replace(/<!--[\s\S]*?-->/g, "")));
  const calls = count(/playBoop\(\)|playDoubleBoop\(\)/g);
  check("S6b sound call sites: boop on pickup, double boop on level-up, the 200 ms note (3 calls + 1 timer ref)",
    count(/\bplayBoop\(\);/g) === 2 && count(/\bplayDoubleBoop\(\);/g) === 1 && count(/setTimeout\(playBoop, 200\)/g) === 1, String(calls));

  // R restart: no sound.
  g = boot(); g.startPlay(); g.S.__crash();
  const o1 = g.audio.oscillators.length, t1 = g.timeouts.length;
  check("S9 crash plays nothing", o1 === 0 && t1 === 0);
  g.key("KeyR");
  check("S7 R restart plays nothing", g.audio.oscillators.length === o1 && g.timeouts.length === t1 && g.state.waiting);

  // No Web Audio / webkit-only / constructor throws.
  for (const mode of ["none", "throws"]) {
    let ok = true, err = "";
    try {
      g = boot(mode);
      g.key("ArrowRight"); g.tick(); g.tick(); g.key("ArrowUp"); g.tick(); // capture -> level-up
      g.state.box = { col: g.state.head.col, row: g.state.head.row - 1 };
      g.key("ArrowUp"); g.tick(); // pickup
      ok = g.S.__audioCtx() === null && g.state.score === 2 && g.state.level === 1 && g.timeouts.length === 0;
      g.S.__ensureAudioContext(); g.S.__playBoop(); g.S.__playDoubleBoop();
      ok = ok && g.S.__audioCtx() === null;
    } catch (e) { ok = false; err = e.message; }
    check(`S8 Web Audio ${mode === "none" ? "unavailable" : "constructor throws"}: no throw, audioCtx stays null, game plays on`, ok, err);
  }
  g = boot("webkit"); g.key("ArrowRight");
  check("S8b webkitAudioContext fallback is used when AudioContext is missing", g.audio.contexts.length === 1);

  // Sound does not touch game state.
  g = boot(); g.startPlay();
  const snap = g.snapshot();
  g.S.__ensureAudioContext(); g.S.__playBoop(); g.S.__playDoubleBoop(); g.timeouts.forEach((t) => t.fn());
  check("S10 audio functions leave state unchanged", g.snapshot() === snap && g.audio.oscillators.length === 3);
}

// ---------- R. Regression: CP1-CP4 harnesses ----------
for (const h of ["035-cp1-test-harness-from-Codie.js", "035-cp2-test-harness-from-Codie.js", "045-cp3-test-harness-from-Codie.js", "048-cp4-test-harness-from-Codie.js"]) {
  let out = "", ok = true;
  try { out = execFileSync(process.execPath, [`_handoffs/${h}`, htmlPath], { encoding: "utf8" }); }
  catch (e) { ok = false; out = e.stdout || e.message; }
  const summary = (out.match(/PASS=\d+ FAIL=\d+\s*$/) || ["no summary"])[0].trim();
  check(`R ${h}: ${summary}`, ok && / FAIL=0$/.test(summary), out.split("\n").filter((l) => l.startsWith("FAIL")).join(" | "));
}

console.log(`PASS=${pass} FAIL=${fail}`);
process.exit(fail ? 1 : 0);
