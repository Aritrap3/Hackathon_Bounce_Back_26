/* ==========================================================================
   SPRINGBACK  -  00_core.js
   Namespace, physics constants, math helpers, seeded random numbers,
   keyboard/touch input, tiny sound synth, and saved progress.
   Nothing in this file draws anything.
   ========================================================================== */
var SB = (typeof globalThis.SB === 'object' && globalThis.SB) || (globalThis.SB = {});

/* ---- Physics and view constants (pixels and seconds) ---- */
SB.PHYS = Object.freeze({
  STEP: 1 / 120,      // fixed simulation step
  G: 2000,            // gravity
  VB: 820,            // base bounce speed, apex about 168 px
  VX: 300,            // top steering speed
  ACC: 2600,          // steering acceleration
  FRIC: 2000,         // slow-down when no key is held
  R: 18,              // Bo's radius
  SUPER: 1.2,         // timed Super Bounce multiplier
  SPRING: 1.45,       // spring pad multiplier
  BOUNCE_CAP: 1.65,   // never bounce harder than this
  SLAM: 2.3,          // gravity multiplier while slamming down
  VY_MAX: 1500,
  BUFFER: 0.14,       // seconds before landing that a Super Bounce press still counts
  FALL_Y: 760,        // below this line Bo has fallen into a gap
  VIEW_W: 960,
  VIEW_H: 540
});

/* ---- Small math helpers ---- */
SB.util = {
  clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
  lerp: function (a, b, t) { return a + (b - a) * t; },
  approach: function (v, target, delta) {
    return v < target ? Math.min(v + delta, target) : Math.max(v - delta, target);
  },
  smooth: function (t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); },
  easeOutBack: function (t) {
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  hexToRgb: function (h) {
    h = h.replace('#', '');
    return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
  },
  mix: function (a, b, t) {            // blend two #rrggbb colours, returns "rgb(...)"
    var A = SB.util.hexToRgb(a), B = SB.util.hexToRgb(b);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' +
      Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')';
  }
};

/* ---- Seeded random numbers (mulberry32) so every level is the same each time ---- */
SB.rng = function (seed) {
  var a = seed >>> 0;
  function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next: next,
    range: function (lo, hi) { return lo + (hi - lo) * next(); },
    int: function (lo, hi) { if (hi < lo) hi = lo; return Math.floor(lo + (hi - lo + 1) * next()); },
    chance: function (p) { return next() < p; },
    pick: function (arr) { return arr[Math.floor(next() * arr.length)]; }
  };
};

/* ---- Input: keyboard plus on-screen buttons. The sim only ever sees read(). ---- */
SB.createInput = function () {
  var st = {
    left: false, right: false, down: false,
    vLeft: false, vRight: false, vDown: false,   // on-screen (virtual) buttons
    boostQueued: false,
    capture: false,                              // true only while a run is in progress
    onPause: null, onMute: null
  };
  var steerKeys = {
    ArrowLeft: 'left', a: 'left', A: 'left',
    ArrowRight: 'right', d: 'right', D: 'right',
    ArrowDown: 'down', s: 'down', S: 'down'
  };
  var boostKeys = { ' ': 1, ArrowUp: 1, w: 1, W: 1 };

  function onDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (k === 'p' || k === 'P' || k === 'Escape') { if (st.onPause) st.onPause(k); return; }
    if (k === 'm' || k === 'M') { if (st.onMute) st.onMute(); return; }
    if (!st.capture) return;                     // menus keep normal keyboard behaviour
    if (steerKeys[k]) { st[steerKeys[k]] = true; e.preventDefault(); }
    else if (boostKeys[k]) { if (!e.repeat) st.boostQueued = true; e.preventDefault(); }
  }
  function onUp(e) { if (steerKeys[e.key]) st[steerKeys[e.key]] = false; }

  st.read = function () {
    var move = (st.left || st.vLeft ? -1 : 0) + (st.right || st.vRight ? 1 : 0);
    var c = { move: move, slam: st.down || st.vDown, boost: st.boostQueued };
    st.boostQueued = false;
    return c;
  };
  st.clear = function () {
    st.left = st.right = st.down = st.vLeft = st.vRight = st.vDown = st.boostQueued = false;
  };
  st.attach = function () {
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', st.clear);
  };
  return st;
};

