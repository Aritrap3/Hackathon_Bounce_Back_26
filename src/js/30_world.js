/* ==========================================================================
   SPRINGBACK  -  30_world.js
   The simulation. No drawing and no DOM in here, so it can be tested by bots.
   The world makes a list of events (bounce, hit, fall, ...) that the screen
   and the sound read each frame.
   ========================================================================== */

/* ---- Shared ball physics, also used by the test bot to predict landings ---- */
SB.stepBall = function (b, move, slam, dt, windAx) {
  var P = SB.PHYS, U = SB.util;
  b.vx = U.approach(b.vx, move * P.VX, (move !== 0 ? P.ACC : P.FRIC) * dt);
  b.vx = U.clamp(b.vx + (windAx || 0) * dt, -P.VX * 1.5, P.VX * 1.5);
  b.vy = Math.min(P.VY_MAX, b.vy + P.G * (slam ? P.SLAM : 1) * dt);
  b.px = b.x; b.py = b.y;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.x < P.R) { b.x = P.R; if (b.vx < 0) b.vx = 0; }
};

/* The platform Bo lands on this step (one-way: only when falling from above). */
SB.findLanding = function (plats, b) {
  if (b.vy <= 0) return null;
  var R = SB.PHYS.R, prevBottom = b.py + R, bottom = b.y + R, best = null;
  for (var i = 0; i < plats.length; i++) {
    var p = plats[i];
    if (!p.alive) continue;
    if (prevBottom <= p.y + 0.01 && bottom >= p.y && b.x >= p.x - 4 && b.x <= p.x + p.w + 4) {
      if (!best || p.y < best.y) best = p;
    }
  }
  return best;
};

/* Turn the three chosen boost cards into numbers the sim understands. */
SB.computeMods = function (ch, ids) {
  var m = { extraHearts: 0, net: false, regenEvery: 0, bounceMul: 1, shield: 0, warnMul: 1, windMul: 1, floodMul: 1, magnet: 0 };
  (ids || []).forEach(function (id) {
    var card = null;
    ch.cards.forEach(function (c) { if (c.id === id) card = c; });
    var e = card && SB.CARD_EFFECTS[card.type];
    if (!e) return;
    if (e.extraHearts) m.extraHearts += e.extraHearts;
    if (e.net) m.net = true;
    if (e.regenEvery) m.regenEvery = e.regenEvery;
    if (e.bounceMul) m.bounceMul *= e.bounceMul;
    if (e.shield) m.shield += e.shield;
    if (e.warnMul) m.warnMul *= e.warnMul;
    if (e.windMul) m.windMul *= e.windMul;
    if (e.floodMul) m.floodMul *= e.floodMul;
    if (e.magnet) m.magnet = Math.max(m.magnet, e.magnet);
  });
  return m;
};

/* ---- The world ---- */
SB.World = function (ch, opts) {
  opts = opts || {};
  var P = SB.PHYS, lv = SB.buildLevel(ch);
  this.chapter = ch;
  this.level = lv;
  this.hazardsOn = opts.hazards !== false;
  this.cards = (opts.cards || []).slice();
  this.mods = SB.computeMods(ch, this.cards);
  this.bonusHearts = opts.bonusHearts || 0;
  this.maxHearts = Math.min(6, 3 + this.mods.extraHearts + this.bonusHearts);
  this.hearts = this.maxHearts;
  this.shield = this.mods.shield;
  this.netReady = this.mods.net;
  this.grit = 0;
  this.regenT = 0;

  this.plats = lv.platforms.map(function (p) {
    return { id: p.id, x: p.x, y: p.y, w: p.w, type: p.type, alive: true, crumbleT: 0, respawnT: 0 };
  });
  this.tokens = lv.tokens.map(function (t) { return { x: t.x, y: t.y, sky: !!t.sky, got: false, pulled: false }; });
  this.helpers = lv.helpers.map(function (h) { return { x: h.x, y: h.y, pid: h.pid, got: false }; });
  this.enemies = lv.enemies.map(function (e) {
    var o = {}; for (var k in e) o[k] = e[k];
    o.alive = true; o.x = e.x0; o.y = e.y0; return o;
  });
  this.vents = lv.vents.map(function (v) { var o = {}; for (var k in v) o[k] = v[k]; o.state = 'off'; return o; });
  this.hints = lv.hints.map(function (h) { return { x: h.x, text: h.text, touch: h.touch, shown: false }; });
  this.debris = [];
  this.visited = {};
  this.rng = SB.rng(ch.level.seed + 77);

  var s = this.plats[0];
  this.visited[s.id] = true;
  this.lastSafe = s;
  this.lastSafeX = s.x + 150;
  this.bo = { x: s.x + 150, y: s.y - 150, vx: 0, vy: 0, px: s.x + 150, py: s.y - 150, squash: 0, invuln: 0, recovering: false, dir: 1 };

  this.state = opts.skipReady ? 'playing' : 'ready';
  this.readyT = opts.readyTime || 1.4;
  this.endT = 0;
  this.time = 0;          // always runs (for animation)
  this.t = 0;             // runs only while playing (hazard schedules use this)
  this.boostBuf = 0;
  this.events = [];
  this.cam = { x: 0, y: 0 };

  this.gust = { phase: 'idle', nextBlow: lv.wind ? lv.wind.first : Infinity, endT: 0 };
  this.surge = { phase: 'idle', nextStart: lv.flood ? lv.flood.first : Infinity, p0: 0, level: 0 };
  this.debrisNext = lv.debris ? lv.debris.first : Infinity;
  this.windAx = 0;

  this.stats = { tokens: 0, helpers: 0, stomps: 0, falls: 0, hits: 0, supers: 0, bounces: 0, shieldBlocks: 0,
    netUsed: 0, regen: 0, gusts: 0, surges: 0, warnings: 0, magnetPulls: 0, heartsLost: 0, growth: 0 };
  this.updateCamera(0, true);
};

