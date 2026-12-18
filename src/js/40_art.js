/* ==========================================================================
   SPRINGBACK  -  40_art.js
   THE ART KIT. One small function per thing you can see in the game.
   Each function draws one picture at a screen position with plain canvas shapes.
   For the graphics pass, replace the body of any function here with sprites or
   better drawing. Nothing else in the game needs to change.
   ========================================================================== */
(function () {
  var U = SB.util, TAU = Math.PI * 2, R = SB.PHYS.R;
  var A = SB.art = {};

  /* ---- little shape helpers ---- */
  function h(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }   // stable "random" from a number
  A.hash = h;

  A.rr = function (ctx, x, y, w, hh, r) {
    r = Math.min(r, w / 2, hh / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + hh, r);
    ctx.arcTo(x + w, y + hh, x, y + hh, r);
    ctx.arcTo(x, y + hh, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  A.heart = function (ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.9, y - s * 1.1, x, y - s * 0.35);
    ctx.bezierCurveTo(x + s * 0.9, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
    ctx.closePath();
  };
  A.star = function (ctx, x, y, r, inner, n, rot) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var a = rot + i * Math.PI / n, rad = i % 2 ? r * inner : r;
      var px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };
  function puffs(ctx, list) {                       // several circles filled as one shape
    ctx.beginPath();
    for (var i = 0; i < list.length; i++) { ctx.moveTo(list[i][0] + list[i][2], list[i][1]); ctx.arc(list[i][0], list[i][1], list[i][2], 0, TAU); }
    ctx.fill();
  }
  A.puffs = puffs;

  /* ---- ground: floating islands, spring pads, crumbling stones ---- */
  A.platform = function (ctx, p, x, y, pal, t, o) {
    o = o || {};
    var w = p.w, D = 38, i;
    if (p.type === 'spring') return A.springPad(ctx, p, x, y, pal, t, o);
    if (p.type === 'crumble') return A.stone(ctx, p, x, y, pal, t, o);

    /* soil body, a little narrower at the bottom */
    var g = ctx.createLinearGradient(0, y, 0, y + D);
    g.addColorStop(0, pal.soil); g.addColorStop(1, pal.soilEdge);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y + 4); ctx.lineTo(x + w, y + 4);
    ctx.quadraticCurveTo(x + w - 1, y + D * 0.72, x + w - 20, y + D);
    ctx.lineTo(x + 20, y + D);
    ctx.quadraticCurveTo(x + 1, y + D * 0.72, x, y + 4);
    ctx.closePath(); ctx.fill();
    /* pebbles */
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    for (i = 0; i < Math.floor(w / 46); i++) {
      var px = x + 22 + h(p.id * 7 + i) * (w - 44), py = y + 16 + h(p.id * 13 + i) * 14;
      ctx.beginPath(); ctx.ellipse(px, py, 4 + h(i + p.id) * 3, 2.6, 0, 0, TAU); ctx.fill();
    }
    /* grass cap */
    ctx.fillStyle = pal.capShade; A.rr(ctx, x - 3, y - 1, w + 6, 14, 7); ctx.fill();
    ctx.fillStyle = pal.cap;      A.rr(ctx, x - 3, y - 3, w + 6, 11, 6); ctx.fill();
    ctx.fillStyle = pal.cap;
    for (var bx = x + 6; bx < x + w - 10; bx += 15 + h(bx + p.id) * 9) {
      var bh = 4 + h(bx * 0.37 + p.id) * 5;
      ctx.beginPath(); ctx.moveTo(bx, y - 2); ctx.lineTo(bx + 3.5, y - 2 - bh); ctx.lineTo(bx + 7, y - 2); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; A.rr(ctx, x + 4, y - 2, w - 8, 3, 1.5); ctx.fill();
  };

  A.springPad = function (ctx, p, x, y, pal, t, o) {
    var w = p.w, k = o.pulse || 0, cx = x + w / 2;
    ctx.fillStyle = pal.soilEdge; A.rr(ctx, x + 6, y + 14, w - 12, 20, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; A.rr(ctx, x + 10, y + 16, w - 20, 4, 2); ctx.fill();
    var capY = y + 6 * k, coilTop = capY + 10, coilBot = y + 22;
    ctx.strokeStyle = '#dfe6f5'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 22, coilBot);
    var n = 4;
    for (var i = 0; i < n; i++) {
      var ty = coilBot + (coilTop - coilBot) * ((i + 1) / n);
      ctx.lineTo(cx + (i % 2 ? -22 : 22), ty - (coilBot - coilTop) / n * 0.5);
    }
    ctx.lineTo(cx, coilTop); ctx.stroke();
    ctx.fillStyle = '#ff6b8a'; A.rr(ctx, cx - 44, capY, 88, 11, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; A.rr(ctx, cx - 38, capY + 1.5, 76, 3, 1.5); ctx.fill();
    /* little arrows that say "bounce here" */
    if (!o.noHint) {
      var bob = Math.sin(t * 4) * 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - 8, y - 18 + bob); ctx.lineTo(cx, y - 26 + bob); ctx.lineTo(cx + 8, y - 18 + bob); ctx.stroke();
    }
  };

  A.stone = function (ctx, p, x, y, pal, t, o) {
    var w = p.w, shake = p.crumbleT > 0 ? Math.sin(t * 90) * 1.6 : 0;
    x += shake;
    var warn = p.crumbleT > 0 ? 1 - p.crumbleT / 0.55 : 0;
    var g = ctx.createLinearGradient(0, y, 0, y + 28);
    g.addColorStop(0, warn > 0 ? U.mix('#b9a994', '#ffb089', warn) : '#b9a994');
    g.addColorStop(1, warn > 0 ? U.mix('#7d6e60', '#a8574a', warn) : '#7d6e60');
    ctx.fillStyle = g; A.rr(ctx, x, y, w, 28, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; A.rr(ctx, x + 5, y + 2, w - 10, 4, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,45,35,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var cr = 1 + Math.floor(w / 55);
    for (var i = 0; i < cr; i++) {
      var cx = x + 12 + h(p.id * 5 + i) * (w - 24), top = y + 4 + h(i + p.id) * 4;
      ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx + 5 * (h(i) - 0.5) * 2, top + 9); ctx.lineTo(cx - 3, top + 15); ctx.lineTo(cx + 4, y + 25); ctx.stroke();
    }
    ctx.fillStyle = pal.cap;                       // a bit of moss
    ctx.beginPath(); ctx.ellipse(x + w * 0.28, y + 1, 12, 4, 0, Math.PI, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + w * 0.74, y + 1, 9, 3.2, 0, Math.PI, TAU); ctx.fill();
  };

  /* faint outline where a crumbled stone is about to grow back */
  A.stoneGhost = function (ctx, p, x, y, a) {
    ctx.save(); ctx.globalAlpha = a; ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
    A.rr(ctx, x, y, p.w, 28, 7); ctx.stroke(); ctx.restore();
  };

  /* ---- collectible spark ---- */
  A.spark = function (ctx, x, y, t, sky, seed) {
    var pulse = 1 + Math.sin(t * 5 + seed) * 0.12, r = 9 * pulse;
    ctx.save();
    ctx.globalAlpha = 0.28; ctx.fillStyle = sky ? '#9fe3ff' : '#ffd166';
    ctx.beginPath(); ctx.arc(x, y, r * 1.9, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = sky ? '#6ed3ff' : '#ffc233';
    A.star(ctx, x, y, r + 1.5, 0.42, 4, -Math.PI / 2 + Math.sin(t * 2 + seed) * 0.25); ctx.fill();
    ctx.fillStyle = sky ? '#e8f9ff' : '#fff3c4';
    A.star(ctx, x, y, r * 0.55, 0.5, 4, -Math.PI / 2); ctx.fill();
    ctx.restore();
  };

  /* ---- Bo, the seed buddy ---- */
  A.bo = function (ctx, x, y, o) {
    var vy = o.vy || 0, sq = o.squash || 0, t = o.t || 0;
    var stretch = U.clamp(Math.abs(vy) / 1500, 0, 0.14);
    var sy = 1 + stretch - 0.30 * sq, sx = 1 / sy;
    var shift = R * 0.30 * sq;                     // keeps the bottom on the ground while squashing
    ctx.save();
    ctx.translate(x, y + shift);
    ctx.scale(sx, sy);
    var g = ctx.createRadialGradient(-R * 0.35, -R * 0.45, 2, 0, 0, R * 1.15);
    g.addColorStop(0, '#fff0b8'); g.addColorStop(0.45, '#ffc247'); g.addColorStop(1, '#f2764f');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(120,50,35,0.55)'; ctx.lineWidth = 2; ctx.stroke();

    /* sprout */
    var sway = U.clamp((o.vx || 0) / 300, -1, 1) * -0.35 + Math.sin(t * 5) * 0.08 - U.clamp(vy / 1500, -1, 1) * 0.12;
    ctx.save(); ctx.translate(0, -R + 1); ctx.rotate(sway);
    ctx.strokeStyle = '#4fa86a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -9); ctx.stroke();
    ctx.fillStyle = '#7fd88f';
    ctx.beginPath(); ctx.ellipse(-6.5, -11, 7, 3.6, -0.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5dbb78';
    ctx.beginPath(); ctx.ellipse(6.5, -12, 7, 3.6, 0.6, 0, TAU); ctx.fill();
    ctx.restore();

    /* face */
    var lx = U.clamp((o.vx || 0) / 300, -1, 1) * 2.2 + (o.dir || 0) * 0.6, ly = U.clamp(vy / 900, -1, 1) * 1.8;
    var mood = o.mood || 'happy';
    ctx.fillStyle = 'rgba(255,120,120,0.35)';
    ctx.beginPath(); ctx.ellipse(-10.5, 4.5, 3.4, 2.2, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10.5, 4.5, 3.4, 2.2, 0, 0, TAU); ctx.fill();
    if (mood === 'sad') {
      ctx.strokeStyle = '#4a2a28'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-9, -2); ctx.lineTo(-4, 0); ctx.moveTo(9, -2); ctx.lineTo(4, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 10, 4.5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(-6, -2, 4.4, 5.2, 0, 0, TAU); ctx.ellipse(6, -2, 4.4, 5.2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2b1f33';
      ctx.beginPath(); ctx.arc(-6 + lx, -2 + ly, 2.4, 0, TAU); ctx.arc(6 + lx, -2 + ly, 2.4, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#4a2a28'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      if (mood === 'hurt') {
        ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(-3, -6); ctx.moveTo(10, -8); ctx.lineTo(3, -6); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, 9, 3.4, 2.6, 0, 0, TAU); ctx.stroke();
      } else if (mood === 'wow') {
        ctx.fillStyle = '#7a2f3a'; ctx.beginPath(); ctx.ellipse(0, 9, 3.6, 4.4, 0, 0, TAU); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(0, 5.5, 5.2, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
      }
    }
    ctx.restore();
  };

  /* soft bubble around Bo while a shield is up */
  A.shield = function (ctx, x, y, t, count) {
    ctx.save();
    var r = R + 9 + Math.sin(t * 6) * 1.2;
    ctx.fillStyle = 'rgba(140,220,255,0.18)'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(190,240,255,0.95)'; ctx.lineWidth = 2.5; ctx.stroke();
    if (count > 1) { ctx.beginPath(); ctx.arc(x, y, r + 4, 0, TAU); ctx.strokeStyle = 'rgba(190,240,255,0.5)'; ctx.stroke(); }
    ctx.restore();
  };

  /* ---- friends who need a hand (one look per chapter) ---- */
  A.helper = function (ctx, kind, x, y, t) {
    var bob = Math.sin(t * 2.4 + x * 0.01) * 2.5;
    ctx.save(); ctx.translate(x, y + bob);
    /* soft ring so you can see where to reach */
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.arc(0, 0, 54, 0, TAU); ctx.stroke(); ctx.setLineDash([]);

    if (kind === 'pollinator') {
      var flap = Math.sin(t * 38) * 0.45;
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.ellipse(-3, -12, 9, 14 * (0.7 + flap * 0.6), -0.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8, -12, 9, 14 * (0.7 - flap * 0.6), 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(0, 4, 16, 11, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3b2a1f';
      ctx.fillRect(-6, -6, 4, 21); ctx.fillRect(3, -6, 4, 21);
      ctx.beginPath(); ctx.arc(-17, 2, 8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-20, 0, 2.4, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3b2a1f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-21, -5); ctx.lineTo(-25, -12); ctx.moveTo(-16, -6); ctx.lineTo(-17, -14); ctx.stroke();
    } else {
      var skin = '#ffd2a8', shirt = '#6ec1ff', hat = null, extra = '';
      if (kind === 'neighbor') { shirt = '#ff8a65'; hat = '#ffd23f'; extra = 'lantern'; }
      if (kind === 'farmer')   { shirt = '#5dbb78'; hat = '#f2c46d'; extra = 'wheat'; }
      /* body */
      ctx.fillStyle = shirt; A.rr(ctx, -11, 2, 22, 26, 9); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-11, 22, 22, 6);
      /* waving arm */
      var wave = Math.sin(t * 7) * 0.5;
      ctx.save(); ctx.translate(10, 6); ctx.rotate(-1.1 + wave);
      ctx.fillStyle = shirt; A.rr(ctx, -2.5, -15, 6, 17, 3); ctx.fill();
      ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0.5, -16, 4, 0, TAU); ctx.fill();
      ctx.restore();
      /* head */
      ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -8, 11, 0, TAU); ctx.fill();
      if (hat) {
        ctx.fillStyle = hat;
        ctx.beginPath(); ctx.ellipse(0, -14, 17, 4.5, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -15, 9, Math.PI, TAU); ctx.fill();
      } else {
        ctx.fillStyle = '#4a3426'; ctx.beginPath(); ctx.arc(0, -10, 11.4, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
      }
      ctx.fillStyle = '#2b1f33'; ctx.beginPath(); ctx.arc(-4, -7, 1.7, 0, TAU); ctx.arc(4, -7, 1.7, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8a4a3a'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, -4, 4, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
      if (extra === 'lantern') {
        ctx.fillStyle = 'rgba(255,220,120,0.35)'; ctx.beginPath(); ctx.arc(-15, 14, 12, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ffd23f'; A.rr(ctx, -19, 9, 8, 11, 3); ctx.fill();
      } else if (extra === 'wheat') {
        ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-15, 26); ctx.lineTo(-15, 6); ctx.stroke();
        ctx.fillStyle = '#e8b84d';
        for (var k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(-15 + (k % 2 ? 3 : -3), 8 + k * 4, 2.2, 3.4, 0, 0, TAU); ctx.fill(); }
      }
    }
    /* heart bubble */
    var s = 1 + Math.sin(t * 5) * 0.1;
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(0, -34, 11 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff5c7a'; A.heart(ctx, 0, -35, 6 * s); ctx.fill();
    ctx.restore();
  };

  /* ---- challenges you can stomp: one look per chapter ---- */
  A.enemy = function (ctx, chapterId, kind, x, y, t) {
    ctx.save(); ctx.translate(x, y);
    if (kind === 'patrol') {                       // pest swarm
      var i;
      ctx.fillStyle = '#3b2a22';
      ctx.beginPath(); ctx.ellipse(0, 2, 18, 14, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#6b3d2a'; ctx.beginPath(); ctx.ellipse(0, -1, 14, 9, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#2a1c16'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-8, 13); ctx.lineTo(-13, 22); ctx.moveTo(0, 15); ctx.lineTo(0, 24); ctx.moveTo(8, 13); ctx.lineTo(13, 22); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-6, -2, 4.4, 0, TAU); ctx.arc(6, -2, 4.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#c8261f'; ctx.beginPath(); ctx.arc(-5.5, -1.5, 2.2, 0, TAU); ctx.arc(5.5, -1.5, 2.2, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#1f130f'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-11, -9); ctx.lineTo(-2, -5); ctx.moveTo(11, -9); ctx.lineTo(2, -5); ctx.stroke();
      for (i = 0; i < 4; i++) {
        var a = t * 5 + i * (TAU / 4), bx = Math.cos(a) * 26, by = Math.sin(a * 1.3) * 14 - 4;
        ctx.fillStyle = '#4a2f24'; ctx.beginPath(); ctx.ellipse(bx, by, 5, 3.4, a, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(bx, by - 3, 4, 2, 0, 0, TAU); ctx.fill();
      }
    } else {
      var body = '#8f9cc0', under = '#6b7aa4', eye = '#fff', pupil = '#2b2740', brow = '#2b2740';
      if (chapterId === 'ecosystem') { body = '#5a4d48'; under = '#3f3532'; eye = '#ffb347'; pupil = '#7a1f12'; brow = '#1d1513'; }
      if (chapterId === 'community') { body = '#4a5578'; under = '#363f5c'; eye = '#fff'; pupil = '#1a2038'; brow = '#141a2e'; }
      ctx.fillStyle = under; puffs(ctx, [[-17, 9, 11], [0, 12, 12], [17, 9, 11]]);
      ctx.fillStyle = body;  puffs(ctx, [[-16, 4, 12], [-4, -7, 15], [11, -3, 14], [19, 6, 10], [0, 6, 15]]);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; puffs(ctx, [[-6, -12, 6]]);
      ctx.fillStyle = eye; ctx.beginPath(); ctx.ellipse(-6, -1, 4.6, 5.4, 0, 0, TAU); ctx.ellipse(7, -1, 4.6, 5.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = pupil; ctx.beginPath(); ctx.arc(-5, 0, 2.3, 0, TAU); ctx.arc(8, 0, 2.3, 0, TAU); ctx.fill();
      ctx.strokeStyle = brow; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(-2, -4); ctx.moveTo(13, -8); ctx.lineTo(3, -4); ctx.stroke();
      ctx.beginPath(); ctx.arc(1, 11, 5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      if (chapterId === 'person') {                // a drip of worry
        var dy = (t * 40) % 22;
        ctx.fillStyle = 'rgba(150,200,255,0.9)'; ctx.beginPath(); ctx.ellipse(-9, 22 + dy, 2.2, 3.4, 0, 0, TAU); ctx.fill();
      } else if (chapterId === 'ecosystem') {      // drifting ember
        ctx.fillStyle = 'rgba(255,170,70,0.9)'; ctx.beginPath(); ctx.arc(Math.sin(t * 3) * 6 + 4, -20 - ((t * 25) % 12), 2.2, 0, TAU); ctx.fill();
      } else if (chapterId === 'community') {      // lightning
        if (Math.sin(t * 9) > -0.2) {
          ctx.fillStyle = '#ffe14d';
          ctx.beginPath(); ctx.moveTo(2, 14); ctx.lineTo(-5, 26); ctx.lineTo(0, 26); ctx.lineTo(-3, 36); ctx.lineTo(7, 22); ctx.lineTo(2, 22); ctx.closePath(); ctx.fill();
        }
      }
    }
    ctx.restore();
  };

  /* ---- heat vent: dark off, flashing warning, then a column of flame ---- */
  A.vent = function (ctx, x, y, w, hh, state, t) {
    var cx = x + w / 2;
    if (state === 'on') {
      for (var l = 0; l < 3; l++) {
        var fw = (w * 0.5) * (1 - l * 0.25), fh = hh * (1 - l * 0.18) + Math.sin(t * 22 + l) * 7;
        ctx.fillStyle = l === 0 ? 'rgba(255,92,40,0.88)' : l === 1 ? 'rgba(255,170,50,0.92)' : 'rgba(255,238,160,0.95)';
        ctx.beginPath(); ctx.moveTo(cx - fw, y);
        ctx.quadraticCurveTo(cx - fw * 1.3, y - fh * 0.5, cx + Math.sin(t * 14 + l) * 5, y - fh);
        ctx.quadraticCurveTo(cx + fw * 1.3, y - fh * 0.5, cx + fw, y); ctx.closePath(); ctx.fill();
      }
    } else if (state === 'warn') {
      var f = 0.45 + 0.4 * Math.abs(Math.sin(t * 14));
      ctx.fillStyle = 'rgba(255,110,60,' + (f * 0.55).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(cx, y - 4, w * 0.8, 15, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,150,70,' + (f * 0.6).toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(cx - w * 0.35, y); ctx.lineTo(cx, y - hh * 0.38 - Math.sin(t * 20) * 4); ctx.lineTo(cx + w * 0.35, y); ctx.closePath(); ctx.fill();
      /* warning triangle */
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(cx, y - hh - 6); ctx.lineTo(cx + 11, y - hh + 13); ctx.lineTo(cx - 11, y - hh + 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3b2a1f'; ctx.fillRect(cx - 1.6, y - hh + 1, 3.2, 7); ctx.fillRect(cx - 1.6, y - hh + 10, 3.2, 2.6);
    }
    ctx.fillStyle = '#4a4040'; A.rr(ctx, x, y - 6, w, 12, 5); ctx.fill();
    ctx.fillStyle = state === 'off' ? '#2f2828' : '#ff7a3d'; A.rr(ctx, x + 8, y - 4, w - 16, 5, 2.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; A.rr(ctx, x + 3, y - 5, w - 6, 2, 1); ctx.fill();
  };

  /* ---- things that fall from the sky ---- */
  A.debris = function (ctx, chapterId, x, y, t, spin) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, -46); ctx.stroke();
    if (chapterId === 'community') {
      ctx.rotate(spin);
      ctx.fillStyle = '#8a5a3a'; A.rr(ctx, -18, -7, 36, 14, 3); ctx.fill();
      ctx.fillStyle = '#a8734b'; ctx.fillRect(-18, -7, 36, 4);
      ctx.fillStyle = '#6b4329'; ctx.fillRect(-6, -7, 2, 14); ctx.fillRect(8, -7, 2, 14);
    } else {
      ctx.fillStyle = '#eaf6ff'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#9fc9ec'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.ellipse(-4, -5, 4, 2.6, -0.6, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  /* the lane that says "something lands here soon" */
  A.debrisLane = function (ctx, x, w, H, k, t) {
    ctx.save();
    var a = 0.12 + 0.26 * k;
    ctx.fillStyle = 'rgba(255,90,70,' + a.toFixed(3) + ')';
    ctx.fillRect(x - w / 2, 0, w, H);
    ctx.beginPath(); ctx.rect(x - w / 2, 0, w, H); ctx.clip();
    ctx.strokeStyle = 'rgba(255,230,160,' + (0.2 + 0.3 * k).toFixed(3) + ')'; ctx.lineWidth = 6;
    var off = (t * 60) % 36;
    for (var yy = -40 + off; yy < H + 40; yy += 36) { ctx.beginPath(); ctx.moveTo(x - w / 2 - 10, yy + 20); ctx.lineTo(x + w / 2 + 10, yy - 20); ctx.stroke(); }
    ctx.restore();
    ctx.save(); ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.moveTo(x, 14); ctx.lineTo(x + 15, 42); ctx.lineTo(x - 15, 42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3b2a1f'; ctx.fillRect(x - 1.8, 22, 3.6, 10); ctx.fillRect(x - 1.8, 35, 3.6, 3.6);
    ctx.restore();
  };

  /* ---- the sunrise gate at the end of each course ---- */
  A.gate = function (ctx, x, y, t, pal) {
    ctx.save(); ctx.translate(x, y);
    var glow = 0.5 + Math.sin(t * 2) * 0.12;
    ctx.fillStyle = 'rgba(255,230,160,' + (0.22 * glow).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(0, -90, 120, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7a5a3c'; A.rr(ctx, -78, -150, 16, 150, 6); ctx.fill(); A.rr(ctx, 62, -150, 16, 150, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-74, -146, 4, 140); ctx.fillRect(66, -146, 4, 140);
    ctx.fillStyle = '#9a7449';
    ctx.beginPath(); ctx.moveTo(-86, -140); ctx.quadraticCurveTo(0, -200, 86, -140); ctx.lineTo(86, -126); ctx.quadraticCurveTo(0, -184, -86, -126); ctx.closePath(); ctx.fill();
    /* sun emblem */
    ctx.fillStyle = pal.accent; ctx.beginPath(); ctx.arc(0, -152, 15, Math.PI, TAU); ctx.fill();
    ctx.strokeStyle = pal.accent; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (var i = 0; i < 7; i++) {
      var a = Math.PI + (i + 0.5) * Math.PI / 7;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 20, -152 + Math.sin(a) * 20); ctx.lineTo(Math.cos(a) * 29, -152 + Math.sin(a) * 29); ctx.stroke();
    }
    /* bunting */
    var cols = ['#ff8a65', '#ffd166', '#7fd88f', '#6ec1ff', '#ff6b8a'];
    for (var f = 0; f < 5; f++) {
      var fx = -64 + f * 32, fy = -130 + Math.sin(f * 0.9) * 4 + 8 * Math.sin((fx / 86) * Math.PI / 2);
      ctx.fillStyle = cols[f]; ctx.beginPath(); ctx.moveTo(fx - 8, fy); ctx.lineTo(fx + 8, fy); ctx.lineTo(fx, fy + 16 + Math.sin(t * 3 + f) * 1.5); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };
})();
