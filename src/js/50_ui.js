/* ==========================================================================
   SPRINGBACK  -  50_ui.js
   Everything made of HTML: menus, the in-run display, results, focus handling.
   It never changes the game. It only calls the actions it is given.
   ========================================================================== */
(function () {
  var U = SB.util, SVGNS = 'http://www.w3.org/2000/svg';
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function icon(name, cls) {
    var s = document.createElementNS(SVGNS, 'svg'), u = document.createElementNS(SVGNS, 'use');
    s.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
    s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    u.setAttribute('href', '#i-' + name); s.appendChild(u);
    return s;
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  var HAZ_ICON = { enemy: 'cloud', debris: 'drop', wind: 'wind', flood: 'flood', heat: 'flame', drought: 'crack', falls: 'fall', all: 'all' };
  var CARD_ICON = { heart: 'heart', net: 'net', regen: 'regen', springy: 'spring', shield: 'shield', warning: 'bell', windbreak: 'wind', floodguard: 'flood', magnet: 'magnet' };
  var CH_ICON = { person: 'person', ecosystem: 'leaf', community: 'house', food: 'wheat' };
  SB.ICONS = { hazard: HAZ_ICON, card: CARD_ICON, chapter: CH_ICON };

  var NAMES = ['title', 'chapters', 'prepare', 'result', 'finale'];
  var ui = SB.ui = { actions: null, screens: {}, modals: [], focusBack: [], cache: {}, timers: {}, isTouch: false, prep: null, lastAnnounce: '', announceAt: 0 };

  function focusables(root) {
    var list = root.querySelectorAll('button, [href], input, select, textarea, [tabindex]'), out = [];
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.disabled || n.hidden || n.getAttribute('tabindex') === '-1') continue;
      if (n.offsetParent === null && getComputedStyle(n).position !== 'fixed') continue;
      out.push(n);
    }
    return out;
  }
  ui.focusFirst = function (root) {
    if (!root) return;
    var t = root.querySelector('[data-autofocus]:not([disabled]):not([hidden])') || focusables(root)[0];
    if (t) { try { t.focus({ preventScroll: true }); } catch (e) {} }
  };

  /* ---- setup ---- */
  ui.init = function (actions) {
    var a = ui.actions = actions;
    NAMES.concat(['pause', 'howto']).forEach(function (n) { ui.screens[n] = $('screen-' + n); });

    function click(id, fn) {
      $(id).addEventListener('click', function (e) { SB.audio.unlock(); SB.audio.play('click'); fn(e); });
    }
    click('btn-play', a.play); click('btn-howto', a.howto); click('chapters-back', a.title); click('btn-finale', a.finale);
    click('prep-back', a.chapters); click('prep-howto', a.howto); click('btn-recommend', a.recommend); click('btn-start', a.start);
    click('btn-pause', a.pause); click('btn-mute', a.mute);
    click('pause-resume', a.resume); click('pause-restart', a.restart); click('pause-cards', a.changeCards);
    click('pause-howto', a.howto); click('pause-chapters', a.chapters);
    click('pause-sound', a.mute); click('pause-motion', a.motion); click('title-sound', a.mute); click('title-motion', a.motion);
    click('howto-close', a.closeHowto);
    click('res-next', a.next); click('res-again', a.replay); click('res-cards-btn', a.changeCards); click('res-chapters', a.chapters);
    click('fin-chapters', a.chapters);

    /* keep Tab inside a dialog while it is open */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !ui.modals.length) return;
      var m = ui.screens[ui.modals[ui.modals.length - 1]], f = focusables(m);
      if (!f.length) return;
      var cur = document.activeElement;
      if (!m.contains(cur)) { f[0].focus(); e.preventDefault(); }
      else if (e.shiftKey && cur === f[0]) { f[f.length - 1].focus(); e.preventDefault(); }
      else if (!e.shiftKey && cur === f[f.length - 1]) { f[0].focus(); e.preventDefault(); }
    });

    /* on-screen buttons */
    Array.prototype.forEach.call($('touch').querySelectorAll('.touch-btn'), function (b) {
      var hold = b.getAttribute('data-hold'), tap = b.getAttribute('data-tap');
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        try { b.setPointerCapture(e.pointerId); } catch (x) {}
        SB.audio.unlock();
        if (hold) a.input[hold] = true;
        if (tap === 'boost') a.input.boostQueued = true;
        b.classList.add('down');
      });
      function up() { if (hold) a.input[hold] = false; b.classList.remove('down'); }
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { b.addEventListener(ev, up); });
    });

    ui.syncToggles();
  };

  ui.setTouch = function (on) {
    ui.isTouch = !!on;
    $('stage').classList.toggle('touch-ui', !!on);
    $('controls-strip').textContent = on
      ? 'Controls: hold the arrow buttons to steer. Tap the up button just before landing for a Super Bounce.'
      : 'Controls: arrow keys or A and D to steer. Space for a Super Bounce. Down to slam. P to pause.';
  };

  /* ---- showing and hiding screens ---- */
  ui.show = function (name) {
    NAMES.forEach(function (n) { ui.screens[n].hidden = (n !== name); });
    ui.hud(false);
    if (name !== 'result') ui.stopScore();
    if (name) ui.focusFirst(ui.screens[name]);
  };
  ui.hideScreens = function () { NAMES.forEach(function (n) { ui.screens[n].hidden = true; }); };
  ui.openModal = function (name) {
    if (ui.modals.indexOf(name) >= 0) return;
    ui.focusBack.push(document.activeElement);
    ui.screens[name].hidden = false; ui.modals.push(name);
    ui.focusFirst(ui.screens[name]);
  };
  ui.closeModal = function (name) {
    var i = ui.modals.indexOf(name);
    if (i < 0) return;
    ui.screens[name].hidden = true; ui.modals.splice(i, 1);
    var back = ui.focusBack.pop();
    if (back && document.body.contains(back) && back.offsetParent !== null) { try { back.focus({ preventScroll: true }); } catch (e) {} }
    else if (ui.modals.length) ui.focusFirst(ui.screens[ui.modals[ui.modals.length - 1]]);
  };
  ui.closeAllModals = function () {
    ui.modals.slice().forEach(function (n) { ui.screens[n].hidden = true; });
    ui.modals = []; ui.focusBack = [];
  };
  ui.topModal = function () { return ui.modals.length ? ui.modals[ui.modals.length - 1] : null; };

  /* ---- sound and motion toggles ---- */
  ui.syncToggles = function () {
    var muted = SB.audio.isMuted(), red = SB.motionReduced();
    ['title-sound', 'pause-sound'].forEach(function (id) {
      var b = $(id); b.textContent = '';
      b.appendChild(icon(muted ? 'mute' : 'sound'));
      b.appendChild(document.createTextNode(muted ? 'Sound: off' : 'Sound: on'));
      b.setAttribute('aria-label', muted ? 'Sound is off. Press to turn it on.' : 'Sound is on. Press to turn it off.');
      b.removeAttribute('aria-pressed');
    });
    ['title-motion', 'pause-motion'].forEach(function (id) {
      var b = $(id); b.textContent = red ? 'Reduce motion: on' : 'Reduce motion: off';
      b.setAttribute('aria-label', red ? 'Reduced motion is on. Press to turn it off.' : 'Reduced motion is off. Press to turn it on.');
      b.removeAttribute('aria-pressed');
    });
    var m = $('btn-mute');
    m.setAttribute('aria-label', muted ? 'Sound is off. Press to turn it on' : 'Sound is on. Press to mute');
    m.removeAttribute('aria-pressed');
    m.querySelector('use').setAttribute('href', muted ? '#i-mute' : '#i-sound');
  };

  /* ---- chapter select ---- */
  ui.buildChapters = function () {
    var grid = $('chapter-grid'), done = 0, a = ui.actions;
    grid.textContent = '';
    SB.CHAPTERS.forEach(function (ch) {
      var stars = SB.save.stars(ch.id), best = SB.save.best(ch.id);
      if (stars > 0) done++;
      var b = el('button', 'chapter-card'); b.type = 'button'; b.setAttribute('data-id', ch.id);
      b.style.setProperty('--accent', ch.palette.accent);
      b.style.setProperty('--sky1', ch.palette.stormTop);
      b.style.setProperty('--sky2', ch.palette.stormBot);
      var top = el('div', 'cc-top'), badge = el('span', 'cc-badge');
      badge.appendChild(icon(CH_ICON[ch.id]));
      top.appendChild(badge); top.appendChild(el('span', 'cc-num', 'Chapter ' + ch.n));
      top.appendChild(el('span', 'cc-subject', ch.subject));
      b.appendChild(top);
      b.appendChild(el('span', 'cc-name display', ch.name));
      b.appendChild(el('span', 'cc-tagline', ch.tagline));
      var foot = el('div', 'cc-foot'), st = el('span', 'cc-stars');
      for (var i = 0; i < 3; i++) st.appendChild(icon('star', 'ic-fill' + (i < stars ? ' on' : '')));
      foot.appendChild(st);
      foot.appendChild(el('span', 'cc-best', best ? 'Best score ' + best : 'Not played yet'));
      b.appendChild(foot);
      b.setAttribute('aria-label', 'Chapter ' + ch.n + ': ' + ch.name + '. ' + ch.subject + '. ' + ch.tagline + ' ' +
        (stars ? 'Stars earned: ' + stars + ' of 3. Best score ' + best + '.' : 'Not played yet.'));
      b.addEventListener('click', function () { SB.audio.unlock(); SB.audio.play('click'); a.openChapter(ch.id); });
      grid.appendChild(b);
    });
    var total = SB.save.totalStars(), ts = $('chapters-stars');
    ts.textContent = '';
    ts.appendChild(icon('star', 'ic-fill on'));
    ts.appendChild(el('span', null, total + ' of ' + (SB.CHAPTERS.length * 3) + ' stars'));
    ts.setAttribute('aria-label', 'Stars earned: ' + total + ' of ' + (SB.CHAPTERS.length * 3));
    $('btn-finale').hidden = done < SB.CHAPTERS.length;
  };
  ui.allDone = function () {
    for (var i = 0; i < SB.CHAPTERS.length; i++) if (!SB.save.stars(SB.CHAPTERS[i].id)) return false;
    return true;
  };

  /* ---- prepare: forecast and boost cards ---- */
  ui.buildPrepare = function (ch, chosen, bonus) {
    var a = ui.actions;
    ui.prep = { chapter: ch };
    $('prep-subject').textContent = 'Chapter ' + ch.n + ': ' + ch.subject + '. ' + ch.place;
    $('prep-h').textContent = ch.name;
    $('prep-story').textContent = ch.story;
    $('prep-goal').textContent = 'Goal: ' + ch.goal;

    var fc = $('prep-forecast'), forecastIds = {};
    fc.textContent = '';
    ch.forecast.forEach(function (f) {
      forecastIds[f.id] = true;
      var li = el('li', 'fc-item'), pips = el('span', 'pips');
      li.appendChild(icon(HAZ_ICON[f.id]));
      li.appendChild(el('span', 'fc-label', f.label));
      for (var i = 1; i <= 3; i++) pips.appendChild(el('i', i <= f.level ? 'on' : ''));
      pips.setAttribute('role', 'img'); pips.setAttribute('aria-label', 'Strength ' + f.level + ' of 3');
      li.appendChild(pips);
      fc.appendChild(li);
    });

    var bn = $('prep-bonus');
    if (bonus > 0) {
      bn.hidden = false;
      bn.textContent = 'Comeback bonus: +' + plural(bonus, 'heart', 'hearts') + '. The storm won last time, so you start stronger.';
    } else bn.hidden = true;

    var grid = $('card-grid');
    grid.textContent = '';
    ch.cards.forEach(function (c) {
      var matches = c.helps.some(function (h) { return forecastIds[h]; });
      var b = el('button', 'card' + (matches ? ' match' : '')); b.type = 'button'; b.setAttribute('data-id', c.id);
      b.setAttribute('aria-pressed', 'false');
      var head = el('span', 'card-head');
      var badge = el('span', 'card-badge'); badge.appendChild(icon(CARD_ICON[c.type]));
      head.appendChild(badge); head.appendChild(el('span', 'card-name', c.name));
      var tick = el('span', 'card-tick'); tick.appendChild(icon('check')); head.appendChild(tick);
      b.appendChild(head);
      b.appendChild(el('span', 'card-game', c.game));
      var real = el('span', 'card-real'); real.appendChild(el('b', null, 'In real life: ')); real.appendChild(document.createTextNode(c.real));
      b.appendChild(real);
      var helps = el('span', 'card-helps'), names = [];
      c.helps.forEach(function (h) {
        var tag = el('span', 'tag' + (forecastIds[h] ? ' hit' : ''));
        tag.appendChild(icon(HAZ_ICON[h])); tag.appendChild(el('span', null, SB.HAZARDS[h].label));
        helps.appendChild(tag); names.push(SB.HAZARDS[h].label);
      });
      b.appendChild(helps);
      b.setAttribute('aria-label', c.name + '. ' + c.game + ' In real life: ' + c.real + ' Helps with: ' + names.join(', ') + '.' + (matches ? ' Matches the forecast.' : ''));
      b.addEventListener('click', function () { SB.audio.unlock(); a.toggleCard(c.id); });
      grid.appendChild(b);
    });
    ui.refreshPrepare(chosen);
  };
  ui.refreshPrepare = function (chosen) {
    Array.prototype.forEach.call($('card-grid').children, function (b) {
      var on = chosen.indexOf(b.getAttribute('data-id')) >= 0;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('selected', on);
    });
    var n = chosen.length, c = $('prep-count');
    c.textContent = n === 3 ? 'Ready: 3 cards chosen' : 'Chosen: ' + n + ' of 3';
    c.classList.toggle('full', n === 3);
    c.classList.remove('shake');
    $('btn-start').disabled = n !== 3;
  };
  ui.prepNote = function (text) {
    var c = $('prep-count');
    c.textContent = text; c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
  };

  /* ---- in-run display ---- */
  ui.hud = function (on, w) {
    $('hud').hidden = !on;
    $('touch').hidden = !(on && ui.isTouch);
    ui.cache = {};
    clearTimeout(ui.timers.banner); clearTimeout(ui.timers.hint);
    $('hud-banner').hidden = true; $('hud-hint').hidden = true; $('hud-center').hidden = true;
    if (!on || !w) return;
    $('hud-chapter').textContent = w.chapter.name;
    var hp = $('hud-helpers'); hp.textContent = '';
    for (var i = 0; i < w.level.helperTotal; i++) hp.appendChild(icon('person'));
    $('hud-sparks-of').textContent = ' of ' + w.level.tokenTotal;
  };

  ui.updateHud = function (w) {
    var c = ui.cache, i;
    if (c.hearts !== w.hearts || c.max !== w.maxHearts) {
      var box = $('hud-hearts');
      if (c.hearts != null && w.hearts < c.hearts) {
        box.classList.remove('hurt'); void box.offsetWidth; box.classList.add('hurt');
      }
      box.textContent = '';
      for (i = 0; i < w.maxHearts; i++) box.appendChild(icon('heart', 'ic-fill heart ' + (i < w.hearts ? 'full' : 'empty')));
      box.setAttribute('aria-label', 'Hearts: ' + w.hearts + ' of ' + w.maxHearts);
      c.hearts = w.hearts; c.max = w.maxHearts;
    }
    if (c.shield !== w.shield) {
      var sb = $('hud-shield'); sb.textContent = '';
      for (i = 0; i < w.shield; i++) sb.appendChild(icon('shield', 'ic-fill'));
      sb.hidden = w.shield === 0;
      sb.setAttribute('aria-label', 'Shields: ' + w.shield);
      c.shield = w.shield;
    }
    if (c.grit !== w.grit) {
      var gb = $('hud-grit'); gb.textContent = '';
      for (i = 0; i < 3; i++) gb.appendChild(el('i', i < w.grit ? 'on' : ''));
      gb.setAttribute('aria-label', 'Growth: ' + w.grit + ' of 3. At 3, you heal a heart.');
      c.grit = w.grit;
    }
    if (c.tokens !== w.stats.tokens) { $('hud-sparks-n').textContent = w.stats.tokens; c.tokens = w.stats.tokens; }
    if (c.helpers !== w.stats.helpers) {
      var kids = $('hud-helpers').children;
      for (i = 0; i < kids.length; i++) kids[i].setAttribute('class', 'ic' + (i < w.stats.helpers ? ' on' : ''));
      $('hud-helpers').setAttribute('aria-label', w.chapter.helper.many.charAt(0).toUpperCase() + w.chapter.helper.many.slice(1) +
        ' helped: ' + w.stats.helpers + ' of ' + w.level.helperTotal);
      c.helpers = w.stats.helpers;
    }
    var pct = Math.round(w.progress() * 100);
    if (c.pct !== pct) {
      $('hud-fill').style.width = pct + '%'; $('hud-bo').style.left = pct + '%';
      $('hud-progress').setAttribute('aria-valuenow', String(pct));
      c.pct = pct;
    }
    var ready = w.state === 'ready';
    if (c.ready !== ready) {
      c.ready = ready;
      if (ready) ui.center(w.chapter.name, w.chapter.goal); else $('hud-center').hidden = true;
    }
  };

  ui.banner = function (kind, text, secs) {
    var b = $('hud-banner');
    b.textContent = '';
    b.appendChild(icon(kind === 'flood' ? 'flood' : kind === 'wind' ? 'wind' : 'warn'));
    b.appendChild(el('span', null, text));
    b.className = 'banner ' + kind; b.hidden = false;
    clearTimeout(ui.timers.banner);
    ui.timers.banner = setTimeout(function () { b.hidden = true; }, Math.max(1200, secs * 1000));
  };
  ui.hint = function (text, secs) {
    var h = $('hud-hint');
    h.textContent = text; h.hidden = false;
    h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop');
    clearTimeout(ui.timers.hint);
    ui.timers.hint = setTimeout(function () { h.hidden = true; }, (secs || 5) * 1000);
  };
  ui.center = function (title, sub) {
    var c = $('hud-center');
    c.textContent = '';
    c.appendChild(el('span', 'cm-title display', title));
    if (sub) c.appendChild(el('span', 'cm-sub', sub));
    c.hidden = false;
  };

  ui.announce = function (text) {
    var now = Date.now(), live = $('sr-live');
    if (text === ui.lastAnnounce && now - ui.announceAt < 1500) return;
    ui.lastAnnounce = text; ui.announceAt = now;
    live.textContent = '';
    setTimeout(function () { live.textContent = text; }, 40);
  };

  /* ---- results ---- */
  ui.stopScore = function () { clearInterval(ui.timers.score); };

  ui.buildResult = function (ch, w, r, o) {
    var won = r.won;
    $('res-chapter').textContent = 'Chapter ' + ch.n + ': ' + ch.name;
    $('res-h').textContent = won ? ch.outcomeWin : 'The storm won this round.';
    $('res-sub').textContent = won
      ? (r.stars === 3 ? 'A strong comeback. You helped everyone and kept your hearts up.'
        : r.stars === 2 ? 'Nice work. Help more of the ' + ch.helper.many + ' and collect more sparks for a third star.'
        : 'You made it to the sunrise. Try again to help more and collect more sparks.')
      : 'Resilience means getting back up. You earn a comeback bonus of +' + plural(o.bonusNext, 'heart', 'hearts') + ' for your next try.';

    var st = $('res-stars'); st.textContent = '';
    for (var i = 0; i < 3; i++) {
      var s = icon('star', 'ic-fill star' + (won && i < r.stars ? ' on' : ''));
      s.style.setProperty('--d', (0.25 + i * 0.28) + 's');
      st.appendChild(s);
    }
    st.setAttribute('aria-label', won ? 'Stars earned: ' + r.stars + ' of 3' : 'No stars this time');

    var rows = $('res-rows'); rows.textContent = '';
    function row(label, value) {
      var li = el('li'); li.appendChild(el('span', 'rl', label)); li.appendChild(el('span', 'rv', value)); rows.appendChild(li);
    }
    if (!won) row('Distance to the sunrise', Math.round(w.progress() * 100) + ' percent');
    row('Sparks collected', r.tokens + ' of ' + r.tokensTotal);
    row(ch.helper.many.charAt(0).toUpperCase() + ch.helper.many.slice(1) + ' helped', r.helpers + ' of ' + r.helpersTotal);
    if (won) row('Hearts left', r.hearts + ' of ' + r.maxHearts);
    row(ch.enemy.name + 's turned into growth', String(r.stomps));
    row('Times you bounced back', String(r.falls));

    var box = $('res-scorebox'), num = $('res-score');
    ui.stopScore();
    if (won) {
      box.hidden = false;
      var target = r.score, start = performance.now(), dur = SB.motionReduced() ? 0 : 900;
      if (dur === 0) num.textContent = String(target);
      else {
        num.textContent = '0';
        ui.timers.score = setInterval(function () {
          var k = Math.min(1, (performance.now() - start) / dur);
          num.textContent = String(Math.round(target * U.smooth(k)));
          if (k >= 1) ui.stopScore();
        }, 30);
      }
    } else box.hidden = true;

    var list = $('res-cards'); list.textContent = '';
    o.cards.forEach(function (id) {
      var card = null; ch.cards.forEach(function (c) { if (c.id === id) card = c; });
      if (!card) return;
      var li = el('li'), badge = el('span', 'card-badge');
      badge.appendChild(icon(CARD_ICON[card.type]));
      var txt = el('span', 'cr-text');
      txt.appendChild(el('b', null, card.name));
      txt.appendChild(document.createTextNode(' ' + SB.cardReport(card, w)));
      li.appendChild(badge); li.appendChild(txt); list.appendChild(li);
    });
    $('res-fact').textContent = ch.facts[Math.floor(Math.random() * ch.facts.length)];

    var next = $('res-next'), again = $('res-again');
    if (won) {
      next.textContent = o.nextName ? 'Next: ' + o.nextName : (o.allDone ? 'See your impact' : 'Back to chapters');
      again.hidden = false; $('res-again-t').textContent = 'Play again';
    } else {
      next.textContent = 'Try again';
      again.hidden = true;
    }
  };

  ui.buildFinale = function () {
    var F = SB.FINALE;
    $('fin-h').textContent = F.title;
    $('fin-text').textContent = F.text;
    var total = SB.save.totalStars(), fs = $('fin-stars');
    fs.textContent = '';
    fs.appendChild(icon('star', 'ic-fill on'));
    fs.appendChild(el('span', null, total + ' of ' + (SB.CHAPTERS.length * 3) + ' stars earned'));
    var steps = $('fin-steps'); steps.textContent = '';
    F.nextSteps.forEach(function (t) {
      var li = el('li'); li.appendChild(icon('check')); li.appendChild(el('span', null, t)); steps.appendChild(li);
    });
  };
})();