var WP = SB.World.prototype;

WP.drainEvents = function () { var e = this.events; this.events = []; return e; };
WP.progress = function () { return SB.util.clamp(this.bo.x / this.level.goalX, 0, 1); };
WP.waterY = function () {
  var f = this.level.flood;
  if (!f || this.surge.level <= 0.001) return null;
  return f.base - this.surge.level * f.peak * this.mods.floodMul;
};

WP.updateCamera = function (dt, snap) {
  var P = SB.PHYS, U = SB.util, bo = this.bo;
  var tx = U.clamp(bo.x - 330 + (bo.vx / P.VX) * 60, 0, Math.max(0, this.level.length - P.VIEW_W));
  var ty = U.clamp(bo.y - 250, -600, 0);
  var kx = snap ? 1 : 1 - Math.exp(-dt * 6), ky = snap ? 1 : 1 - Math.exp(-dt * 4.5);
  this.cam.x += (tx - this.cam.x) * kx;
  this.cam.y += (ty - this.cam.y) * ky;
};

/* ---- Hearts, hits, growth ---- */
WP.loseHeart = function (src) {
  this.hearts--; this.stats.heartsLost++;
  this.events.push({ type: 'heart-lost', src: src });
  if (this.hearts <= 0) {
    this.hearts = 0; this.state = 'lost'; this.endT = 0;
    this.events.push({ type: 'lost' });
    return false;
  }
  return true;
};

WP.hit = function (src, hx, hy) {
  var P = SB.PHYS, bo = this.bo;
  if (bo.invuln > 0 || this.state !== 'playing') return false;
  if (this.shield > 0) {
    this.shield--; this.stats.shieldBlocks++; bo.invuln = 0.9;
    this.events.push({ type: 'shield', x: bo.x, y: bo.y, src: src });
    return true;
  }
  this.stats.hits++;
  bo.invuln = 1.4;
  bo.vy = -P.VB * 0.85;
  bo.vx = (bo.x >= hx ? 1 : -1) * 220;
  this.events.push({ type: 'hit', src: src, x: bo.x, y: bo.y });
  this.loseHeart(src);
  return true;
};

WP.addGrit = function (n) {
  this.grit += n;
  if (this.grit >= 3) {
    this.grit -= 3;
    var healed = this.hearts < this.maxHearts;
    if (healed) this.hearts++;
    this.stats.growth++;
    this.events.push({ type: 'grow', healed: healed });
  }
};

