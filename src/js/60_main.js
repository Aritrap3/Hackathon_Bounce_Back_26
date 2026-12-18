/* ==========================================================================
   SPRINGBACK  -  60_main.js
   The app: which screen you are on, the game loop, and wiring the sim to the
   screen, the sound and the menus.
   ========================================================================== */
(function () {
  var STEP = SB.PHYS.STEP, ui = SB.ui, CH = SB.CHAPTERS;
  function $(id) { return document.getElementById(id); }

  var app = SB.app = {
    mode: 'boot',            // title | chapters | prepare | play | result | finale
    chapter: null, cards: [], lastCards: {},
    world: null, demo: null, bot: null,
    paused: false, finishing: false, finishT: 0,
    acc: 0, last: 0, autoplay: false, lastResult: null, demoIdx: 0
  };
  var stage, canvas, renderer, input;

  var SOUND = { bounce: 'bounce', super: 'super', spring: 'spring', token: 'token', helper: 'helper', hit: 'hit', shield: 'shield',
    stomp: 'stomp', fall: 'fall', bounceback: 'bounceback', warn: 'warn', crumble: 'crumble', win: 'win', lost: 'lose', grow: 'pick', net: 'shield' };

  /* ---- layout: the game is always 16 by 9 and scales to fit ---- */
  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var w = Math.max(160, Math.min(vw, vh * 16 / 9)), h = w * 9 / 16;
    stage.style.width = w + 'px'; stage.style.height = h + 'px';
    document.documentElement.style.setProperty('--u', (w / 960) + 'px');
    renderer.resize(w, h, window.devicePixelRatio || 1);
    $('rotate').hidden = !(vw < vh && vw < 700);
  }

  function setMode(m) { app.mode = m; input.capture = (m === 'play' && !app.paused && !app.finishing); }

  /* ---- the demo that runs behind the menus ---- */
  function startDemo(id) {
    var ch = SB.chapterById(id);
    var w = new SB.World(ch, { skipReady: true, hazards: true, cards: ch.plan, bonusHearts: 2 });
    app.demo = { world: w, bot: SB.makeBot(w, {}), endT: 0, id: id };
  }
  function nextDemoId(id) {
    if (app.mode === 'prepare' && app.chapter) return app.chapter.id;
    var i = 0; for (; i < CH.length; i++) if (CH[i].id === id) break;
    return CH[(i + 1) % CH.length].id;
  }
  function stepDemo() {
    var d = app.demo;
    if (!d) return;
    var w = d.world;
    if (w.state === 'playing') {
      w.step(STEP, d.bot.control());
      if (w.t > 120) startDemo(nextDemoId(d.id));            // never let it stall
    } else {
      w.step(STEP); d.endT += STEP;
      if (d.endT > 2.4) startDemo(nextDemoId(d.id));
    }
  }

  /* ---- screens ---- */
  function leaveRun() {
    ui.closeAllModals();
    app.paused = false; app.finishing = false; app.finishT = 0; app.bot = null;
    input.clear(); input.capture = false;
  }
  function goTitle() {
    leaveRun(); app.world = null;
    if (!app.demo) startDemo(CH[0].id);
    setMode('title'); ui.show('title');
  }
  function goChapters() {
    leaveRun(); app.world = null;
    if (!app.demo) startDemo(CH[(app.demoIdx++) % CH.length].id);
    setMode('chapters'); ui.buildChapters(); ui.show('chapters');
  }
  function openChapter(id) {
    var ch = SB.chapterById(id);
    leaveRun(); app.world = null;
    app.chapter = ch;
    app.cards = (app.lastCards[id] || []).slice();
    startDemo(id);
    setMode('prepare');
    ui.buildPrepare(ch, app.cards, SB.session.bonusFor(id));
    ui.show('prepare');
  }
  function goFinale() {
    leaveRun(); app.world = null;
    if (!app.demo) startDemo(CH[0].id);
    setMode('finale'); ui.buildFinale(); ui.show('finale');
  }

  /* ---- choosing cards ---- */
  function cardName(id) { var n = id; app.chapter.cards.forEach(function (c) { if (c.id === id) n = c.name; }); return n; }
  function toggleCard(id) {
    var i = app.cards.indexOf(id);
    if (i >= 0) { app.cards.splice(i, 1); SB.audio.play('pick'); ui.announce(cardName(id) + ' removed. Cards chosen: ' + app.cards.length + ' of 3.'); }
    else if (app.cards.length >= 3) { ui.prepNote('You can bring 3 cards. Tap a chosen card to put it back.'); ui.announce('You can bring 3 cards. Put one back first.'); return; }
    else { app.cards.push(id); SB.audio.play('pick'); ui.announce(cardName(id) + ' chosen. Cards chosen: ' + app.cards.length + ' of 3.'); }
    app.lastCards[app.chapter.id] = app.cards.slice();
    ui.refreshPrepare(app.cards);
  }
  function recommend() {
    app.cards = app.chapter.plan.slice();
    app.lastCards[app.chapter.id] = app.cards.slice();
    SB.audio.play('pick');
    ui.refreshPrepare(app.cards);
    ui.announce('Suggested plan chosen: ' + app.cards.map(cardName).join(', ') + '.');
  }

  /* ---- a run ---- */
  function startRun() {
    var ch = app.chapter;
    if (!ch || app.cards.length !== 3) return;
    ui.closeAllModals();
    app.world = new SB.World(ch, { cards: app.cards.slice(), bonusHearts: SB.session.bonusFor(ch.id), hazards: true, readyTime: 2.4 });
    app.demo = null; app.paused = false; app.finishing = false; app.finishT = 0; app.acc = 0;
    app.bot = app.autoplay ? SB.makeBot(app.world, {}) : null;
    renderer.setWorld(app.world);
    input.clear();
    setMode('play');
    ui.hideScreens(); ui.hud(true, app.world); ui.updateHud(app.world);
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    SB.audio.unlock();
    ui.announce('Chapter ' + ch.n + ': ' + ch.name + '. ' + ch.goal);
  }
  function finishRun() {
    var w = app.world, ch = app.chapter, r = w.result();
    app.lastResult = r;
    if (r.won) { SB.save.record(ch.id, r.stars, r.score); SB.session.won(ch.id); }
    else SB.session.failed(ch.id);
    var nxt = CH[CH.indexOf(ch) + 1] || null;
    ui.buildResult(ch, w, r, { cards: app.cards, bonusNext: SB.session.bonusFor(ch.id), nextName: nxt ? nxt.name : null, allDone: ui.allDone() });
    leaveRun();
    setMode('result');
    ui.show('result');
    ui.announce(r.won ? ch.outcomeWin + ' ' + r.stars + (r.stars === 1 ? ' star.' : ' stars.') + ' Resilience score ' + r.score + '.' : 'The storm won this round. Try again with a comeback bonus.');
  }
  function pauseGame() {
    if (app.mode !== 'play' || app.paused || app.finishing) return;
    app.paused = true; input.clear(); input.capture = false;
    ui.syncToggles(); ui.openModal('pause');
  }
  function resumeGame() {
    if (!app.paused) return;
    ui.closeModal('pause'); ui.closeModal('howto');
    app.paused = false; app.last = performance.now(); app.acc = 0;
    input.clear(); input.capture = true;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  function restartRun() { ui.closeAllModals(); app.paused = false; startRun(); }
  function nextAction() {
    var r = app.lastResult;
    if (!r || !r.won) { startRun(); return; }
    var nxt = CH[CH.indexOf(app.chapter) + 1];
    if (nxt) openChapter(nxt.id); else if (ui.allDone()) goFinale(); else goChapters();
  }

  /* ---- settings ---- */
  function applyMotion() {
    var ex = SB.save.get().reduce;
    renderer.reduced = SB.motionReduced();
    document.body.classList.toggle('reduce', ex === true);
    document.body.classList.toggle('motion-ok', ex === false);
  }
  function toggleMute() {
    var m = !SB.audio.isMuted();
    SB.audio.setMuted(m); SB.save.setMuted(m); ui.syncToggles();
    ui.announce(m ? 'Sound off' : 'Sound on');
    if (!m) { SB.audio.unlock(); SB.audio.play('click'); }
  }
  function toggleMotion() {
    SB.save.setReduce(!SB.motionReduced());
    applyMotion(); ui.syncToggles();
    ui.announce(SB.motionReduced() ? 'Reduced motion on' : 'Reduced motion off');
  }

  /* Escape steps back through the menus. P only pauses. */
  function onPauseKey(key) {
    var top = ui.topModal(), esc = key === 'Escape';
    if (top === 'howto') { ui.closeModal('howto'); return; }
    if (top === 'pause') { resumeGame(); return; }
    if (app.mode === 'play') { pauseGame(); return; }
    if (!esc) return;
    if (app.mode === 'prepare') goChapters();
    else if (app.mode === 'chapters') goTitle();
    else if (app.mode === 'finale') goChapters();
  }

  var actions = {
    input: null,
    play: goChapters, title: goTitle, chapters: goChapters, finale: goFinale,
    howto: function () { ui.openModal('howto'); },
    closeHowto: function () { ui.closeModal('howto'); },
    openChapter: openChapter, toggleCard: toggleCard, recommend: recommend, start: startRun,
    pause: pauseGame, resume: resumeGame, restart: restartRun,
    changeCards: function () { openChapter(app.chapter.id); },
    mute: toggleMute, motion: toggleMotion,
    next: nextAction, replay: startRun
  };

  /* ---- sim events to sound, words and effects ---- */
  function handleEvents(world, live) {
    var evs = world.drainEvents(), ch = world.chapter;
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      renderer.onEvent(e, world);
      if (!live) continue;
      if (SOUND[e.type]) SB.audio.play(SOUND[e.type]);
      switch (e.type) {
        case 'hint': ui.hint(ui.isTouch ? e.touch : e.text, 6); ui.announce(e.text); break;
        case 'warn':
          if (e.kind === 'wind') { ui.banner('wind', 'Strong gust coming. Hold on!', e.dur + 1.5); ui.announce('Warning: strong gust coming.'); }
          else if (e.kind === 'flood') { ui.banner('flood', 'Flood surge coming. Get to higher ground!', e.dur + 2.5); ui.announce('Warning: flood surge coming. Get to higher ground.'); }
          else if (e.kind === 'debris') ui.announce('Warning: something is about to fall.');
          break;
        case 'hit': ui.announce('Ouch. Hearts left: ' + world.hearts + '.'); break;
        case 'shield': ui.announce('Your shield blocked the hit.'); break;
        case 'helper': ui.announce('You helped a ' + ch.helper.one + '.' + (e.healed ? ' Heart restored.' : '')); break;
        case 'bounceback': ui.announce('You bounced back! Hearts left: ' + world.hearts + '.'); break;
        case 'net': ui.announce('The safety net caught you. No heart lost.'); break;
        case 'grow': ui.announce(e.healed ? 'Growth! Heart restored.' : 'Growth!'); break;
        case 'regen': ui.announce('A heart grew back.'); break;
        case 'win': ui.announce('You reached the sunrise!'); break;
        case 'lost': ui.announce('The storm won this round.'); break;
        case 'go': ui.announce('Go!'); break;
      }
    }
  }

  /* ---- the loop ---- */
  function frame(now) {
    window.requestAnimationFrame(frame);
    var dt = Math.min(0.1, Math.max(0, (now - app.last) / 1000));
    app.last = now;
    var live = app.mode === 'play', frozen = live && app.paused;
    var world = (live || app.mode === 'result') ? app.world : (app.demo ? app.demo.world : null);

    if (!frozen) {
      app.acc += dt;
      var n = 0;
      while (app.acc >= STEP && n < 12) {
        app.acc -= STEP; n++;
        if (live) {
          var c = app.autoplay && app.bot ? app.bot.control() : input.read();
          app.world.step(STEP, c);
          if (!app.finishing && (app.world.state === 'won' || app.world.state === 'lost')) { app.finishing = true; app.finishT = 0; input.capture = false; input.clear(); }
        } else if (app.mode === 'result') app.world.step(STEP);
        else stepDemo();
      }
      if (n === 12) app.acc = 0;
      if (world) handleEvents(world, live);
      if (world) renderer.update(dt, world);
      if (live) {
        ui.updateHud(app.world);
        if (app.finishing) { app.finishT += dt; if (app.finishT > 1.9) finishRun(); }
      }
    }
    renderer.draw(world);
  }

  /* ---- start up ---- */
  function boot(data) {
    stage = $('stage'); canvas = $('game');
    if (data && data.save) SB.save.restore(data.save); else SB.save.load();
    SB.audio.setMuted(SB.save.get().muted);
    input = SB.createInput(); input.onPause = onPauseKey; input.onMute = toggleMute; input.attach();
    actions.input = input;
    renderer = new SB.Renderer(canvas);
    app.autoplay = /autoplay/.test(window.location.hash || '');       // used by the automatic tests
    ui.init(actions);
    ui.setTouch(!!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches));
    applyMotion();
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);

    function autoPause() { if (!app.autoplay) pauseGame(); }
    document.addEventListener('visibilitychange', function () { if (document.hidden) autoPause(); });
    window.addEventListener('blur', autoPause);
    function unlock() { SB.audio.unlock(); }
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    goTitle();
    app.last = performance.now();
    window.requestAnimationFrame(frame);
  }

  var hot = window.claude && window.claude.hot;
  if (hot && typeof hot.snapshot === 'function') hot.snapshot(function () { return { save: SB.save.snapshot() }; });
  if (hot && typeof hot.ready === 'function') hot.ready(boot);
  else boot((hot && hot.data) || {});
})();
