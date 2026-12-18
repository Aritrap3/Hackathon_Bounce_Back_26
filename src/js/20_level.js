/* ==========================================================================
   SPRINGBACK  -  20_level.js
   Builds each chapter's course from its data. Every jump is checked against
   the real physics numbers, so no gap is ever too wide to cross.
   ========================================================================== */

/* How far (px) Bo can travel sideways, bouncing at speed v, between two tops
   where the landing top is dyUp pixels HIGHER than the take-off top.
   Returns -1 when the bounce is not high enough to land there. */
SB.reachDX = function (v, dyUp) {
  var P = SB.PHYS, h = v * v / (2 * P.G), rem = h - dyUp;
  if (rem < 14) return -1;
  return Math.max(0, P.VX * (v / P.G + Math.sqrt(2 * rem / P.G)) - 24);   // 24 px lost to speeding up
};

SB.buildLevel = function (ch) {
  var P = SB.PHYS, U = SB.util, L = ch.level, rng = SB.rng(L.seed);
  var plats = [], route = [], helpers = [], tokens = [], enemies = [], vents = [];
  var endX = L.length;

  function add(x, y, w, type) {
    var p = { id: plats.length, x: Math.round(x), y: Math.round(y), w: Math.round(w), type: type || 'solid' };
    plats.push(p);
    return p;
  }
  function clampY(y) { return U.clamp(Math.round(y), L.y[0], L.y[1]); }

  var start = add(0, L.startY, 560, 'solid');
  route.push(start.id);

  /* Moments that are scheduled along the course. */
  var evs = [], i;
  (L.helperAt || []).forEach(function (f) { evs.push({ x: f * endX, kind: 'helper' }); });
  for (i = 0; i < (L.stones || 0); i++) evs.push({ x: (0.30 + 0.27 * i) * endX, kind: 'stones' });
  for (i = 0; i < (L.springs || 0); i++) evs.push({ x: (0.12 + 0.36 * i) * endX, kind: 'spring' });
  evs.sort(function (a, b) { return a.x - b.x; });

  /* ---- Link builders. Each returns the platform Bo should end up on. ---- */
  function normalLink(prev, gapF) {
    var want = rng.int(-(L.dyDown || 90), (L.dyUp || 70));
    var y = clampY(prev.y - want);
    var dyUp = prev.y - y;
    var reach = SB.reachDX(P.VB, dyUp);
    var maxGap = Math.max(40, Math.floor(reach * gapF));
    var gap = rng.int(Math.min(L.minGap || 48, maxGap), maxGap);
    return add(prev.x + prev.w + gap, y, rng.int(L.width[0], L.width[1]), 'solid');
  }

  function detour(a, b) {          // a raised platform over the gap with a helper standing on it
    var w = 120;
    var cx = (a.x + a.w + b.x) / 2;
    var d = add(cx - w / 2, a.y - rng.int(104, 124), w, 'solid');
    helpers.push({ x: d.x + w / 2, y: d.y - 30, pid: d.id });
    [-36, 0, 36].forEach(function (dx) { tokens.push({ x: d.x + w / 2 + dx, y: d.y - 105, sky: false }); });
    return d;
  }

  function stonesLink(prev) {      // three narrow, crumbling stepping stones
    var last = prev;
    for (var k = 0; k < 3; k++) {
      var y = clampY(last.y - rng.int(-20, 20));
      var gap = k === 0 ? rng.int(52, 80) : rng.int(46, 72);
      var s = add(last.x + last.w + gap, y, rng.int(96, 108), 'crumble');
      route.push(s.id);
      tokens.push({ x: s.x + s.w / 2, y: s.y - 90, sky: false });
      last = s;
    }
    return add(last.x + last.w + rng.int(50, 76), clampY(last.y - rng.int(-30, 30)), rng.int(240, 300), 'solid');
  }

  function springLink(prev, gapF) {   // a spring pad, then a wide meadow to land on
    var y1 = clampY(Math.max(prev.y + rng.int(0, 30), 380));
    var r1 = SB.reachDX(P.VB, prev.y - y1);
    var gap1 = rng.int(Math.min(L.minGap || 48, Math.floor(r1 * gapF)), Math.max(L.minGap || 48, Math.floor(r1 * gapF)));
    var pad = add(prev.x + prev.w + gap1, y1, 120, 'spring');
    route.push(pad.id);
    var y2 = clampY(y1 + rng.int(-60, 30));
    var land = add(pad.x + pad.w + rng.int(50, 110), y2, rng.int(360, 420), 'solid');
    /* a trail of "sky" sparks along the launch arc (needs the full spring bounce to collect) */
    var v = P.VB * P.SPRING, cx = pad.x + pad.w / 2;
    [0.25, 0.45, 0.6, 0.78, 0.95].forEach(function (tau) {
      tokens.push({ x: cx + P.VX * tau * 0.92, y: pad.y - (v * tau - 0.5 * P.G * tau * tau) - 6, sky: true });
    });
    return land;
  }

  /* ---- Main loop: keep adding links until the scheduled moments are used up ---- */
  var prev = start, evIdx = 0, guard = 0;
  while ((evIdx < evs.length || prev.x + prev.w < endX - 700) && guard++ < 600) {
    var d = U.clamp(prev.x / endX, 0, 1);
    var gapF = U.lerp(L.gap[0], L.gap[1], d);
    var ev = (evIdx < evs.length && prev.x >= evs[evIdx].x) ? evs[evIdx++] : null;
    var nxt;
    if (ev && ev.kind === 'stones') {
      nxt = stonesLink(prev);
      route.push(nxt.id);
    } else if (ev && ev.kind === 'spring') {
      nxt = springLink(prev, gapF);
      route.push(nxt.id);
    } else {
      nxt = normalLink(prev, gapF);
      if (ev && ev.kind === 'helper') route.push(detour(prev, nxt).id);
      route.push(nxt.id);
    }
    prev = nxt;
  }

  /* ---- Finish line: a wide meadow with the sunrise gate ---- */
  var gy = clampY(prev.y - rng.int(-20, 20));
  var greach = SB.reachDX(P.VB, prev.y - gy);
  var goal = add(prev.x + prev.w + Math.max(48, Math.floor(greach * 0.4)), gy, 760, 'solid');
  route.push(goal.id);
  var goalX = goal.x + 380;

  /* ---- Sparks (tokens) above platforms and over the gaps ---- */
  var mainIdx = 0;
  route.forEach(function (id, ri) {
    var p = plats[id];
    if (p.type !== 'solid' || p.w < 150 || p.id === start.id || p.id === goal.id) return;
    var cx = p.x + p.w / 2;
    var isDetour = helpers.some(function (h) { return h.pid === p.id; });
    if (isDetour) return;                       // detours already carry their own sparks
    [-44, 0, 44].forEach(function (dx) { tokens.push({ x: cx + dx, y: p.y - 110, sky: false }); });
    mainIdx++;
    if (p.w >= 230 && mainIdx % 3 === 0) {      // higher sparks that reward a timed Super Bounce
      [-30, 30].forEach(function (dx) { tokens.push({ x: cx + dx, y: p.y - 205, sky: true }); });
    }
  });
  for (i = 0; i + 1 < plats.length; i++) {       // over the gaps between neighbouring main platforms
    var a = plats[i], b = plats[i + 1];
    if (a.type !== 'solid' || b.type !== 'solid' || helpers.some(function (h) { return h.pid === a.id || h.pid === b.id; })) continue;
    var gp = b.x - (a.x + a.w);
    if (gp >= 100 && a.id !== start.id) {
      var my = (a.y + b.y) / 2 - 122;
      tokens.push({ x: a.x + a.w + gp / 2 - 18, y: my, sky: false });
      tokens.push({ x: a.x + a.w + gp / 2 + 18, y: my, sky: false });
    }
  }

  /* ---- Challenge clouds / pests ---- */
  if (L.enemies) {
    var lastEnemyX = -1e9;
    plats.forEach(function (p) {
      if (p.type !== 'solid' || p.w < 150 || p.id === start.id || p.id === goal.id) return;
      if (helpers.some(function (h) { return h.pid === p.id || Math.abs(h.x - (p.x + p.w / 2)) < 200; })) return;
      if (p.x < 650 || p.x - lastEnemyX < L.enemies.spacing) return;
      lastEnemyX = p.x;
      if (L.enemies.kind === 'patrol') {
        enemies.push({ kind: 'patrol', x0: p.x + p.w / 2, y0: p.y - 40, range: Math.min(70, p.w / 2 - 24), speed: 1.2, phase: rng.range(0, 6.28) });
      } else {
        enemies.push({ kind: 'hover', x0: p.x + p.w * rng.range(0.35, 0.65), y0: p.y - rng.int(105, 135), amp: 26, speed: rng.range(1.5, 2.2), phase: rng.range(0, 6.28) });
      }
    });
  }

  /* ---- Fire / heat vents on wide platforms ---- */
  if (L.vents) {
    var lastVentX = -1e9;
    plats.forEach(function (p) {
      if (p.type !== 'solid' || p.w < 200 || p.id === start.id || p.id === goal.id) return;
      if (helpers.some(function (h) { return h.pid === p.id; })) return;
      if (p.x < 900 || p.x - lastVentX < L.vents.spacing) return;
      lastVentX = p.x;
      vents.push({ x: Math.round(p.x + p.w * rng.range(0.30, 0.50)), y: p.y, w: 64, h: 100,
        period: L.vents.period, on: L.vents.on, warn: L.vents.warn, offset: rng.range(0, L.vents.period), pid: p.id });
    });
  }

  return {
    chapterId: ch.id,
    length: goal.x + goal.w,
    goalX: goalX,
    bottom: 640,
    platforms: plats,
    route: route,
    helpers: helpers,
    tokens: tokens,
    enemies: enemies,
    vents: vents,
    hints: (L.hints || []).slice(),
    debris: L.debris || null,
    wind: L.wind || null,
    flood: L.flood || null,
    tokenTotal: tokens.length,
    helperTotal: helpers.length
  };
};

