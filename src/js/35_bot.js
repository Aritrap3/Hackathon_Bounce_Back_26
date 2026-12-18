/* ==========================================================================
   SPRINGBACK  -  35_bot.js
   A small autopilot. It predicts where each bounce will land and steers so the
   next landing is on the next platform of the route. It re-plans several times
   per bounce, so a stomp, a gust or a hit does not throw it off.
   It is used by the test suite to prove every course can be finished, and by the
   title screen to show the game running by itself.
   ========================================================================== */

/* Where would Bo land if he kept steering `move`?  Platforms that are already
   crumbling count as gone (they will be by the time Bo comes down). */
SB.predictLanding = function (plats, bo, move, windAx, live) {
  var P = SB.PHYS, k;
  if (!live) {
    live = [];
    for (k = 0; k < plats.length; k++) if (plats[k].alive && !(plats[k].crumbleT > 0)) live.push(plats[k]);
  }
  var b = { x: bo.x, y: bo.y, vx: bo.vx, vy: bo.vy, px: bo.x, py: bo.y };
  for (var i = 0; i < 700; i++) {
    SB.stepBall(b, move, false, P.STEP, windAx || 0);
    var p = SB.findLanding(live, b);
    if (p) return { p: p, x: b.x, steps: i };
    if (b.y > P.FALL_Y) return { p: null, x: b.x, steps: i };
  }
  return { p: null, x: b.x, steps: 700 };
};

/* opts.strict      never skip a platform of the route (proves helper detours can be reached)
   opts.superBounce also press the Super Bounce key just before every landing */
SB.makeBot = function (world, opts) {
  opts = opts || {};
  var P = SB.PHYS;
  var CANDS = [1, 0.7, 0.4, 0.15, 0, -0.15, -0.4, -0.7, -1];
  var rng = SB.rng(9001);
  var move = 0, lastBounces = -1, sincePlan = 0, idle = 0, wander = 0, lastVis = 0;
  var byId = null, routeIdx = null;

  function index() {
    byId = {}; world.plats.forEach(function (p) { byId[p.id] = p; });
    routeIdx = {}; world.level.route.forEach(function (id, k) { routeIdx[id] = k; });
  }
  function firstUnvisited() {
    var route = world.level.route, i = 0;
    while (i < route.length && world.visited[route[i]]) i++;
    return i;
  }
  function visitedCount() {
    var n = 0, route = world.level.route;
    for (var i = 0; i < route.length; i++) if (world.visited[route[i]]) n++;
    return n;
  }
  function livePlats() {
    var live = [];
    for (var k = 0; k < world.plats.length; k++) {
      var p = world.plats[k];
      if (p.alive && !(p.crumbleT > 0)) live.push(p);
    }
    return live;
  }

  function evaluate(m, ti, tp, live) {
    var r = SB.predictLanding(world.plats, world.bo, m, world.windAx, live);
    if (!r.p) return { m: m, s: -1e6, r: r };
    var edge = Math.min(r.x - r.p.x, r.p.x + r.p.w - r.x), idx = routeIdx[r.p.id], s;
    if (r.p.id === tp.id) s = 1000 + Math.min(edge, 40) * 0.5;                       // exactly where we want to go
    else if (!opts.strict && idx !== undefined && idx > ti) s = 600 - 20 * (idx - ti) + Math.min(edge, 40) * 0.2;  // skipping ahead is fine
    else s = 100 - Math.abs(tp.x + tp.w / 2 - r.x) * 0.1 - (edge < 8 ? 60 : 0) - (r.p.type === 'crumble' ? 15 : 0); // get closer, stay safe
    return { m: m, s: s, r: r };
  }

  function plan(atLanding) {
    var route = world.level.route, ti = firstUnvisited();
    if (ti >= route.length) { move = 1; return; }
    var tp = byId[route[ti]], live = livePlats();
    var results = CANDS.map(function (m) { return evaluate(m, ti, tp, live); });
    var best = results[0];
    results.forEach(function (e) { if (e.s > best.s) best = e; });

    if (wander > 0) {                                  // stuck for a long time: try something different
      if (!atLanding) return;
      var safe = results.filter(function (e) { return e.s > -1e5; });
      if (safe.length) best = safe[Math.floor(rng.next() * safe.length)];
      move = best.m; return;
    }
    if (atLanding) { move = best.m; return; }
    var cur = evaluate(move, ti, tp, live).s;          // in the air: only change course for a clear gain
    if (best.s > cur + 4) move = best.m;
  }

  return {
    control: function () {
      if (world.state !== 'playing') { lastBounces = -1; return { move: 0, slam: false, boost: false }; }
      if (!byId) index();

      var vis = visitedCount();
      if (vis > lastVis) { lastVis = vis; idle = 0; wander = 0; } else idle += P.STEP;
      if (idle > 9 && wander <= 0) { wander = 4; idle = 5; }
      if (wander > 0) wander -= P.STEP;

      if (world.stats.bounces !== lastBounces) { lastBounces = world.stats.bounces; sincePlan = 0; plan(true); }
      else { sincePlan += P.STEP; if (sincePlan >= 0.06) { sincePlan = 0; plan(false); } }

      var boost = false;
      if (opts.superBounce && world.bo.vy > 0 && world.bo.y > 60) {
        var r = SB.predictLanding(world.plats, world.bo, move, world.windAx);
        var secs = r.steps * P.STEP;
        if (r.p && secs < P.BUFFER * 0.7 && secs > 0.02) boost = true;
      }
      return { move: move, slam: false, boost: boost };
    }
  };
};
