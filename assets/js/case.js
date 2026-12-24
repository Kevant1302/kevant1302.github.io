/* Kevlops case studies: theme toggle plus the interactive demos.
   Each demo only starts if its markup is on the page. No dependencies. */
(function () {
  'use strict';
  var KEV = window.KEV || {};
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduce.matches ? Math.min(ms, 250) : ms); }); }
  function say(el, msg) { if (!el) return; el.textContent = ''; setTimeout(function () { el.textContent = msg; }, 40); }

  /* ---------- theme ---------- */
  var toggle = $('#theme-toggle');
  function themeUI() {
    if (!toggle) return;
    var dark = document.documentElement.dataset.theme === 'dark';
    toggle.setAttribute('aria-pressed', String(dark));
    toggle.setAttribute('aria-label', 'Switch to ' + (dark ? 'day' : 'night') + ' theme');
  }
  KEV.onThemeChange = themeUI;
  themeUI();
  if (toggle && KEV.setThemeMode) toggle.addEventListener('click', function () {
    KEV.setThemeMode(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  });

  /* ---------- tabs (portal gallery): roving focus, arrow keys ---------- */
  $$('[data-tabs]').forEach(function (root) {
    var tabs = $$('[role="tab"]', root);
    var img = $('[data-tab-img]', root), src = $('[data-tab-src]', root), cap = $('[data-tab-cap]', root), url = $('[data-tab-url]', root);
    function select(i, focus) {
      tabs.forEach(function (t, j) { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; });
      var t = tabs[i], base = t.dataset.img;
      src.srcset = base + '-mobile.webp';
      img.srcset = base + '-720.webp 720w, ' + base + '-1200.webp 1200w';
      img.src = base + '-1200.webp';
      img.alt = t.dataset.alt;
      cap.innerHTML = t.dataset.cap;
      if (url) url.textContent = t.dataset.url;
      if (focus) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        var n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (e.key === 'Home') { e.preventDefault(); select(0, true); }
        else if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
        else if (n) { e.preventDefault(); select((i + n + tabs.length) % tabs.length, true); }
      });
    });
    // warm the cache for the other screens once the page is idle
    var idle = window.requestIdleCallback || function (f) { setTimeout(f, 1500); };
    idle(function () {
      var mobile = window.matchMedia('(max-width:700px)').matches;
      tabs.forEach(function (t) { var i = new Image(); i.src = t.dataset.img + (mobile ? '-mobile.webp' : '-1200.webp'); });
    });
  });

  /* ---------- TrueCare: blue-green release console ---------- */
  (function () {
    var root = $('#release'); if (!root) return;
    var runBtn = $('[data-run]', root), failBtn = $('[data-fail]', root);
    var fill = $('.fill', root), log = $('.log', root), live = $('[data-live]', root), stateEl = $('[data-state]', root);
    var envs = { blue: $('[data-env="blue"]', root), green: $('[data-env="green"]', root) };
    var gates = $$('.gate', root);
    var STEPS = [10, 30, 60, 100];
    var liveColor = 'blue', running = false, failArmed = false, runId = 0;

    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    function setEnv(color, role, share, on) {
      var el = envs[color];
      $('.role', el).textContent = role;
      $('.share', el).textContent = share + '%';
      el.classList.toggle('on', !!on);
    }
    function setShare(newColor, pct) {
      var old = newColor === 'blue' ? 'green' : 'blue';
      $('.share', envs[newColor]).textContent = pct + '%';
      $('.share', envs[old]).textContent = (100 - pct) + '%';
      fill.style.width = pct + '%';
      fill.classList.toggle('flip', newColor === 'blue');
    }
    function line(text, cls) {
      var li = document.createElement('li'); li.textContent = '\u203A ' + text; if (cls) li.className = cls;
      log.appendChild(li);
      while (log.children.length > 6) log.removeChild(log.firstChild);
    }
    function gate(i, state) {
      var g = gates[i]; g.className = 'gate ' + (state || '');
      $('span', g).textContent = state === 'passed' ? 'passed' : state === 'checking' ? 'checking' : state === 'failed' ? 'failed' : 'waiting';
    }
    function buttons() {
      runBtn.disabled = running;
      failBtn.textContent = running ? 'Fail the next health check' : 'Run a release that fails';
      stateEl.textContent = running ? 'releasing' : 'idle';
      stateEl.className = 'pill' + (running ? '' : ' ok');
    }
    function reset(newColor) {
      gates.forEach(function (_, i) { gate(i, ''); });
      fill.classList.remove('rollback'); fill.style.width = '0%';
      setEnv(liveColor, 'Live revision, serving users', 100, false);
      setEnv(newColor, 'Idle', 0, false);
      fill.classList.toggle('flip', newColor === 'blue');
    }
    async function run(withFailure) {
      if (running) return;
      var id = ++runId, newColor = liveColor === 'blue' ? 'green' : 'blue';
      running = true; failArmed = !!withFailure; buttons(); log.innerHTML = '';
      reset(newColor);
      say(live, 'Release started. Deploying the new revision to ' + newColor + '.');
      line('docker build and push  ok'); await wait(700); if (id !== runId) return;
      setEnv(newColor, 'New revision starting', 0, true);
      line(newColor + ' revision started  /health 200'); await wait(800); if (id !== runId) return;
      setEnv(newColor, 'New revision, health check passing', 0, true);
      for (var i = 0; i < STEPS.length; i++) {
        var pct = STEPS[i];
        setShare(newColor, pct); gate(i, 'checking');
        line(pct + '% traffic to ' + newColor + '  checking \u2026', 'warnc');
        await wait(1100); if (id !== runId) return;
        log.removeChild(log.lastChild);
        if (failArmed) {
          gate(i, 'failed');
          line(pct + '% traffic to ' + newColor + '  /health 503  failed', 'fail');
          fill.classList.add('rollback');
          await wait(500); if (id !== runId) return;
          setShare(newColor, 0);
          setEnv(newColor, 'Failed revision, no traffic', 0, false);
          setEnv(liveColor, 'Live revision, serving users', 100, false);
          line('rolled back: 100% traffic to ' + liveColor, 'fail');
          say(live, 'Health check failed at ' + pct + ' percent. All traffic rolled back to ' + liveColor + '.');
          running = false; failArmed = false; buttons(); return;
        }
        gate(i, 'passed');
        line(pct + '% traffic to ' + newColor + '  passed', 'mint');
        say(live, pct + ' percent of traffic on ' + newColor + '. Health check passed.');
      }
      setEnv(newColor, 'Live revision, serving users', 100, true);
      setEnv(liveColor, 'Previous revision, kept for rollback', 0, false);
      line(cap(newColor) + ' is live. ' + cap(liveColor) + ' kept for rollback.', 'mint');
      say(live, 'Release complete. ' + cap(newColor) + ' is now live.');
      liveColor = newColor; running = false; buttons();
    }
    runBtn.addEventListener('click', function () { run(false); });
    failBtn.addEventListener('click', function () {
      if (running) { failArmed = true; say(live, 'The next health check will fail.'); failBtn.textContent = 'Failure armed'; }
      else run(true);
    });
    buttons();
  })();

  /* ---------- TrueCare: sign-in to portal role flow ---------- */
  (function () {
    var root = $('#roles'); if (!root) return;
    var chips = $$('[role="radio"]', root), steps = $$('.flow li', root), route = $('[data-route]', root), live = $('[data-live]', root);
    var dest = $('[data-dest]', root), destNote = $('[data-dest-note]', root), mfa = $('[data-mfa]', root);
    var PORTAL = { admin: 'Admin', patient: 'Patient' }; // every other role goes to the Staff portal (truecare-frontend js/api.js)
    var timers = [];
    function pick(i, focus) {
      chips.forEach(function (c, j) { c.setAttribute('aria-checked', String(i === j)); c.tabIndex = i === j ? 0 : -1; });
      var c = chips[i], role = c.dataset.role, label = c.textContent.trim().toLowerCase(), portal = PORTAL[role] || 'Staff';
      if (focus) c.focus();
      dest.textContent = portal + ' portal';
      destNote.textContent = 'where ' + (role === 'patient' ? 'patients' : role === 'admin' ? 'admins' : label + 's') + ' land';
      mfa.textContent = role === 'patient' ? 'email OTP, if the account turns it on' : 'email OTP, staff and admins can turn it on';
      route.innerHTML = 'Token role claim <code>' + esc(role) + '</code> \u2192 ' + (portal === 'Staff' ? 'staff endpoints allowed' : portal.toLowerCase() + ' endpoints allowed') + ' \u2192 <strong>' + portal + ' portal</strong>';
      timers.forEach(clearTimeout); timers = [];
      steps.forEach(function (s) { s.classList.remove('lit', 'dest'); });
      steps.forEach(function (s, k) {
        timers.push(setTimeout(function () { s.classList.add(k === steps.length - 1 ? 'dest' : 'lit'); }, reduce.matches ? 0 : 160 * k));
      });
      say(live, c.textContent.trim() + ': sign in, optional MFA, tokens, role check, then the ' + portal + ' portal.');
    }
    chips.forEach(function (c, i) {
      c.addEventListener('click', function () { pick(i); });
      c.addEventListener('keydown', function (e) {
        var n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (n) { e.preventDefault(); pick((i + n + chips.length) % chips.length, true); }
      });
    });
    pick(Math.max(0, chips.findIndex(function (c) { return c.dataset.role === 'nurse'; })));
  })();

  /* ---------- BeyondClassroom: profile playground (runs in the browser, sample projects) ---------- */
  (function () {
    var root = $('#playground'); if (!root) return;
    var skillBtns = $$('[data-skills] button', root), interestBtns = $$('[data-interest] button', root);
    var hours = $('#play-hours', root), hoursOut = $('[data-hours-out]', root), list = $('.pg-rank', root), live = $('[data-live]', root);
    var PROJECTS = [
      { t: 'Transit data dashboard', s: ['Python', 'SQL', 'Data viz'], i: 'Civic tech', h: 8 },
      { t: 'Food bank volunteer app', s: ['React', 'SQL', 'Node'], i: 'Civic tech', h: 8 },
      { t: 'Clinic wait-time tracker', s: ['Python', 'SQL', 'UX research'], i: 'Health', h: 10 },
      { t: 'Open-source docs search', s: ['React', 'Node'], i: 'Education', h: 6 },
      { t: 'Campus events app', s: ['React', 'UX research'], i: 'Education', h: 5 },
      { t: 'Recipe nutrition API', s: ['Python', 'Node'], i: 'Health', h: 12 }
    ];
    var DEFAULTS = { skills: ['Python', 'SQL', 'React'], interest: 'Civic tech', hours: 8 };
    function joinWords(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
    function state() {
      return {
        skills: skillBtns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }).map(function (b) { return b.textContent; }),
        interest: (interestBtns.filter(function (b) { return b.getAttribute('aria-checked') === 'true'; })[0] || {}).textContent,
        hours: +hours.value
      };
    }
    // 70 points for skills the project needs, 20 for a shared interest, 10 for having the hours.
    function score(p, st) {
      var have = p.s.filter(function (x) { return st.skills.indexOf(x) > -1; }), miss = p.s.filter(function (x) { return st.skills.indexOf(x) < 0; });
      var pts = 70 * have.length / p.s.length + (p.i === st.interest ? 20 : 0) + 10 * Math.min(1, st.hours / p.h);
      var why = [];
      why.push(have.length ? 'Uses your ' + joinWords(have) : 'None of your skills yet');
      if (miss.length) why.push('needs ' + joinWords(miss));
      why.push(p.i === st.interest ? p.i.toLowerCase() + ', like you' : p.i.toLowerCase());
      why.push(st.hours >= p.h ? 'fits your ' + st.hours + ' h' : 'asks for ' + p.h + ' h, you have ' + st.hours);
      return { p: p, n: Math.round(pts), why: why.join(', ') + '.' };
    }
    var rows = {};
    PROJECTS.forEach(function (p) {
      var li = document.createElement('li');
      li.innerHTML = '<span class="pos"></span><b>' + esc(p.t) + '</b><span class="sc"></span><small></small><span class="bar" aria-hidden="true"><i></i></span>';
      rows[p.t] = li; list.appendChild(li);
    });
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function render(announce) {
      var st = state();
      hoursOut.textContent = st.hours + ' h';
      var ranked = PROJECTS.map(function (p) { return score(p, st); }).sort(function (a, b) { return b.n - a.n || a.p.t.localeCompare(b.p.t); });
      var before = {};
      if (!calm) ranked.forEach(function (r) { before[r.p.t] = rows[r.p.t].getBoundingClientRect().top; });
      ranked.forEach(function (r, i) {
        var li = rows[r.p.t];
        li.className = i < 3 ? 'top' : (r.n < 40 ? 'low' : '');
        $('.pos', li).textContent = String(i + 1);
        $('.sc', li).textContent = r.n + '%';
        $('small', li).textContent = r.why;
        $('.bar i', li).style.transform = 'scaleX(' + (r.n / 100) + ')';
        list.appendChild(li);
      });
      if (!calm) ranked.forEach(function (r) {   // slide rows to their new place
        var li = rows[r.p.t], dy = before[r.p.t] - li.getBoundingClientRect().top;
        if (!dy) return;
        li.style.transition = 'none'; li.style.transform = 'translateY(' + dy + 'px)';
        requestAnimationFrame(function () { li.style.transition = 'transform .35s cubic-bezier(.2,.8,.2,1),border-color .3s ease,opacity .3s ease'; li.style.transform = ''; });
      });
      if (announce) say(live, 'Top match: ' + ranked[0].p.t + ', ' + ranked[0].n + ' percent. Then ' + ranked[1].p.t + ' and ' + ranked[2].p.t + '.');
      root.__pg = ranked;
    }
    skillBtns.forEach(function (b) {
      b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); render(true); });
    });
    function pickInterest(b, focus) {
      interestBtns.forEach(function (o) { o.setAttribute('aria-checked', String(o === b)); o.tabIndex = o === b ? 0 : -1; });
      if (focus) b.focus();
      render(true);
    }
    interestBtns.forEach(function (b, i) {
      b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
      b.addEventListener('click', function () { pickInterest(b); });
      b.addEventListener('keydown', function (e) {
        var n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (n) { e.preventDefault(); pickInterest(interestBtns[(i + n + interestBtns.length) % interestBtns.length], true); }
      });
    });
    hours.addEventListener('input', function () { render(false); });
    hours.addEventListener('change', function () { render(true); });
    $('[data-reset]', root).addEventListener('click', function () {
      skillBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(DEFAULTS.skills.indexOf(b.textContent) > -1)); });
      interestBtns.forEach(function (b) { b.setAttribute('aria-checked', String(b.textContent === DEFAULTS.interest)); b.tabIndex = b.textContent === DEFAULTS.interest ? 0 : -1; });
      hours.value = DEFAULTS.hours; render(true);
    });
    render(false);
  })();

  /* ---------- BeyondClassroom: step-through matching pipeline ---------- */
  (function () {
    var root = $('#pipeline'); if (!root) return;
    var stepBtns = $$('.stepper button', root), back = $('[data-back]', root), next = $('[data-next]', root);
    var cols = { profile: $('[data-col="profile"]', root), search: $('[data-col="search"]', root), explain: $('[data-col="explain"]', root) };
    var vec = $('.vec', root), hitsEl = $('.hits', root), matchesEl = $('.matches', root), live = $('[data-live]', root), desc = $('[data-desc]', root);
    var HITS = [['Transit data dashboard', 0.91], ['Open-source docs search', 0.87], ['Food bank volunteer app', 0.84], ['Game mod tooling', 0.52], ['iOS fitness tracker', 0.41]];
    var MATCHES = [
      ['Transit data dashboard', 92, 'Uses your Python and SQL on open city data.', 'You listed Python and SQL, and civic tech as an interest. This project cleans open transit data and serves it through an API, so most of the work is in skills you already have.'],
      ['Open-source docs search', 88, 'A React front end on a search API.', 'Your React experience fits the front end, and the project is open source, which you said you wanted. The search backend is a good stretch goal.'],
      ['Food bank volunteer app', 81, 'Fits 8 hours a week, civic focus.', 'The maintainers ask for about a day a week, which matches your 8 hours, and it is a civic project. You would start on SQL reports before the React screens.']
    ];
    var DESCS = [
      'Step 1. The student fills in a profile: skills, interests and weekly hours.',
      'Step 2. The profile text is turned into an embedding, a list of numbers that captures its meaning.',
      'Step 3. Pinecone compares that embedding with every project and returns the closest ones.',
      'Step 4. Claude reads the profile and the closest projects, ranks the top three and explains each one. Select a match to read its explanation.'
    ];
    var step = 0;
    hitsEl.innerHTML = HITS.map(function (h, i) {
      return '<li class="' + (i > 2 ? 'low' : '') + '"><span>' + esc(h[0]) + '</span><span class="score">' + h[1].toFixed(2) + '</span><span class="bar" aria-hidden="true"><i data-w="' + Math.round(h[1] * 100) + '"></i></span></li>';
    }).join('');
    var C = 2 * Math.PI * 22;
    matchesEl.innerHTML = MATCHES.map(function (m, i) {
      return '<li><button type="button" class="match" aria-expanded="false" aria-controls="why-' + i + '">' +
        '<span class="ring" aria-hidden="true"><svg viewBox="0 0 52 52"><circle class="bg" cx="26" cy="26" r="22"/><circle class="fg" cx="26" cy="26" r="22" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-p="' + m[1] + '"/></svg><span>' + m[1] + '</span></span>' +
        '<span><b>' + esc(m[0]) + '</b><small>' + esc(m[2]) + '</small><span class="sr-only">Sample match score ' + m[1] + ' out of 100.</span></span>' +
        '<span class="why" id="why-' + i + '">' + esc(m[3]) + '</span></button></li>';
    }).join('');
    $$('.match', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var open = b.getAttribute('aria-expanded') === 'true';
        $$('.match', root).forEach(function (o) { o.setAttribute('aria-expanded', 'false'); });
        b.setAttribute('aria-expanded', String(!open));
      });
    });
    function render() {
      stepBtns.forEach(function (b, i) {
        if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
        b.classList.toggle('done', i < step);
      });
      cols.profile.classList.toggle('on', step <= 1);
      vec.hidden = step < 1;
      cols.search.classList.toggle('on', step === 2);
      cols.search.classList.toggle('dim', step < 2);
      cols.explain.classList.toggle('on', step === 3);
      cols.explain.classList.toggle('dim', step < 3);
      $('.waiting', cols.search).hidden = step >= 2; hitsEl.hidden = step < 2;
      $('.waiting', cols.explain).hidden = step >= 3; matchesEl.hidden = step < 3;
      $$('.bar i', hitsEl).forEach(function (i) { i.style.width = step >= 2 ? i.dataset.w + '%' : '0'; });
      $$('.fg', matchesEl).forEach(function (c) { c.style.strokeDashoffset = step >= 3 ? (C * (1 - c.dataset.p / 100)).toFixed(1) : C.toFixed(1); });
      back.disabled = step === 0;
      next.textContent = step === 3 ? 'Start again' : 'Next step';
      desc.textContent = DESCS[step];
      say(live, DESCS[step]);
    }
    stepBtns.forEach(function (b, i) { b.addEventListener('click', function () { step = i; render(); }); });
    back.addEventListener('click', function () { if (step > 0) { step--; render(); } });
    next.addEventListener('click', function () { step = step === 3 ? 0 : step + 1; render(); });
    render();
  })();

  /* ---------- Oceanarium: booking-to-guide assignment ---------- */
  (function () {
    var root = $('#assign'); if (!root) return;
    var sendBtn = $('[data-send]', root), resetBtn = $('[data-reset]', root), overBtn = $('[data-override]', root), sel = $('#override-guide', root);
    var bookingEl = $('[data-booking]', root), checksBody = $('.checks tbody', root), verdict = $('.verdict', root), calBody = $('.cal tbody', root), live = $('[data-live]', root);
    var GUIDES = [
      { name: 'Guide A', spec: ['sharks', 'reef'], lang: ['Portuguese', 'English', 'Spanish'] },
      { name: 'Guide B', spec: ['sharks'], lang: ['English'] },
      { name: 'Guide C', spec: ['reef', 'penguins'], lang: ['Portuguese', 'English'] },
      { name: 'Guide D', spec: ['penguins', 'sharks'], lang: ['Portuguese', 'Spanish'] }
    ];
    var BOOKINGS = [
      { tour: 'Shark tunnel', spec: 'sharks', time: 10, lang: 'Portuguese', group: 14 },
      { tour: 'Reef walk', spec: 'reef', time: 12, lang: 'English', group: 9 },
      { tour: 'Penguin talk', spec: 'penguins', time: 10, lang: 'Spanish', group: 22 },
      { tour: 'Shark tunnel', spec: 'sharks', time: 10, lang: 'English', group: 18 },
      { tour: 'Reef walk', spec: 'reef', time: 10, lang: 'Portuguese', group: 6 },
      { tour: 'Penguin talk', spec: 'penguins', time: 11, lang: 'French', group: 12 }
    ];
    var HOURS = [9, 10, 11, 12, 13];
    var idx, sched, last;
    function fmt(h) { return (h < 10 ? '0' : '') + h + ':00'; }
    function free(g, t) { return !sched[g.name][t]; }
    function drawCal() {
      calBody.innerHTML = HOURS.map(function (h) {
        return '<tr><th scope="row">' + fmt(h) + '</th>' + GUIDES.map(function (g) {
          var s = sched[g.name][h];
          if (!s) return '<td><span class="sr-only">free</span></td>';
          var cls = 'busy' + (s.override ? ' ovr' : '') + (last && last.slot === s ? ' new' : '');
          return '<td class="' + cls + '">' + esc(s.tour) + (s.override ? ' (override)' : '') + '</td>';
        }).join('') + '</tr>';
      }).join('');
    }
    function showBooking(b) {
      bookingEl.innerHTML = b ? [['Tour', b.tour], ['When', 'Saturday, ' + fmt(b.time)], ['Language', b.lang], ['Group', b.group + ' visitors']].map(function (kv) {
        return '<div><span>' + kv[0] + '</span><b>' + esc(kv[1]) + '</b></div>';
      }).join('') : '<p class="muted">No booking yet. Send one to start.</p>';
    }
    function yn(ok) { return ok ? '<td class="y">yes</td>' : '<td class="n">no</td>'; }
    function evaluate(b) {
      var rows = GUIDES.map(function (g) {
        var r = { g: g, spec: g.spec.indexOf(b.spec) > -1, lang: g.lang.indexOf(b.lang) > -1, free: free(g, b.time) };
        r.ok = r.spec && r.lang && r.free; r.load = Object.keys(sched[g.name]).length; return r;
      });
      var ok = rows.filter(function (r) { return r.ok; }).sort(function (a, c) { return a.load - c.load || a.g.name.localeCompare(c.g.name); });
      return { rows: rows, pick: ok[0] || null };
    }
    function drawChecks(res) {
      checksBody.innerHTML = res ? res.rows.map(function (r) {
        return '<tr class="' + (res.pick && res.pick.g === r.g ? 'pick' : '') + '"><td>' + esc(r.g.name) + '</td>' + yn(r.spec) + yn(r.lang) + yn(r.free) + '</tr>';
      }).join('') : GUIDES.map(function (g) { return '<tr><td>' + esc(g.name) + '</td><td class="muted">\u2013</td><td class="muted">\u2013</td><td class="muted">\u2013</td></tr>'; }).join('');
    }
    function reset() {
      idx = 0; last = null; sched = {}; GUIDES.forEach(function (g) { sched[g.name] = {}; });
      showBooking(null); drawChecks(null); drawCal(); verdict.textContent = ''; verdict.className = 'verdict';
      sendBtn.disabled = false; sendBtn.textContent = 'Send a booking'; overBtn.disabled = true; sel.disabled = true;
    }
    function send() {
      if (idx >= BOOKINGS.length) return;
      var b = BOOKINGS[idx++], res = evaluate(b);
      showBooking(b); drawChecks(res);
      last = { booking: b, guide: null, slot: null };
      if (res.pick) {
        var slot = { tour: b.tour }; sched[res.pick.g.name][b.time] = slot; last.guide = res.pick.g.name; last.slot = slot;
        verdict.className = 'verdict'; var q = res.rows.filter(function (r) { return r.ok; }).sort(function (a, c) { return a.load - c.load; });
        verdict.textContent = 'Assigned: ' + res.pick.g.name + (q.length > 1 ? (q[0].load < q[1].load ? ' (' + q.length + ' qualified, fewest tours today)' : ' (' + q.length + ' qualified, tie goes alphabetically)') : '');
        say(live, b.tour + ' at ' + fmt(b.time) + ' in ' + b.lang + ' assigned to ' + res.pick.g.name + '.');
      } else {
        verdict.className = 'verdict flag'; verdict.textContent = 'No guide matches every rule. Flagged for an admin.';
        say(live, 'No guide matches. The booking is flagged for an admin to assign.');
      }
      drawCal();
      overBtn.disabled = false; sel.disabled = false;
      if (idx >= BOOKINGS.length) { sendBtn.disabled = true; sendBtn.textContent = 'All sample bookings sent'; }
    }
    function override() {
      if (!last) return;
      var g = GUIDES.filter(function (x) { return x.name === sel.value; })[0], b = last.booking;
      if (!g) return;
      if (sched[g.name][b.time] && sched[g.name][b.time] !== last.slot) { verdict.className = 'verdict flag'; verdict.textContent = g.name + ' already has a tour at ' + fmt(b.time) + '. Pick someone else.'; say(live, verdict.textContent); return; }
      if (last.guide) delete sched[last.guide][b.time];
      var slot = { tour: b.tour, override: true }; sched[g.name][b.time] = slot; last.guide = g.name; last.slot = slot;
      var gaps = [];
      if (g.spec.indexOf(b.spec) < 0) gaps.push('isn\u2019t trained for this tour');
      if (g.lang.indexOf(b.lang) < 0) gaps.push('doesn\u2019t speak ' + b.lang);
      verdict.className = 'verdict' + (gaps.length ? ' flag' : '');
      verdict.textContent = 'Admin override: ' + g.name + ' assigned' + (gaps.length ? '. Note: ' + g.name + ' ' + gaps.join(' and ') + '.' : '.');
      drawCal(); say(live, verdict.textContent);
    }
    sel.innerHTML = GUIDES.map(function (g) { return '<option>' + g.name + '</option>'; }).join('');
    sendBtn.addEventListener('click', send); resetBtn.addEventListener('click', reset); overBtn.addEventListener('click', override);
    reset();
  })();

  /* ---------- Expense splitter: the real calculation, in cents ---------- */
  (function () {
    var root = $('#splitter'); if (!root) return;
    var peopleEl = $('.people', root), expEl = $('.expenses', root), balEl = $('.balances', root), setEl = $('.settle', root);
    var totalEl = $('[data-total]', root), payer = $('#exp-payer', root), errP = $('[data-err-person]', root), errE = $('[data-err-exp]', root), live = $('[data-live]', root);
    var people = ['Person A', 'Person B', 'Person C'];
    var expenses = [{ d: 'Groceries', p: 'Person A', c: 9630 }, { d: 'Internet', p: 'Person B', c: 6000 }, { d: 'Cleaning supplies', p: 'Person C', c: 2445 }];
    // avatar letter: "Person B" shows B, "Dev" shows D
    function initial(n) { var w = n.trim().split(/\s+/); return (w.length > 1 ? w[w.length - 1] : w[0]).charAt(0).toUpperCase(); }
    function money(c) { return '$' + (Math.abs(c) / 100).toFixed(2); }
    function balances() {
      var total = expenses.reduce(function (s, e) { return s + e.c; }, 0), n = people.length, bal = {};
      people.forEach(function (p) { bal[p] = 0; });
      expenses.forEach(function (e) { if (bal[e.p] != null) bal[e.p] += e.c; });
      // equal shares in cents; leftover cents go to the first people so the total still balances
      var base = Math.floor(total / n), extra = total - base * n;
      people.forEach(function (p, i) { bal[p] -= base + (i < extra ? 1 : 0); });
      return { total: total, bal: bal, share: n ? total / n : 0 };
    }
    function settle(bal) {
      var cred = [], debt = [], out = [];
      Object.keys(bal).forEach(function (p) { if (bal[p] > 0) cred.push([p, bal[p]]); else if (bal[p] < 0) debt.push([p, -bal[p]]); });
      // greedy: largest debtor pays largest creditor; gives at most n-1 payments
      while (cred.length && debt.length) {
        cred.sort(function (a, b) { return b[1] - a[1]; }); debt.sort(function (a, b) { return b[1] - a[1]; });
        var c = cred[0], d = debt[0], amt = Math.min(c[1], d[1]);
        out.push({ from: d[0], to: c[0], c: amt });
        c[1] -= amt; d[1] -= amt;
        if (!c[1]) cred.shift(); if (!d[1]) debt.shift();
      }
      return out;
    }
    function render(msg) {
      var paid = {}; expenses.forEach(function (e) { paid[e.p] = true; });
      peopleEl.innerHTML = people.map(function (p) {
        return '<li class="person">' + esc(p) + '<button type="button" data-rm-person="' + esc(p) + '" aria-label="Remove ' + esc(p) + '"' + (paid[p] || people.length <= 2 ? ' disabled' : '') + '>\u00D7</button></li>';
      }).join('');
      var keep = payer.value;
      payer.innerHTML = people.map(function (p) { return '<option>' + esc(p) + '</option>'; }).join('');
      if (people.indexOf(keep) > -1) payer.value = keep;
      expEl.innerHTML = expenses.length ? expenses.map(function (e, i) {
        return '<li><span>' + esc(e.d) + '<small>' + esc(e.p) + ' paid</small></span><span class="amt">' + money(e.c) + '</span><button type="button" data-rm-exp="' + i + '" aria-label="Remove ' + esc(e.d) + ', ' + money(e.c) + '">\u00D7</button></li>';
      }).join('') : '<li class="empty">No expenses yet. Add one above.</li>';
      var b = balances();
      totalEl.textContent = expenses.length ? 'Total ' + money(b.total) + ', split ' + people.length + ' ways = ' + money(Math.round(b.share)) + ' each' : 'Add an expense to see the split.';
      balEl.innerHTML = people.map(function (p) {
        var v = b.bal[p], cls = v > 0 ? 'pos' : v < 0 ? 'neg' : 'zero';
        return '<li><span>' + esc(p) + '</span><span class="' + cls + '">' + (v > 0 ? 'gets back ' : v < 0 ? 'owes ' : 'settled ') + (v ? money(v) : '') + '</span></li>';
      }).join('');
      var tx = settle(b.bal);
      setEl.innerHTML = tx.length ? tx.map(function (t) {
        return '<li><span class="av" aria-hidden="true">' + esc(initial(t.from)) + '</span><span class="arrow" aria-hidden="true"></span><span class="av" aria-hidden="true">' + esc(initial(t.to)) + '</span><span class="txt">' + esc(t.from) + ' pays ' + esc(t.to) + ' <span class="mint mono">' + money(t.c) + '</span></span></li>';
      }).join('') + '<li class="mint" style="display:block;font-weight:600;font-size:14px">' + tx.length + (tx.length === 1 ? ' payment settles' : ' payments settle') + ' everyone</li>' : '<li class="empty">Everyone is even. Nothing to settle.</li>';
      if (msg) say(live, msg + ' ' + (tx.length ? tx.map(function (t) { return t.from + ' pays ' + t.to + ' ' + money(t.c); }).join('. ') + '.' : 'Everyone is even.'));
    }
    $('#add-person', root).addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = $('#person-name', root), name = inp.value.trim().replace(/\s+/g, ' ').slice(0, 20);
      errP.textContent = '';
      if (!name) { errP.textContent = 'Type a name first.'; inp.focus(); return; }
      if (people.some(function (p) { return p.toLowerCase() === name.toLowerCase(); })) { errP.textContent = name + ' is already in the group.'; inp.focus(); return; }
      if (people.length >= 8) { errP.textContent = 'The demo stops at 8 people.'; return; }
      people.push(name); inp.value = ''; render('Added ' + name + '.');
    });
    $('#add-expense', root).addEventListener('submit', function (e) {
      e.preventDefault();
      var d = $('#exp-desc', root), a = $('#exp-amount', root), v = parseFloat(a.value);
      errE.textContent = '';
      if (!d.value.trim()) { errE.textContent = 'Describe the expense, for example Rent.'; d.focus(); return; }
      if (!(v > 0) || v > 100000) { errE.textContent = 'Enter an amount between $0.01 and $100,000.'; a.focus(); return; }
      expenses.push({ d: d.value.trim().slice(0, 40), p: payer.value, c: Math.round(v * 100) });
      d.value = ''; a.value = ''; d.focus(); render('Added ' + expenses[expenses.length - 1].d + '.');
    });
    root.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.dataset.rmExp != null) { var x = expenses.splice(+t.dataset.rmExp, 1)[0]; render('Removed ' + x.d + '.'); var f = $('#exp-desc', root); f.focus(); }
      if (t.dataset.rmPerson) { people = people.filter(function (p) { return p !== t.dataset.rmPerson; }); render('Removed ' + t.dataset.rmPerson + '.'); $('#person-name', root).focus(); }
    });
    root.__split = { settle: settle }; // exposed for the test script
    render();
  })();

  /* ---------- Ourly: offer, take, approve ---------- */
  (function () {
    var root = $('#ourly'); if (!root) return;
    var board = $('.board', root), detail = $('.detail', root), live = $('[data-live]', root), viewBtns = $$('.viewas button', root);
    var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], PEOPLE = ['Employee A', 'Employee B', 'Employee C'];
    var shifts, viewer = 'Employee B', selected = null;
    function init() {
      var A = 'Employee A', B = 'Employee B', E = 'Employee C';
      var s = [[A, 0, '9\u20133'], [A, 2, '9\u20133'], [A, 4, '12\u20138'], [B, 1, '4\u201310'], [B, 3, '4\u201310'], [B, 5, '10\u20136'], [E, 0, '12\u20138'], [E, 5, '4\u201310'], [E, 6, '10\u20136']];
      shifts = s.map(function (x, i) { return { id: i, owner: x[0], day: x[1], time: x[2], state: 'normal', taker: null }; });
      selected = null;
    }
    function at(person, day) {
      return shifts.filter(function (s) { return s.day === day && (s.state === 'pending' || s.state === 'offered' ? s.owner === person : s.owner === person); })[0];
    }
    function pos(r, c) { return ' style="--mr:' + (c + 1) + ';--mc:' + (r + 1) + '"'; }
    function draw() {
      var h = '<div class="hd"' + pos(0, 0) + '></div>' + DAYS.map(function (d, i) { return '<div class="hd"' + pos(0, i + 1) + '>' + d + '</div>'; }).join('');
      PEOPLE.forEach(function (p, r) {
        h += '<div class="who"' + pos(r + 1, 0) + '>' + p + '</div>';
        DAYS.forEach(function (d, i) {
          var s = at(p, i);
          h += '<div class="cell"' + pos(r + 1, i + 1) + '>';
          if (s) {
            var note = s.state === 'offered' ? 'offered' : s.state === 'pending' ? s.taker + ' asked' : s.state === 'moved' ? 'approved' : '';
            h += '<button type="button" class="shift ' + s.state + '" data-id="' + s.id + '" aria-pressed="' + (selected === s.id) + '"><span class="sr-only">' + p + ', ' + d + ' </span>' + s.time + (note ? '<small><span class="sr-only">, </span>' + note + '</small>' : '') + '</button>';
          }
          h += '</div>';
        });
      });
      board.innerHTML = h;
      drawDetail();
    }
    function act(label, fn, primary) { return { label: label, fn: fn, primary: primary }; }
    function drawDetail() {
      var s = shifts.filter(function (x) { return x.id === selected; })[0], title, text, actions = [];
      if (!s) {
        title = 'Viewing as ' + viewer;
        text = viewer === 'Manager' ? 'Pending swaps show in yellow. Select one to approve or decline it.' : 'Select one of your shifts to offer it, or an offered shift to take it.';
      } else {
        var when = DAYS[s.day] + ' ' + s.time;
        title = s.owner + ', ' + when;
        if (s.state === 'normal' || s.state === 'moved') {
          text = s.owner === viewer ? 'This is your shift.' : 'This shift belongs to ' + s.owner + '.';
          if (s.owner === viewer) actions.push(act('Offer this shift', function () { s.state = 'offered'; return viewer + ' offered ' + when + '.'; }, true));
        } else if (s.state === 'offered') {
          text = s.owner + ' is offering this shift.';
          if (s.owner === viewer) actions.push(act('Take back the offer', function () { s.state = 'normal'; return 'Offer withdrawn.'; }));
          else if (viewer !== 'Manager') {
            var clash = at(viewer, s.day);
            if (clash) text += ' You already work on ' + DAYS[s.day] + ', so you can\u2019t take it.';
            else actions.push(act('Take this shift', function () { s.state = 'pending'; s.taker = viewer; return viewer + ' asked to take ' + when + '. Waiting for a manager.'; }, true));
          } else text += ' A worker has to take it before you can approve.';
        } else if (s.state === 'pending') {
          text = s.taker + ' wants to take this shift from ' + s.owner + '. Waiting for a manager.';
          if (viewer === 'Manager') {
            actions.push(act('Approve', function () { var from = s.owner; s.owner = s.taker; s.taker = null; s.state = 'moved'; return 'Approved. ' + when + ' moved from ' + from + ' to ' + s.owner + '.'; }, true));
            actions.push(act('Decline', function () { s.state = 'offered'; s.taker = null; return 'Declined. The shift is offered again.'; }));
          }
        }
      }
      detail.innerHTML = '<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p><div class="actions"></div>';
      var box = $('.actions', detail);
      actions.forEach(function (a) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'pbtn' + (a.primary ? ' primary' : ''); b.textContent = a.label;
        b.addEventListener('click', function () { var msg = a.fn(); draw(); say(live, msg); var again = $('[data-id="' + selected + '"]', board); if (again) again.focus(); });
        box.appendChild(b);
      });
    }
    board.addEventListener('click', function (e) {
      var b = e.target.closest('.shift'); if (!b) return;
      selected = selected === +b.dataset.id ? null : +b.dataset.id; draw();
      var again = $('[data-id="' + b.dataset.id + '"]', board); if (again) again.focus();
    });
    viewBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        viewer = b.dataset.viewer; viewBtns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        selected = null; draw(); say(live, 'Viewing as ' + viewer + '.');
      });
    });
    $('[data-reset]', root).addEventListener('click', function () { init(); draw(); say(live, 'Board reset.'); });
    init(); draw();
  })();
})();