/* ---- Landing, falling, bouncing back ---- */
WP.land = function (p) {
  var P = SB.PHYS, bo = this.bo;
  bo.y = p.y - P.R;
  var mul = this.mods.bounceMul, kind = 'bounce', sup = false;
  if (p.type === 'spring') { mul *= P.SPRING; kind = 'spring'; }
  if (this.boostBuf > 0) { mul *= P.SUPER; sup = true; this.boostBuf = 0; this.stats.supers++; }
  mul = Math.min(mul, P.BOUNCE_CAP);
  bo.vy = -P.VB * mul;
  bo.squash = 1;
  bo.recovering = false;
  this.stats.bounces++;
  if (p.type === 'crumble') {
    if (p.crumbleT === 0) { p.crumbleT = 0.55; this.events.push({ type: 'crumble-start', p: p.id }); }
  } else {
    this.lastSafe = p;
    this.lastSafeX = SB.util.clamp(bo.x, p.x + 30, p.x + p.w - 30);
  }
  this.visited[p.id] = true;
  this.events.push({ type: sup ? 'super' : kind, x: bo.x, y: p.y, p: p.id });
};

WP.fall = function () {
  var P = SB.PHYS, bo = this.bo;
  this.stats.falls++;
  this.events.push({ type: 'fall', x: bo.x });
  if (this.netReady) {
    this.netReady = false; this.stats.netUsed++;
    this.events.push({ type: 'net', x: bo.x });
  } else if (!this.loseHeart('fall')) {
    return;                                   // that was the last heart
  }
  /* Bounce back: pop up out of the gap and arc over the last safe platform. */
  var t = this.lastSafe;
  bo.x = SB.util.clamp(this.lastSafeX, t.x + 24, t.x + t.w - 24);
  bo.y = this.level.bottom;
  bo.px = bo.x; bo.py = bo.y;
  var apexY = t.y - 150;
  bo.vy = -Math.sqrt(2 * P.G * (bo.y - apexY));
  bo.vx = 0;
  bo.recovering = true;
  bo.invuln = 1.8;
  this.boostBuf = 0;
  this.events.push({ type: 'bounceback', x: bo.x, y: bo.y });
  this.addGrit(1);
};

/* ---- One simulation step ---- */
WP.step = function (dt, c) {
  var P = SB.PHYS, U = SB.util, bo = this.bo, i;
  c = c || { move: 0, slam: false, boost: false };
  this.time += dt;

  if (this.state === 'ready') {
    this.readyT -= dt;
    bo.y = this.plats[0].y - 150 + Math.sin(this.time * 4) * 5;
    this.updateCamera(dt);
    if (this.readyT <= 0) { this.state = 'playing'; bo.y = this.plats[0].y - 150; bo.py = bo.y; this.events.push({ type: 'go' }); }
    return;
  }
  if (this.state === 'won' || this.state === 'lost') { this.stepEnd(dt); return; }

  this.t += dt;
  bo.invuln = Math.max(0, bo.invuln - dt);
  bo.squash = Math.max(0, bo.squash - dt * 5);
  this.boostBuf = c.boost ? P.BUFFER : Math.max(0, this.boostBuf - dt);
  if (c.move !== 0) bo.dir = c.move;

  this.updateSchedules(dt);
  this.updateMovers(dt);

  /* Bo */
  SB.stepBall(bo, c.move, c.slam, dt, this.windAx);
  var p = SB.findLanding(this.plats, bo);
  if (p) this.land(p);

  this.updateInteractions(dt);

  if (this.state !== 'playing') return;
  if (bo.y > P.FALL_Y) this.fall();
  if (this.state !== 'playing') return;

  /* Quiet helpers: regeneration and hints */
  if (this.mods.regenEvery > 0 && this.hearts < this.maxHearts) {
    this.regenT += dt;
    if (this.regenT >= this.mods.regenEvery) { this.regenT = 0; this.hearts++; this.stats.regen++; this.events.push({ type: 'regen' }); }
  } else { this.regenT = 0; }
  for (i = 0; i < this.hints.length; i++) {
    if (!this.hints[i].shown && bo.x >= this.hints[i].x) { this.hints[i].shown = true; this.events.push({ type: 'hint', text: this.hints[i].text, touch: this.hints[i].touch }); }
  }

  if (bo.x >= this.level.goalX) {
    this.state = 'won'; this.endT = 0; bo.invuln = 999;
    this.events.push({ type: 'win' });
  }
  this.updateCamera(dt);
};

