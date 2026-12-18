/* ==========================================================================
   SPRINGBACK  -  45_render.js
   The scene: sky, hills, weather, the camera, particles and floating words.
   It reads the world (never changes it) and uses the pictures from 40_art.js.
   ========================================================================== */
(function () {
  var U = SB.util, A = SB.art, TAU = Math.PI * 2, W = SB.PHYS.VIEW_W, H = SB.PHYS.VIEW_H, R = SB.PHYS.R;
  SB.FONT_DISPLAY = '"Bagel Fat One","Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';
  function mod(a, n) { return ((a % n) + n) % n; }

  SB.Renderer = function (canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 1;
    this.parts = []; this.texts = []; this.weather = [];
    this.weatherKind = 'rain';
    this.flash = 0; this.shake = 0; this.time = 0; this.pulse = {};
    this.reduced = false; this.windy = false;
    this.world = null;
  };
  var RP = SB.Renderer.prototype;

  RP.resize = function (cssW, cssH, dpr) {
    dpr = Math.min(dpr || 1, 2);
    this.canvas.width = Math.max(1, Math.round(cssW * dpr));
    this.canvas.height = Math.max(1, Math.round(cssH * dpr));
    this.scale = this.canvas.width / W;
  };

  RP.setWorld = function (world) {
    this.world = world;
    this.parts.length = 0; this.texts.length = 0; this.pulse = {};
    this.flash = 0; this.shake = 0;
    var id = world.chapter.id, n = id === 'community' ? 110 : id === 'person' ? 70 : id === 'ecosystem' ? 40 : 46;
    this.weatherKind = (id === 'person' || id === 'community') ? 'rain' : id === 'ecosystem' ? 'embers' : 'dust';
    if (this.reduced) n = Math.round(n * 0.4);
    var r = SB.rng(77 + id.length * 13);
    this.weather = [];
    for (var i = 0; i < n; i++) this.weather.push({ x: r.range(0, W), y: r.range(0, H), s: r.range(0.6, 1.25), p: r.range(0, TAU) });
  };

  /* ---- particles and floating words ---- */
  RP.addPart = function (o) { if (this.parts.length > 520) this.parts.shift(); this.parts.push(o); };
  RP.burst = function (x, y, n, o) {
    n = Math.max(1, Math.round(n * (this.reduced ? 0.4 : 1)));
    for (var i = 0; i < n; i++) {
      var a = o.angle != null ? o.angle + (Math.random() - 0.5) * (o.spread || TAU) : Math.random() * TAU;
      var sp = (o.speed || 120) * (0.4 + Math.random() * 0.6), life = (o.life || 0.6) * (0.7 + Math.random() * 0.5);
      this.addPart({
        x: x + (o.jitter ? (Math.random() - 0.5) * o.jitter : 0), y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        g: o.g == null ? 600 : o.g, drag: o.drag || 0, life: life, max: life,
        size: (o.size || 3) * (0.6 + Math.random() * 0.8), grow: 0, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 9,
        color: Array.isArray(o.color) ? o.color[i % o.color.length] : (o.color || '#fff'), shape: o.shape || 'dot'
      });
    }
  };
  RP.ring = function (x, y, color, grow) {
    this.addPart({ x: x, y: y, vx: 0, vy: 0, g: 0, drag: 0, life: 0.5, max: 0.5, size: 8, grow: grow || 40, rot: 0, vr: 0, color: color, shape: 'ring' });
  };
  RP.text = function (x, y, str, color, size, life) {
    this.texts.push({ x: x, y: y, text: str, color: color || '#fff', size: size || 20, life: life || 1.3, max: life || 1.3 });
    if (this.texts.length > 8) this.texts.shift();
  };

  /* The sim reports what happened; this turns each event into something you can see. */
  RP.onEvent = function (e, world) {
    var pal = world.chapter.palette, bo = world.bo, t;
    switch (e.type) {
      case 'bounce': case 'spring': case 'super':
        this.pulse[e.p] = this.time;
        this.burst(e.x, e.y, e.type === 'bounce' ? 5 : 9, { color: [pal.cap, pal.soil, '#ffffff'], speed: 130, angle: -Math.PI / 2, spread: Math.PI * 0.9, g: 700, life: 0.45, size: 3, drag: 1.5 });
        if (e.type === 'spring') this.ring(e.x, e.y, '#ff9db1', 42);
        if (e.type === 'super') { this.ring(e.x, e.y, '#fff3a0', 54); this.burst(e.x, e.y, 10, { color: ['#fff3a0', '#ffc233'], shape: 'star', speed: 190, angle: -Math.PI / 2, spread: Math.PI, g: 300, life: 0.6, size: 3 }); }
        break;
      case 'token':
        this.burst(e.x, e.y, 6, { color: e.sky ? ['#6ed3ff', '#e8f9ff'] : ['#ffc233', '#fff3c4'], shape: 'star', speed: 110, g: 0, life: 0.45, size: 2.4, drag: 3 });
        break;
      case 'helper':
        this.ring(e.x, e.y, '#ff8fa6', 60);
        this.burst(e.x, e.y, 8, { color: ['#ff5c7a', '#ff9db1'], shape: 'heart', speed: 120, angle: -Math.PI / 2, spread: Math.PI * 1.2, g: -60, life: 1.0, size: 4 });
        this.text(e.x, e.y - 52, e.healed ? 'Thank you! +1 heart' : 'Thank you!', '#ffd1dc', 19, 1.5);
        if (e.shielded) this.text(e.x, e.y - 76, 'Team shield', '#bfeaff', 16, 1.5);
        break;
      case 'hit':
        this.flash = this.reduced ? 0.3 : 1; this.shake = this.reduced ? 0 : 0.35;
        this.burst(e.x, e.y, 10, { color: ['#ff7a6b', '#ffd2a8', '#ffffff'], speed: 220, g: 500, life: 0.5, size: 3 });
        break;
      case 'shield':
        this.ring(e.x, e.y, '#bfeaff', 50);
        this.burst(e.x, e.y, 8, { color: ['#bfeaff', '#ffffff'], shape: 'star', speed: 160, g: 0, life: 0.5, size: 2.6, drag: 2 });
        this.text(e.x, e.y - 40, 'Blocked!', '#bfeaff', 18, 1);
        break;
      case 'stomp':
        this.burst(e.x, e.y, 12, { color: [pal.accent, '#ffffff', pal.cap], shape: 'star', speed: 200, g: 300, life: 0.7, size: 3 });
        this.text(e.x, e.y - 44, world.chapter.enemy.turned, '#ffffff', 17, 1.7);
        break;
      case 'net':
        this.ring(bo.x, world.level.bottom - 40, '#bfeaff', 80);
        this.text(bo.x, world.lastSafe.y - 90, 'Safety net! No heart lost.', '#bfeaff', 20, 1.6);
        break;
      case 'bounceback':
        this.ring(e.x, Math.min(e.y, world.cam.y + H - 10), pal.accent, 90);
        this.burst(e.x, Math.min(e.y, world.cam.y + H - 10), 22, { color: ['#ff6b8a', '#ffc233', '#7fd88f', '#6ec1ff', '#ffffff'], shape: 'star', speed: 280, angle: -Math.PI / 2, spread: Math.PI * 0.8, g: 400, life: 0.9, size: 3.4 });
        this.text(e.x, world.lastSafe.y - 120, 'BOUNCE BACK!', pal.accent, 32, 1.8);
        break;
      case 'grow':
        this.burst(bo.x, bo.y, 9, { color: ['#7fd88f', '#b9f3c4', '#ffffff'], shape: 'leaf', speed: 140, angle: -Math.PI / 2, spread: Math.PI * 1.4, g: 80, life: 0.9, size: 4 });
        this.text(bo.x, bo.y - 50, e.healed ? 'Growth! +1 heart' : 'Growth!', '#b9f3c4', 20, 1.4);
        break;
      case 'regen':
        this.burst(bo.x, bo.y, 4, { color: ['#ff5c7a', '#ff9db1'], shape: 'heart', speed: 70, angle: -Math.PI / 2, spread: 1, g: -40, life: 1.0, size: 4 });
        this.text(bo.x, bo.y - 50, '+1 heart', '#ffd1dc', 18, 1.2);
        break;
      case 'crumble-start':
        this.burst(bo.x, bo.y + R, 4, { color: ['#b9a994', '#7d6e60'], speed: 70, angle: -Math.PI / 2, spread: Math.PI, g: 500, life: 0.4, size: 2.6 });
        break;
      case 'crumble':
        this.burst(e.x, e.y + 8, 14, { color: ['#b9a994', '#7d6e60', '#5d5046'], shape: 'square', speed: 130, g: 900, life: 0.9, size: 3.4 });
        break;
      case 'regrow':
        this.burst(e.x, e.y, 6, { color: ['#7fd88f', '#b9f3c4'], shape: 'leaf', speed: 60, angle: -Math.PI / 2, spread: Math.PI, g: -30, life: 0.8, size: 3.4 });
        break;
      case 'impact':
        this.burst(e.x, e.y, 8, { color: ['#cdbba5', '#8a7a68', '#ffffff'], speed: 160, angle: -Math.PI / 2, spread: Math.PI, g: 800, life: 0.55, size: 3 });
        break;
      case 'surge':
        if (!this.reduced) this.shake = Math.max(this.shake, 0.18);
        break;
      case 'go':
        this.text(bo.x, bo.y - 60, 'Go!', '#ffffff', 30, 1);
        break;
      case 'win':
        for (t = 0; t < 2; t++) this.burst(bo.x + (t ? 90 : -90), bo.y - 60, 38, { color: ['#ff6b8a', '#ffc233', '#7fd88f', '#6ec1ff', '#ffffff', pal.accent], shape: 'square', speed: 420, angle: -Math.PI / 2, spread: Math.PI * 1.1, g: 520, life: 1.7, size: 4.4 });
        this.text(bo.x, bo.y - 100, world.chapter.outcomeWin, pal.accent, 28, 2.4);
        break;
    }
  };

  RP.update = function (dt, world) {
    var i, p, w;
    this.time += dt;
    for (i = this.parts.length - 1; i >= 0; i--) {
      p = this.parts[i]; p.life -= dt;
      if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      p.vy += p.g * dt;
      if (p.drag) { var k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    for (i = this.texts.length - 1; i >= 0; i--) {
      this.texts[i].life -= dt; this.texts[i].y -= 26 * dt;
      if (this.texts[i].life <= 0) this.texts.splice(i, 1);
    }
    this.flash = Math.max(0, this.flash - dt * 3.2);
    this.shake = Math.max(0, this.shake - dt);

    var kind = this.weatherKind, windy = this.windy;
    for (i = 0; i < this.weather.length; i++) {
      w = this.weather[i];
      if (kind === 'rain') {
        w.y += 700 * w.s * dt; w.x -= (windy ? 420 : 110) * w.s * dt;
        if (w.y > H + 20) { w.y = -20; w.x = Math.random() * (W + 80); }
        if (w.x < -40) w.x += W + 80;
      } else if (kind === 'embers') {
        w.y -= 38 * w.s * dt; w.x += Math.sin(this.time * 1.3 + w.p) * 14 * dt - 6 * dt;
        if (w.y < -10) { w.y = H + 10; w.x = Math.random() * W; }
        if (w.x < -10) w.x += W + 20;
      } else {
        w.x -= (30 + (windy ? 200 : 0)) * w.s * dt; w.y += Math.sin(this.time + w.p) * 10 * dt;
        if (w.x < -10) { w.x = W + 10; w.y = Math.random() * H; }
      }
    }
    /* a sparkly trail while Bo is bouncing back out of a gap */
    if (world && world.state === 'playing' && world.bo.recovering && Math.random() < 0.8) {
      this.addPart({ x: world.bo.x + (Math.random() - 0.5) * 14, y: world.bo.y + 10, vx: (Math.random() - 0.5) * 40, vy: 30, g: 0, drag: 0, life: 0.5, max: 0.5, size: 3, grow: 0, rot: Math.random() * TAU, vr: 3,
        color: ['#ff6b8a', '#ffc233', '#7fd88f', '#6ec1ff'][Math.floor(Math.random() * 4)], shape: 'star' });
    }
  };

  /* ---- backdrop ---- */
  function hills(ctx, camX, base, amp, speed, col, seed) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, H + 2);
    for (var x = 0; x <= W + 16; x += 16) {
      var wx = x + camX * speed;
      ctx.lineTo(x, base + Math.sin(wx * 0.0045 + seed) * amp + Math.sin(wx * 0.0117 + seed * 2.3) * amp * 0.45);
    }
    ctx.lineTo(W + 16, H + 2); ctx.closePath(); ctx.fill();
  }

  RP.drawSky = function (ctx, pal, mixP, cam, t) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, U.mix(pal.stormTop, pal.dawnTop, mixP));
    g.addColorStop(1, U.mix(pal.stormBot, pal.dawnBot, mixP));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    var sunX = 690, sunY = U.lerp(H + 70, H - 215, U.smooth(mixP * 1.1)), m = U.clamp(mixP, 0, 1);
    var sg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 320);
    sg.addColorStop(0, 'rgba(255,240,190,' + (0.85 * m).toFixed(3) + ')');
    sg.addColorStop(0.35, 'rgba(255,200,130,' + (0.34 * m).toFixed(3) + ')');
    sg.addColorStop(1, 'rgba(255,180,120,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,246,214,' + (0.95 * m).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, TAU); ctx.fill();

    ctx.fillStyle = U.mix(pal.stormTop, '#ffffff', 0.22);
    ctx.globalAlpha = 0.5 * (1 - m * 0.55);
    for (var i = 0; i < 6; i++) {
      var s = 0.8 + (i % 3) * 0.35, x = mod(i * 330 + t * (5 + i * 2) - cam.x * (0.05 + 0.02 * i), W + 440) - 220, y = 50 + (i * 53) % 150;
      A.puffs(ctx, [[x, y, 34 * s], [x + 40 * s, y + 9 * s, 27 * s], [x - 42 * s, y + 11 * s, 25 * s], [x + 8 * s, y - 18 * s, 29 * s]]);
    }
    ctx.globalAlpha = 1;

    var warm = m * 0.35, cy = cam.y;
    hills(ctx, cam.x, 395 - cy * 0.08, 34, 0.14, U.mix(pal.hillFar, pal.dawnBot, warm), 1.7);
    hills(ctx, cam.x, 450 - cy * 0.16, 30, 0.30, U.mix(pal.hillNear, pal.dawnBot, warm * 0.8), 4.1);
    var fg = ctx.createLinearGradient(0, 470, 0, H);
    fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(8,10,28,0.5)');
    ctx.fillStyle = fg; ctx.fillRect(0, 470, W, H - 470);
  };

  RP.drawWeather = function (ctx, world, mixP) {
    var kind = this.weatherKind, fade = 1 - mixP * 0.88, a = 0.6 * fade, i, w;
    if (a < 0.02) return;
    if (kind === 'rain') {
      ctx.strokeStyle = 'rgba(205,225,255,' + a.toFixed(3) + ')'; ctx.lineWidth = 1.5; ctx.beginPath();
      var dx = this.windy ? 10 : 3.5;
      for (i = 0; i < this.weather.length; i++) { w = this.weather[i]; ctx.moveTo(w.x, w.y); ctx.lineTo(w.x + dx * w.s, w.y - 15 * w.s); }
      ctx.stroke();
    } else if (kind === 'embers') {
      for (i = 0; i < this.weather.length; i++) {
        w = this.weather[i];
        ctx.fillStyle = i % 4 === 0 ? 'rgba(210,200,190,' + (a * 0.6).toFixed(3) + ')' : 'rgba(255,' + (150 + (i % 5) * 18) + ',70,' + (a * 1.2).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(w.x, w.y, 1.3 + w.s * 1.3, 0, TAU); ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(255,220,160,' + (a * 0.45).toFixed(3) + ')';
      for (i = 0; i < this.weather.length; i++) { w = this.weather[i]; ctx.beginPath(); ctx.arc(w.x, w.y, 1 + w.s, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,170,90,' + (0.08 * fade).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);   // heat haze
    }
  };

  /* ---- the main picture ---- */
  RP.draw = function (world) {
    var ctx = this.ctx, s = this.scale;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    if (!world) { ctx.fillStyle = '#0f1630'; ctx.fillRect(0, 0, W, H); return; }
    if (world !== this.world) this.setWorld(world);

    var pal = world.chapter.palette, t = this.time, cam = world.cam, bo = world.bo, lv = world.level, i, j, p;
    var prog = world.progress(), mixP = U.smooth((prog - 0.1) / 0.85);
    if (world.state === 'won') mixP = 1;
    this.windy = world.gust.phase === 'blow';

    this.drawSky(ctx, pal, mixP, cam, t);

    /* ---- world space ---- */
    var shk = this.reduced ? 0 : this.shake;
    var ox = -cam.x + (shk ? (Math.random() - 0.5) * shk * 22 : 0), oy = -cam.y + (shk ? (Math.random() - 0.5) * shk * 22 : 0);
    ctx.save(); ctx.translate(ox, oy);
    var x0 = cam.x - 120, x1 = cam.x + W + 120;

    /* sunrise gate */
    var goal = world.plats[world.plats.length - 1];
    if (goal && lv.goalX > x0 - 200 && lv.goalX < x1 + 200) A.gate(ctx, lv.goalX, goal.y, t, pal);

    /* warning lanes for falling things */
    for (i = 0; i < world.debris.length; i++) {
      var d = world.debris[i];
      if (d.state === 'warn') {
        ctx.save(); ctx.translate(0, cam.y);            // the lane starts at the top of the screen
        A.debrisLane(ctx, d.x, d.w + 22, H, U.clamp(d.t / d.warnDur, 0, 1), t);
        ctx.restore();
      }
    }

    for (i = 0; i < world.vents.length; i++) {
      var v = world.vents[i];
      if (v.x > x0 && v.x < x1) A.vent(ctx, v.x, v.y, v.w, v.h, v.state, t);
    }

    for (i = 0; i < world.plats.length; i++) {
      p = world.plats[i];
      if (p.x > x1 || p.x + p.w < x0) continue;
      if (!p.alive) {
        if (p.type === 'crumble' && p.respawnT < 1.0) A.stoneGhost(ctx, p, p.x, p.y, 0.55 * (1 - p.respawnT));
        continue;
      }
      var pk = this.pulse[p.id] != null ? U.clamp(1 - (t - this.pulse[p.id]) / 0.25, 0, 1) : 0;
      A.platform(ctx, p, p.x, p.y, pal, t, { pulse: pk });
    }

    for (i = 0; i < world.tokens.length; i++) {
      var tk = world.tokens[i];
      if (!tk.got && tk.x > x0 && tk.x < x1) A.spark(ctx, tk.x, tk.y + Math.sin(t * 3 + tk.x * 0.02) * 3, t, tk.sky, tk.x);
    }
    var hk = world.chapter.helper.one;
    for (i = 0; i < world.helpers.length; i++) {
      var hp = world.helpers[i];
      if (!hp.got && hp.x > x0 && hp.x < x1) A.helper(ctx, hk, hp.x, hp.y, t);
    }
    for (i = 0; i < world.enemies.length; i++) {
      var en = world.enemies[i];
      if (en.alive && en.x > x0 && en.x < x1) A.enemy(ctx, world.chapter.id, en.kind, en.x, en.y, t);
    }

    /* a little shadow on the ground below Bo so landings are easy to judge */
    if (world.state === 'playing' || world.state === 'ready') {
      var under = null;
      for (j = 0; j < world.plats.length; j++) {
        p = world.plats[j];
        if (p.alive && p.y >= bo.y + R - 2 && bo.x >= p.x && bo.x <= p.x + p.w && (!under || p.y < under.y)) under = p;
      }
      if (under) {
        var gap = under.y - (bo.y + R), sa = U.clamp(0.5 - gap / 520, 0.08, 0.5);
        ctx.fillStyle = 'rgba(10,14,36,' + sa.toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(bo.x, under.y + 1, 17 * (1 - U.clamp(gap / 700, 0, 0.5)), 4, 0, 0, TAU); ctx.fill();
      }
    }

    /* Bo */
    var mood = world.state === 'lost' ? 'sad' : (bo.invuln > 0.9 && !bo.recovering && world.state === 'playing') ? 'hurt' : bo.vy > 950 ? 'wow' : 'happy';
    var blink = bo.invuln > 0 && !bo.recovering && world.state === 'playing' && bo.invuln < 900 && Math.floor(t * 16) % 2 === 0;
    if (bo.recovering) {
      ctx.fillStyle = 'rgba(255,240,170,' + (0.28 + Math.sin(t * 14) * 0.08).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(bo.x, bo.y, R * 2.1, 0, TAU); ctx.fill();
    }
    if (world.boostBuf > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bo.x, bo.y, R + 7, 0, TAU); ctx.stroke();
    }
    if (blink) ctx.globalAlpha = 0.45;
    A.bo(ctx, bo.x, bo.y, { vx: bo.vx, vy: bo.vy, squash: bo.squash, dir: bo.dir, t: t, mood: mood });
    ctx.globalAlpha = 1;
    if (world.shield > 0 && world.state !== 'lost') A.shield(ctx, bo.x, bo.y, t, world.shield);

    /* things falling from the sky */
    for (i = 0; i < world.debris.length; i++) {
      var o = world.debris[i];
      if (o.state === 'fall') A.debris(ctx, world.chapter.id, o.x, o.y, t, t * 6 + o.x);
    }

    /* flood water in front of everything in the world */
    var wy = world.waterY();
    if (world.surge.phase === 'warn' && lv.flood) {
      var peakY = lv.flood.base - lv.flood.peak * world.mods.floodMul;
      ctx.save(); ctx.setLineDash([14, 10]); ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(160,215,255,' + (0.45 + 0.35 * Math.abs(Math.sin(t * 8))).toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(cam.x - 20, peakY); ctx.lineTo(cam.x + W + 20, peakY); ctx.stroke(); ctx.restore();
    }
    if (wy !== null) {
      var top = wy, bottom = cam.y + H + 60;
      var wg = ctx.createLinearGradient(0, top, 0, bottom);
      wg.addColorStop(0, 'rgba(100,180,245,0.62)'); wg.addColorStop(1, 'rgba(30,70,160,0.88)');
      ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(cam.x - 20, bottom);
      for (var xx = cam.x - 20; xx <= cam.x + W + 24; xx += 14) ctx.lineTo(xx, top + Math.sin(xx * 0.03 + t * 3) * 4 + Math.sin(xx * 0.07 - t * 2) * 2);
      ctx.lineTo(cam.x + W + 24, bottom); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; ctx.beginPath();
      for (xx = cam.x - 20; xx <= cam.x + W + 24; xx += 14) {
        var yy = top + Math.sin(xx * 0.03 + t * 3) * 4 + Math.sin(xx * 0.07 - t * 2) * 2;
        if (xx === cam.x - 20) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }

    /* particles */
    for (i = 0; i < this.parts.length; i++) {
      var q = this.parts[i];
      ctx.globalAlpha = U.clamp(q.life / (q.max * 0.5), 0, 1);
      ctx.fillStyle = q.color;
      switch (q.shape) {
        case 'ring':
          ctx.strokeStyle = q.color; ctx.lineWidth = 1 + 3 * (q.life / q.max);
          ctx.beginPath(); ctx.arc(q.x, q.y, q.size + q.grow * (1 - q.life / q.max), 0, TAU); ctx.stroke(); break;
        case 'star': A.star(ctx, q.x, q.y, q.size * 1.7, 0.4, 4, q.rot); ctx.fill(); break;
        case 'heart': A.heart(ctx, q.x, q.y, q.size); ctx.fill(); break;
        case 'square': ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillRect(-q.size, -q.size * 0.6, q.size * 2, q.size * 1.2); ctx.restore(); break;
        case 'leaf': ctx.beginPath(); ctx.ellipse(q.x, q.y, q.size * 1.7, q.size * 0.9, q.rot, 0, TAU); ctx.fill(); break;
        default: ctx.beginPath(); ctx.arc(q.x, q.y, q.size, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    /* floating words (kept inside the screen) */
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (i = 0; i < this.texts.length; i++) {
      var tx = this.texts[i], age = tx.max - tx.life, pop = U.easeOutBack(Math.min(1, age / 0.25));
      var px = U.clamp(tx.x, cam.x + 130, cam.x + W - 130), py = Math.max(tx.y, cam.y + 40);
      ctx.save(); ctx.translate(px, py); ctx.scale(pop, pop);
      ctx.globalAlpha = U.clamp(tx.life / (tx.max * 0.4), 0, 1);
      ctx.font = 'bold ' + tx.size + 'px ' + SB.FONT_DISPLAY;
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(14,20,46,0.9)'; ctx.strokeText(tx.text, 0, 0);
      ctx.fillStyle = tx.color; ctx.fillText(tx.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    /* ---- screen space overlays ---- */
    this.drawWeather(ctx, world, mixP);

    if (this.windy) {
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
      for (i = 0; i < 16; i++) {
        var sx = W - mod(t * 1100 + i * 173, W + 240) + 120, sy = mod(i * 97 + Math.sin(t * 2 + i) * 20, H), len = 70 + (i % 4) * 30;
        ctx.moveTo(sx, sy); ctx.lineTo(sx + len, sy);
      }
      ctx.stroke();
    }
    if (world.gust.phase === 'warn') {
      var wa = 0.35 + 0.5 * Math.abs(Math.sin(t * 9));
      ctx.strokeStyle = 'rgba(255,255,255,' + wa.toFixed(3) + ')'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (i = 0; i < 3; i++) {
        var ax = W - 34 - i * 18 + Math.sin(t * 9 + i) * 3;
        ctx.beginPath(); ctx.moveTo(ax + 10, H / 2 - 26); ctx.lineTo(ax, H / 2); ctx.lineTo(ax + 10, H / 2 + 26); ctx.stroke();
      }
    }
    if (this.flash > 0) {
      var fl = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.95);
      fl.addColorStop(0, 'rgba(255,60,60,0)'); fl.addColorStop(1, 'rgba(255,60,60,' + (0.55 * this.flash).toFixed(3) + ')');
      ctx.fillStyle = fl; ctx.fillRect(0, 0, W, H);
    }
  };
})();