/* Developer check: returns a list of problems (an empty list means the course is sound). */
SB.validateLevel = function (lv) {
  var P = SB.PHYS, bad = [], plats = lv.platforms;
  for (var i = 0; i < lv.route.length - 1; i++) {
    var a = plats[lv.route[i]], b = plats[lv.route[i + 1]];
    var v = a.type === 'spring' ? P.VB * P.SPRING : P.VB;
    var gap = Math.max(0, b.x - (a.x + a.w));
    if (a.type === 'crumble') gap += a.w;               // may take off from its far edge
    var reach = SB.reachDX(v, a.y - b.y);
    if (reach < 0 || gap > reach - 4) bad.push('unreachable ' + a.id + '->' + b.id + ' gap ' + gap + ' reach ' + Math.round(reach));
  }
  var main = plats.filter(function (p) { return !lv.helpers.some(function (h) { return h.pid === p.id; }); });
  for (i = 0; i + 1 < main.length; i++) if (main[i + 1].x < main[i].x + main[i].w + 30) bad.push('overlap ' + main[i].id);
  plats.forEach(function (p) { if (!(isFinite(p.x) && isFinite(p.y) && p.w > 0)) bad.push('bad platform ' + p.id); });
  lv.tokens.forEach(function (t, k) { if (!(isFinite(t.x) && isFinite(t.y))) bad.push('bad token ' + k); });
  if (lv.helpers.length !== lv.helperTotal) bad.push('helper count');
  return bad;
};