/* After the run ends: Bo keeps bouncing on the finish meadow (win) or flops down (lost). */
WP.stepEnd = function (dt) {
  var P = SB.PHYS, bo = this.bo;
  this.endT += dt;
  bo.squash = Math.max(0, bo.squash - dt * 5);
  if (this.state === 'won') {
    SB.stepBall(bo, 0, false, dt, 0);
    var p = SB.findLanding(this.plats, bo);
    if (p) { bo.y = p.y - P.R; bo.vy = -P.VB * 0.8; bo.squash = 1; }
    if (bo.y > P.FALL_Y) { bo.y = this.plats[this.plats.length - 1].y - P.R; bo.vy = -P.VB * 0.8; }
  } else {
    bo.vx = SB.util.approach(bo.vx, 0, 900 * dt);
    SB.stepBall(bo, 0, false, dt, 0);
    var q = SB.findLanding(this.plats, bo);
    if (q) { bo.y = q.y - P.R; bo.vy = 0; bo.vx = 0; bo.squash = 1; }
    if (bo.y > P.FALL_Y) { bo.y = P.FALL_Y; bo.vy = 0; }
  }
  this.updateCamera(dt);
};

/* ---- Timed hazards: gusts, flood surges, falling debris, crumbling ground ---- */
WP.updateSchedules = function (dt) {
  var lv = this.level, m = this.mods, t = this.t, ev = this.events, bo = this.bo, P = SB.PHYS, i;
  this.windAx = 0;

  /* crumbling ground always runs, even with hazards off, so the course behaves the same */
  for (i = 0; i < this.plats.length; i++) {
    var pl = this.plats[i];
    if (pl.crumbleT > 0) {
      pl.crumbleT -= dt;
      if (pl.crumbleT <= 0) { pl.crumbleT = 0; pl.alive = false; pl.respawnT = 3.2; ev.push({ type: 'crumble', p: pl.id, x: pl.x + pl.w / 2, y: pl.y }); }
    } else if (!pl.alive) {
      pl.respawnT -= dt;
      if (pl.respawnT <= 0) { pl.alive = true; ev.push({ type: 'regrow', p: pl.id, x: pl.x + pl.w / 2, y: pl.y }); }
    }
  }
  if (!this.hazardsOn) return;

  /* wind */
  if (lv.wind) {
    var w = lv.wind, g = this.gust, wd = w.warn * m.warnMul;
    if (g.phase === 'idle' && t >= g.nextBlow - wd) { g.phase = 'warn'; this.stats.warnings++; ev.push({ type: 'warn', kind: 'wind', dur: wd }); }
    if (g.phase === 'warn' && t >= g.nextBlow) { g.phase = 'blow'; g.endT = t + w.dur; this.stats.gusts++; ev.push({ type: 'gust' }); }
    if (g.phase === 'blow' && t >= g.endT) { g.phase = 'idle'; g.nextBlow += w.every; }
    if (g.phase === 'blow') this.windAx = -w.accel * m.windMul;
  }

  /* flood surges */
  if (lv.flood) {
    var f = lv.flood, s = this.surge, fd = f.warn * m.warnMul;
    if (s.phase === 'idle' && t >= s.nextStart - fd) { s.phase = 'warn'; this.stats.warnings++; ev.push({ type: 'warn', kind: 'flood', dur: fd }); }
    if (s.phase === 'warn' && t >= s.nextStart) { s.phase = 'rise'; s.p0 = t; this.stats.surges++; ev.push({ type: 'surge' }); }
    if (s.phase === 'rise') {
      s.level = SB.util.smooth((t - s.p0) / f.rise);
      if (t - s.p0 >= f.rise) { s.phase = 'hold'; s.p0 = t; s.level = 1; }
    } else if (s.phase === 'hold') {
      if (t - s.p0 >= f.hold) { s.phase = 'fall'; s.p0 = t; }
    } else if (s.phase === 'fall') {
      s.level = 1 - SB.util.smooth((t - s.p0) / f.fall);
      if (t - s.p0 >= f.fall) { s.phase = 'idle'; s.level = 0; s.nextStart += f.every; }
    }
  }

  /* falling debris: a warning lane first, then the object drops */
  if (lv.debris) {
    var d = lv.debris;
    if (t >= this.debrisNext && bo.x < lv.goalX - 250) {
      var wdur = d.warn * m.warnMul;
      this.debris.push({ x: Math.round(SB.util.clamp(bo.x + this.rng.range(-70, 240), 60, lv.goalX)), y: this.cam.y - 80, vy: 0, w: 34, state: 'warn', t: 0, warnDur: wdur });
      this.stats.warnings++;
      ev.push({ type: 'warn', kind: 'debris', dur: wdur });
      this.debrisNext = t + this.rng.range(d.min, d.max);
    }
    for (i = this.debris.length - 1; i >= 0; i--) {
      var o = this.debris[i];
      if (o.state === 'warn') {
        o.t += dt;
        if (o.t >= o.warnDur) { o.state = 'fall'; o.y = this.cam.y - 60; o.vy = 880; }
      } else if (o.state === 'fall') {
        var prevB = o.y + o.w / 2;
        o.y += o.vy * dt;
        var nowB = o.y + o.w / 2, hitP = null;
        for (var k = 0; k < this.plats.length; k++) {
          var q = this.plats[k];
          if (q.alive && prevB <= q.y && nowB >= q.y && o.x >= q.x && o.x <= q.x + q.w && (!hitP || q.y < hitP.y)) hitP = q;
        }
        if (hitP) { ev.push({ type: 'impact', x: o.x, y: hitP.y }); this.debris.splice(i, 1); }
        else if (o.y > P.FALL_Y + 100) this.debris.splice(i, 1);
      }
    }
  }
};