/* ---- Sound: a few synthesized blips, no audio files ---- */
SB.audio = (function () {
  var ctx = null, master = null, muted = false;
  function ensure() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.45;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }
  function unlock() {
    var c = ensure();
    if (c && c.state === 'suspended') { try { c.resume(); } catch (e) {} }
  }
  function tone(f0, dur, o) {
    if (muted || !ctx) return;
    o = o || {};
    var t0 = ctx.currentTime + (o.delay || 0);
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f0, t0);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t0 + dur);
    var v = o.vol == null ? 0.18 : o.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, delay) {
    if (muted || !ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var n = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, n, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf; g.gain.value = vol;
    src.connect(g); g.connect(master); src.start(t0);
  }
  var sfx = {
    bounce: function () { tone(260, 0.09, { f1: 420, vol: 0.12 }); },
    super: function () { tone(330, 0.12, { type: 'triangle', f1: 760, vol: 0.2 }); tone(660, 0.16, { delay: 0.04, vol: 0.1 }); },
    spring: function () { tone(200, 0.2, { type: 'triangle', f1: 900, vol: 0.2 }); },
    token: function () { tone(880, 0.07, { vol: 0.09 }); tone(1320, 0.09, { delay: 0.05, vol: 0.07 }); },
    helper: function () { [523, 659, 784].forEach(function (f, i) { tone(f, 0.14, { type: 'triangle', delay: i * 0.07, vol: 0.16 }); }); },
    hit: function () { noise(0.18, 0.22); tone(150, 0.2, { type: 'sawtooth', f1: 60, vol: 0.16 }); },
    shield: function () { tone(500, 0.12, { type: 'square', f1: 900, vol: 0.07 }); },
    stomp: function () { tone(300, 0.1, { type: 'square', f1: 600, vol: 0.09 }); tone(600, 0.12, { type: 'triangle', delay: 0.05, vol: 0.12 }); },
    fall: function () { tone(400, 0.5, { f1: 90, vol: 0.15 }); },
    bounceback: function () { [392, 523, 659, 880].forEach(function (f, i) { tone(f, 0.18, { type: 'triangle', delay: i * 0.08, vol: 0.18 }); }); },
    warn: function () { tone(620, 0.1, { type: 'square', vol: 0.06 }); tone(620, 0.1, { type: 'square', delay: 0.16, vol: 0.06 }); },
    crumble: function () { noise(0.12, 0.1); },
    win: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.28, { type: 'triangle', delay: i * 0.1, vol: 0.18 }); }); },
    lose: function () { [392, 330, 262].forEach(function (f, i) { tone(f, 0.3, { delay: i * 0.16, vol: 0.15 }); }); },
    click: function () { tone(520, 0.05, { vol: 0.1 }); },
    pick: function () { tone(700, 0.06, { type: 'triangle', vol: 0.12 }); }
  };
  return {
    unlock: unlock,
    play: function (name) { try { if (sfx[name]) sfx[name](); } catch (e) {} },
    setMuted: function (m) { muted = !!m; },
    isMuted: function () { return muted; }
  };
})();

/* ---- Saved progress and settings (kept in this browser only; fails quietly) ---- */
SB.save = (function () {
  var KEY = 'springback.v1';
  var data = { stars: {}, best: {}, muted: false, reduce: null };
  var listener = null;
  function sanitize(src) {
    var out = { stars: {}, best: {}, muted: false, reduce: null };
    if (!src || typeof src !== 'object') return out;
    var k;
    if (src.stars && typeof src.stars === 'object') {
      for (k in src.stars) if (/^[a-z]+$/.test(k) && Number.isInteger(src.stars[k]) && src.stars[k] >= 0 && src.stars[k] <= 3) out.stars[k] = src.stars[k];
    }
    if (src.best && typeof src.best === 'object') {
      for (k in src.best) if (/^[a-z]+$/.test(k) && isFinite(src.best[k]) && src.best[k] >= 0 && src.best[k] <= 100) out.best[k] = Math.round(src.best[k]);
    }
    out.muted = src.muted === true;
    out.reduce = (src.reduce === true || src.reduce === false) ? src.reduce : null;
    return out;
  }
  function persist() {
    try { window.localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
    if (listener) listener(data);
  }
  return {
    load: function () {
      try { var raw = window.localStorage.getItem(KEY); if (raw) data = sanitize(JSON.parse(raw)); } catch (e) {}
      return data;
    },
    restore: function (d) { data = sanitize(d); },
    snapshot: function () { return JSON.parse(JSON.stringify(data)); },
    get: function () { return data; },
    stars: function (id) { return data.stars[id] || 0; },
    best: function (id) { return data.best[id] || 0; },
    totalStars: function () { var s = 0; for (var k in data.stars) s += data.stars[k]; return s; },
    record: function (id, stars, score) {
      if (stars > (data.stars[id] || 0)) data.stars[id] = stars;
      if (score > (data.best[id] || 0)) data.best[id] = score;
      persist();
    },
    setMuted: function (m) { data.muted = !!m; persist(); },
    setReduce: function (v) { data.reduce = v; persist(); },
    onChange: function (fn) { listener = fn; }
  };
})();

/* ---- Reduced motion: the viewer's setting wins, otherwise the system setting ---- */
SB.motionReduced = function () {
  var r = SB.save.get().reduce;
  if (r === true || r === false) return r;
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
};

/* ---- Tries in this visit. A failed try gives a comeback bonus on the next one. ---- */
SB.session = {
  attempts: {},
  bonusFor: function (id) { return Math.min(2, this.attempts[id] || 0); },
  failed: function (id) { this.attempts[id] = (this.attempts[id] || 0) + 1; },
  won: function (id) { this.attempts[id] = 0; }
};