/* ---- Things that move on their own: clouds, pests, vents ---- */
WP.updateMovers = function (dt) {
  var i, tm = this.time, m = this.mods;
  for (i = 0; i < this.enemies.length; i++) {
    var e = this.enemies[i];
    if (!e.alive) continue;
    if (e.kind === 'patrol') { e.x = e.x0 + Math.sin(tm * e.speed + e.phase) * e.range; e.y = e.y0; }
    else { e.x = e.x0; e.y = e.y0 + Math.sin(tm * e.speed + e.phase) * e.amp; }
  }
  for (i = 0; i < this.vents.length; i++) {
    var v = this.vents[i];
    var ph = (this.t + v.offset) % v.period;
    var onStart = v.period - v.on;
    var warnStart = Math.max(0, onStart - v.warn * m.warnMul);
    v.state = ph >= onStart ? 'on' : (ph >= warnStart ? 'warn' : 'off');
  }
};

/* ---- Collecting, stomping, being hit ---- */
WP.updateInteractions = function (dt) {
  var P = SB.PHYS, bo = this.bo, ev = this.events, i, dx, dy, d;

  /* sparks (with the Seed Spreaders card they drift toward Bo) */
  for (i = 0; i < this.tokens.length; i++) {
    var tk = this.tokens[i];
    if (tk.got) continue;
    dx = bo.x - tk.x; dy = bo.y - tk.y; d = Math.sqrt(dx * dx + dy * dy);
    if (this.mods.magnet && d < this.mods.magnet && d > 1) {
      var mv = Math.min(520 * dt, d);
      tk.x += dx / d * mv; tk.y += dy / d * mv; tk.pulled = true;
      dx = bo.x - tk.x; dy = bo.y - tk.y; d = Math.sqrt(dx * dx + dy * dy);
    }
    if (d < P.R + 14) {
      tk.got = true; this.stats.tokens++;
      if (tk.pulled) this.stats.magnetPulls++;
      ev.push({ type: 'token', x: tk.x, y: tk.y, sky: tk.sky });
    }
  }

  /* helpers: friendly faces that heal you and lend you a shield */
  for (i = 0; i < this.helpers.length; i++) {
    var h = this.helpers[i];
    if (h.got) continue;
    dx = bo.x - h.x; dy = bo.y - h.y;
    if (dx * dx + dy * dy < (P.R + 54) * (P.R + 54)) {
      h.got = true; this.stats.helpers++;
      var healed = false, shielded = false;
      if (this.hearts < this.maxHearts) { this.hearts++; healed = true; }
      if (this.shield < 2) { this.shield++; shielded = true; }
      ev.push({ type: 'helper', x: h.x, y: h.y, healed: healed, shielded: shielded });
    }
  }

  if (!this.hazardsOn) return;

  /* clouds and pests: land on top to turn them into growth, touch from the side and it hurts */
  for (i = 0; i < this.enemies.length; i++) {
    var e = this.enemies[i];
    if (!e.alive) continue;
    dx = bo.x - e.x; dy = bo.y - e.y;
    if (dx * dx + dy * dy < (P.R + 22) * (P.R + 22)) {
      if (bo.vy > 0 && bo.y + P.R * 0.4 < e.y) {
        e.alive = false; this.stats.stomps++;
        bo.vy = -P.VB * Math.min(1.12 * this.mods.bounceMul, P.BOUNCE_CAP);
        bo.squash = 1;
        ev.push({ type: 'stomp', x: e.x, y: e.y });
        this.addGrit(1);
      } else if (bo.invuln <= 0) {
        this.hit('enemy', e.x, e.y);
        if (this.state !== 'playing') return;
      }
    }
  }

  /* vents */
  for (i = 0; i < this.vents.length; i++) {
    var v = this.vents[i];
    if (v.state !== 'on' || bo.invuln > 0) continue;
    var cx = SB.util.clamp(bo.x, v.x, v.x + v.w), cy = SB.util.clamp(bo.y, v.y - v.h, v.y);
    dx = bo.x - cx; dy = bo.y - cy;
    if (dx * dx + dy * dy < (P.R * 0.85) * (P.R * 0.85)) {
      this.hit('heat', v.x + v.w / 2, v.y);
      if (this.state !== 'playing') return;
    }
  }

  /* falling debris */
  for (i = 0; i < this.debris.length; i++) {
    var o = this.debris[i];
    if (o.state !== 'fall' || bo.invuln > 0) continue;
    if (Math.abs(bo.x - o.x) < o.w / 2 + P.R * 0.8 && Math.abs(bo.y - o.y) < o.w / 2 + P.R * 0.8) {
      this.hit('debris', o.x, o.y);
      this.debris.splice(i, 1);
      if (this.state !== 'playing') return;
      break;
    }
  }

  /* floodwater: touching it costs a heart and bounces you out */
  var wy = this.waterY();
  if (wy !== null && bo.invuln <= 0 && bo.y + P.R > wy) {
    this.hit('flood', bo.x, wy);
    if (this.state === 'playing') bo.vy = -P.VB * 0.95;
  }
};

/* ---- Scores and the end-of-run report ---- */
WP.result = function () {
  var lv = this.level, s = this.stats;
  var tok = lv.tokenTotal ? s.tokens / lv.tokenTotal : 1;
  var help = lv.helperTotal ? s.helpers / lv.helperTotal : 1;
  var won = this.state === 'won';
  var heartsRatio = won ? this.hearts / this.maxHearts : 0;
  var score = Math.round(100 * (0.45 * tok + 0.35 * help + 0.20 * heartsRatio));
  var stars = won ? (score >= 80 ? 3 : score >= 55 ? 2 : 1) : 0;
  return {
    won: won, score: score, stars: stars,
    tokens: s.tokens, tokensTotal: lv.tokenTotal,
    helpers: s.helpers, helpersTotal: lv.helperTotal,
    hearts: this.hearts, maxHearts: this.maxHearts,
    stomps: s.stomps, falls: s.falls, hits: s.hits, supers: s.supers, growth: s.growth,
    bonusHearts: this.bonusHearts
  };
};

/* One plain sentence per chosen card saying what it did this run. */
SB.cardReport = function (card, w) {
  var s = w.stats;
  function n(k, one, many) { return k + ' ' + (k === 1 ? one : many); }
  switch (card.type) {
    case 'heart':      return 'Gave you an extra heart to spend.';
    case 'net':        return s.netUsed ? 'Caught your first fall, so no heart was lost.' : 'You did not need it this time. It is still good to have.';
    case 'regen':      return s.regen ? 'Won back ' + n(s.regen, 'heart.', 'hearts.') : 'Ready to help, but you did not need it this time.';
    case 'springy':    return 'Gave every bounce a little extra spring.';
    case 'shield':     return s.shieldBlocks ? 'Blocked ' + n(s.shieldBlocks, 'hit.', 'hits.') : 'No hit needed blocking this time.';
    case 'warning':    return s.warnings ? 'Gave you extra time during ' + n(s.warnings, 'warning.', 'warnings.') : 'Gave you extra warning time.';
    case 'windbreak':  return s.gusts ? 'Softened ' + n(s.gusts, 'gust of wind.', 'gusts of wind.') : 'No gust reached you.';
    case 'floodguard': return s.surges ? 'Kept the water lower through ' + n(s.surges, 'flood surge.', 'flood surges.') : 'No flood reached you.';
    case 'magnet':     return s.magnetPulls ? 'Pulled ' + n(s.magnetPulls, 'spark', 'sparks') + ' to you.' : 'No sparks drifted in this time.';
  }
  return '';
};
