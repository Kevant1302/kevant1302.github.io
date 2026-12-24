/* Kevlops site script: API console and terminal, secret delta mode, Calgary day/night theme.
   Plain JavaScript, no dependencies. The theme itself is chosen earlier by the small script in <head>. */
(function () {
  'use strict';

  var KEV = window.KEV || {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var API = '/api/';
  var ENDPOINTS = ['kevant', 'delta', 'stack', 'projects', 'contact'];
  var cache = {};

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function span(text, cls) { return '<span class="' + (cls || '') + '">' + esc(text) + '</span>'; }
  function highlight(obj) {
    return esc(JSON.stringify(obj, null, 2))
      .replace(/"([^"]+)"(?=:)/g, '<span class="k">"$1"</span>')
      .replace(/: "([^"]*)"/g, ': <span class="s">"$1"</span>')
      .replace(/(\n\s+)"([^"]*)"(,?)/g, '$1<span class="s">"$2"</span>$3')
      .replace(/: (null|true|false|-?\d+(\.\d+)?)/g, ': <span class="n">$1</span>')
      .replace(/([{}\[\]])/g, '<span class="p">$1</span>');
  }
  function calgaryTime(d) {
    return d.toLocaleTimeString('en-CA', { timeZone: 'America/Edmonton', hour: 'numeric', minute: '2-digit' });
  }
  function getJSON(ep) {
    if (cache[ep]) return Promise.resolve(cache[ep]);
    return fetch(API + ep + '.json', { headers: { Accept: 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error(r.status + ' ' + r.statusText);
      return r.json();
    }).then(function (data) { cache[ep] = data; return data; });
  }
  function scrollToEl(el) { el.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' }); }

  /* ---------- sticky header border ---------- */
  var header = $('header.site');
  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- terminal ---------- */
  var out = $('#out'), url = $('#url'), status = $('#status');
  var form = $('#prompt'), input = $('#cmd');
  var tabs = $$('.endpoints button');
  var current = 'kevant';
  var history = [], hIndex = 0;

  function setStatus(ok, text) { status.textContent = text; status.className = ok ? 'ok' : 'err'; }
  function selectTab(ep) {
    if (ENDPOINTS.indexOf(ep) === -1) return;
    current = ep;
    tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.ep === ep)); });
  }
  function setUrl(ep) { url.innerHTML = '<span>kevlops.com</span>/api/' + esc(ep) + '.json'; }

  // Each command and its output is one block in the scrollback, like a real shell session.
  function appendBlock(cmd, html) {
    var block = document.createElement('span');
    block.className = 'block' + (reduceMotion.matches ? '' : ' enter');
    block.innerHTML = '<span class="cmdline"><span class="ps1" aria-hidden="true">~$</span> ' + esc(cmd) + '</span>' +
      (html ? '<span class="result">' + html + '</span>' : '');
    out.appendChild(block);
    while (out.children.length > 25) out.removeChild(out.firstChild);
    out.scrollTop = out.scrollHeight;
    if (!reduceMotion.matches) requestAnimationFrame(function () { requestAnimationFrame(function () { block.classList.remove('enter'); }); });
  }

  function fetchAndShow(ep) {
    selectTab(ep);
    setUrl(ep);
    return getJSON(ep).then(function (data) { setStatus(true, '200 OK'); return highlight(data); });
  }

  var COMMANDS = {
    help: function () {
      return span('Available commands', 'k') + '\n' + esc(
        '  whoami            who I am\n' +
        '  projects          what I have built\n' +
        '  ls                list the API files\n' +
        '  curl <file>       fetch one, e.g. curl stack.json\n' +
        '  stack | delta | contact\n' +
        '  open <github|linkedin|email>\n' +
        '  open truecare     open a case study (any project)\n' +
        '  date              Calgary time, sunrise and sunset\n' +
        '  theme <light|dark|auto>\n' +
        '  delta-mode        reveal the hidden landscape\n' +
        '  history | clear\n') +
        span('\u2191 \u2193 for history, Tab to complete.', 'p');
    },
    whoami: function () { return fetchAndShow('kevant'); },
    ls: function () {
      return span('api/', 'k') + '\n' + ENDPOINTS.concat('index').map(function (e) {
        return '  <a href="' + API + e + '.json" target="_blank" rel="noopener">' + e + '.json</a>';
      }).join('\n');
    },
    curl: function (args) {
      var name = (args.filter(function (a) { return a.charAt(0) !== '-'; })[0] || '')
        .replace(/^https?:\/\/(www\.)?kevlops\.com/, '').replace(/^\/?(api\/)?/, '').replace(/\.json$/, '');
      if (!name) return span('usage: curl <file>   e.g. curl projects.json', 'n');
      if (name !== 'index' && ENDPOINTS.indexOf(name) === -1) {
        setStatus(false, '404');
        return span('curl: (22) The requested URL returned error: 404 (/api/' + name + '.json)', 'n');
      }
      return fetchAndShow(name);
    },
    cat: function (args) { return COMMANDS.curl(args); },
    stack: function () { return fetchAndShow('stack'); },
    delta: function () { return fetchAndShow('delta'); },
    contact: function () { return fetchAndShow('contact'); },
    projects: function () {
      selectTab('projects');
      setUrl('projects');
      return getJSON('projects').then(function (list) {
        setStatus(true, '200 OK');
        return list.map(function (p) {
          return span('\u25B3 ' + p.name, 'k') + '  ' + span(p.type + ' \u2014 ' + p.when, 'p') + '\n  ' + esc(p.summary) +
            (p.case_study ? '\n  <a href="' + esc(p.case_study) + '">' + esc(p.case_study.replace('https://www.', '')) + '</a>  ' + span('open ' + p.slug, 'p') : '') +
            (p.repo ? '\n  <a href="' + esc(p.repo) + '" target="_blank" rel="noopener">' + esc(p.repo.replace('https://', '')) + '</a>' : '');
        }).join('\n\n');
      });
    },
    open: function (args) {
      var links = { github: 'https://github.com/Kevant1302', linkedin: 'https://www.linkedin.com/in/kevantpatel', email: 'mailto:kevant.patel13@gmail.com' };
      var key = (args[0] || '').toLowerCase(), target = links[key];
      var cases = { truecare: 'truecare', beyondclassroom: 'beyondclassroom', oceanarium: 'oceanarium', 'expense-splitter': 'expense-splitter', splitter: 'expense-splitter', ourly: 'ourly' };
      if (cases[key]) { setTimeout(function () { window.location.href = '/projects/' + cases[key] + '/'; }, 500); return span('Opening the ' + key + ' case study\u2026', 's'); }
      if (!target) return span('usage: open <github|linkedin|email|truecare|beyondclassroom|oceanarium|splitter|ourly>', 'n');
      if (key === 'email') window.location.href = target; else window.open(target, '_blank', 'noopener');
      return span('Opening ' + key + '\u2026', 's');
    },
    date: function () {
      var now = new Date(), sun = KEV.sun(now);
      return esc('Calgary   ' + now.toLocaleString('en-CA', { timeZone: 'America/Edmonton', weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) +
        '\nSunrise   ' + calgaryTime(sun.sunrise) + '\nSunset    ' + calgaryTime(sun.sunset) +
        '\nTheme     ' + document.documentElement.dataset.theme + (KEV.themeMode() === 'auto' ? ' (following Calgary)' : ' (chosen by you)'));
    },
    theme: function (args) {
      var mode = (args[0] || '').toLowerCase();
      if (['light', 'dark', 'auto'].indexOf(mode) === -1) return span('usage: theme <light|dark|auto>', 'n');
      KEV.setThemeMode(mode);
      return span('Theme set to ' + mode + (mode === 'auto' ? ', following Calgary\u2019s sun.' : '.'), 's');
    },
    'delta-mode': function () {
      var on = !deltaOn();
      setDelta(on);
      return span(on ? '\u0394 mode on. Press Esc or run delta-mode again to leave.' : '\u0394 mode off.', 's');
    },
    history: function () {
      return history.length ? history.map(function (h, i) { return '  ' + (i + 1) + '  ' + esc(h); }).join('\n') : span('No history yet.', 'p');
    },
    clear: function () { return null; },
    sudo: function (args) {
      if ((args[0] || '') === 'hire-kevant') {
        setTimeout(function () { window.location.href = 'mailto:kevant.patel13@gmail.com?subject=' + encodeURIComponent("Let's talk about a role"); }, 1400);
        return span('[sudo] password for recruiter: ********', 'p') + '\n' + span('\u2714 Access granted. Opening a draft email to Kevant\u2026', 's');
      }
      return span('Nice try. This incident will be reported to Kevant (he will find it funny).', 'n');
    },
    rm: function () { return span('rm: permission denied: this portfolio is load-bearing.', 'n'); },
    exit: function () { return span('There is no exit. There is an email, though: kevant.patel13@gmail.com', 'p'); },
    echo: function (args) { return esc(args.join(' ')); },
    hello: function () { return span('Hi! Type help to see what I can do.', 's'); }
  };
  COMMANDS.hi = COMMANDS.hello;

  function run(raw, opts) {
    var cmd = raw.trim();
    if (!cmd) return;
    if (!(opts && opts.quiet)) { history.push(cmd); hIndex = history.length; }
    var parts = cmd.split(/\s+/), name = parts[0].toLowerCase(), fn = COMMANDS[name];
    if (name === 'clear') { out.innerHTML = ''; return; }
    var result;
    try { result = fn ? fn(parts.slice(1)) : span(name + ': command not found. Type help to see the commands.', 'n'); }
    catch (e) { result = span('Something broke: ' + e.message, 'n'); }
    Promise.resolve(result).then(function (html) { appendBlock(cmd, html); }).catch(function (err) {
      setStatus(false, 'Error');
      appendBlock(cmd, span('Request failed (' + err.message + '). Check your connection and try again.', 'n'));
    });
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); run(input.value); input.value = ''; });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp' && history.length) {
      hIndex = Math.max(0, hIndex - 1); input.value = history[hIndex]; e.preventDefault();
    } else if (e.key === 'ArrowDown' && history.length) {
      hIndex = Math.min(history.length, hIndex + 1); input.value = history[hIndex] || ''; e.preventDefault();
    } else if (e.key === 'Tab' && input.value.trim()) {
      var v = input.value.trim().toLowerCase();
      var match = Object.keys(COMMANDS).filter(function (c) { return c.indexOf(v) === 0; });
      if (match.length === 1) { input.value = match[0] + ' '; e.preventDefault(); }
    } else if (e.key === 'l' && e.ctrlKey) { out.innerHTML = ''; e.preventDefault(); }
  });
  // Clicking anywhere in the output focuses the prompt, as in a real terminal (but keep text selectable).
  out.addEventListener('mouseup', function () { if (!String(window.getSelection())) input.focus({ preventScroll: true }); });

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { run('curl ' + t.dataset.ep + '.json', { quiet: true }); });
    t.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); n.click();
    });
  });
  $('#send').addEventListener('click', function () { run('curl ' + current + '.json', { quiet: true }); });
  $$('.chips button').forEach(function (b) { b.addEventListener('click', function () { run(b.dataset.cmd); }); });

  run('curl kevant.json', { quiet: true });

  /* ---------- secret delta mode ---------- */
  var range = $('#delta-range'), exitBtn = $('#delta-exit'), live = $('#live');
  var deltaButtons = $$('[data-action="delta"]');
  var buffer = '', drawnFor = '';

  function deltaOn() { return document.body.classList.contains('delta-mode'); }
  function announce(msg) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 30); }

  // Small seeded random so the range looks the same on every visit.
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function layer(W, H, cls, maxH, minH, spread, seed, delay) {
    var r = rng(seed), x = -spread * r(), lit = '', shade = '', caps = '', capShade = '', ridges = '';
    while (x < W + spread) {
      var h = Math.round(minH + (maxH - minH) * r()), w = Math.round(h * (0.95 + 0.5 * r()));
      var top = H - h, split = x + w * (0.08 + 0.18 * r());
      lit += 'M' + (x - w) + ' ' + H + 'L' + x + ' ' + top + 'L' + split + ' ' + H + 'Z';
      shade += 'M' + split + ' ' + H + 'L' + x + ' ' + top + 'L' + (x + w) + ' ' + H + 'Z';
      var c = h * (0.2 + 0.1 * r()), cl = c * (w / h);
      caps += 'M' + x + ' ' + top + 'L' + (x - cl) + ' ' + (top + c) + 'L' + (x - cl * 0.45) + ' ' + (top + c * 0.72) +
        'L' + (x - cl * 0.1) + ' ' + (top + c * 1.08) + 'L' + (x + (split - x) * c / h) + ' ' + (top + c * 0.8) + 'Z';
      capShade += 'M' + x + ' ' + top + 'L' + (x + (split - x) * c / h) + ' ' + (top + c * 0.8) + 'L' + (x + cl * 0.55) + ' ' + (top + c * 0.85) +
        'L' + (x + cl) + ' ' + (top + c) + 'Z';
      ridges += 'M' + x + ' ' + top + 'L' + (x - w * 0.42) + ' ' + (top + h * 0.42);
      x += w * (0.9 + 0.5 * r());
    }
    return '<g class="layer ' + cls + '" style="--d:' + delay + 'ms">' +
      '<path class="lit" d="' + lit + '"/><path class="shade" d="' + shade + '"/>' +
      '<path class="ridge" d="' + ridges + '"/><path class="cap" d="' + caps + '"/><path class="cap-shade" d="' + capShade + '"/></g>';
  }
  function drawRange() {
    var W = Math.max(320, Math.round(range.clientWidth)), H = Math.round(range.clientHeight) || 240;
    var key = W + 'x' + H;
    if (key === drawnFor) return;
    drawnFor = key;
    range.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" focusable="false" preserveAspectRatio="none">' +
      layer(W, H, 'far', H * 0.82, H * 0.5, H * 0.9, 11, 0) +
      layer(W, H, 'mid', H * 0.62, H * 0.34, H * 0.7, 29, 140) +
      layer(W, H, 'near', H * 0.4, H * 0.2, H * 0.5, 53, 280) + '</svg>';
  }
  function setDelta(on) {
    if (on === deltaOn()) return;
    if (on) drawRange();
    document.body.classList.toggle('delta-mode', on);
    exitBtn.hidden = !on;
    deltaButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(on));
      var label = b.querySelector('.label');
      if (label) label.textContent = on ? 'Leave \u0394 mode' : 'Enter \u0394 mode';
      else b.setAttribute('aria-label', on ? 'Leave secret \u0394 mode' : 'Enter secret \u0394 mode');
    });
    announce(on ? '\u0394 mode on. A mountain range has risen behind the page. Press Escape or use the Leave button to exit.' : '\u0394 mode off.');
    // On stacked layouts the range sits below the console, so bring it into view when started from a button.
    if (on && window.innerWidth < 980 && document.activeElement && document.activeElement.dataset.action === 'delta') {
      // wait for the hero to finish growing, so the scroll lands on the range's final position
      setTimeout(function () { range.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'end' }); }, reduceMotion.matches ? 0 : 650);
    }
  }
  deltaButtons.forEach(function (b) { b.addEventListener('click', function () { setDelta(!deltaOn()); }); });
  exitBtn.addEventListener('click', function () { setDelta(false); });
  window.addEventListener('resize', function () { if (deltaOn()) drawRange(); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && deltaOn()) { setDelta(false); return; }
    var t = e.target, tag = (t.tagName || '').toLowerCase();
    // never trigger while typing in the terminal or any other field
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!e.key || e.key.length !== 1) return;
    buffer = (buffer + e.key.toLowerCase()).slice(-5);
    if (buffer === 'delta') { buffer = ''; setDelta(!deltaOn()); }
  });

  /* ---------- work: technology filter and diagram playback ---------- */
  var filterBtns = $$('.wk-filters button'), rows = $$('.wk'), wkStatus = $('#wk-status'), wkEmpty = $('.wk-empty');
  var FILTER_NAMES = { all: 'all', python: 'Python', javascript: 'JavaScript', azure: 'Azure', ai: 'AI' };
  filterBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.dataset.filter, shown = 0;
      filterBtns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      rows.forEach(function (r) {
        var match = f === 'all' || r.dataset.tags.split(' ').indexOf(f) > -1;
        r.hidden = !match; if (match) shown++;
      });
      if (wkEmpty) wkEmpty.hidden = shown > 0;
      if (wkStatus) wkStatus.textContent = f === 'all' ? 'Showing all ' + shown + ' projects.' : 'Showing ' + shown + (shown === 1 ? ' project that uses ' : ' projects that use ') + FILTER_NAMES[f] + '.';
    });
  });
  function playCard(fig) {
    fig.classList.remove('playing');
    void fig.offsetWidth; // restart the animation on every press
    fig.classList.add('playing');
  }
  $$('.sv-play').forEach(function (b) {
    var fig = b.closest('.sv');
    b.addEventListener('click', function () { playCard(fig); });
  });
  // Each card tells its story once when it first scrolls into view; the still frame is the ending.
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calm && 'IntersectionObserver' in window) {
    var cardObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { playCard(e.target); cardObs.unobserve(e.target); }
      });
    }, { threshold: 0.55 });
    $$('.sv').forEach(function (f) { cardObs.observe(f); });
  }

  /* ---------- theme ---------- */
  var themeButtons = $$('[data-action="theme"]');
  var sunText = $('#sun-times');
  function updateThemeUI() {
    var dark = document.documentElement.dataset.theme === 'dark', sun = KEV.sun(new Date());
    var auto = KEV.themeMode() === 'auto';
    themeButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(dark));
      var next = dark ? 'day' : 'night';
      if (b.id === 'theme-toggle') {
        b.setAttribute('aria-label', 'Switch to ' + next + ' theme');
        b.title = auto ? 'Following Calgary: sunrise ' + calgaryTime(sun.sunrise) + ', sunset ' + calgaryTime(sun.sunset) : 'Theme chosen by you';
      } else {
        var label = b.querySelector('.label');
        if (label) label.textContent = 'Switch to ' + next;
      }
    });
    if (sunText) {
      sunText.textContent = 'Today the sun rises at ' + calgaryTime(sun.sunrise) + ' and sets at ' + calgaryTime(sun.sunset) +
        (auto ? ' Calgary time, and the site is following it now.' : ' Calgary time. Right now you\u2019ve picked ' + (dark ? 'night' : 'day') + '.');
    }
  }
  KEV.onThemeChange = updateThemeUI;
  themeButtons.forEach(function (b) {
    b.addEventListener('click', function () { KEV.setThemeMode(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); });
  });
  updateThemeUI();
  // Re-check the Calgary sun every 5 minutes while following it; skipped while the tab is hidden.
  setInterval(function () { if (KEV.themeMode() === 'auto' && !document.hidden) KEV.applyTheme(); }, 300000);

  /* ---------- Explore section ---------- */
  $$('[data-action="terminal"]').forEach(function (b) {
    b.addEventListener('click', function () {
      scrollToEl($('.console'));
      input.focus({ preventScroll: true });
    });
  });
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var text = b.getAttribute('data-copy'), label = b.querySelector('.label');
      function done(ok) {
        label.textContent = ok ? 'Copied' : 'Press Ctrl+C';
        setTimeout(function () { label.textContent = 'Copy'; }, 1800);
      }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      else done(false);
    });
  });

  /* ---------- a note for developers ---------- */
  try {
    console.log('%c  \u0394  kevlops  ', 'background:#1C272C;color:#8FD0C9;font:600 16px system-ui;padding:6px 10px;border-radius:6px');
    console.log('Hey, fellow developer. This site is hand-written HTML, CSS and JS.\nThe console data comes from a static API: curl https://www.kevlops.com/api/index.json\nSource: https://github.com/Kevant1302/kevlops');
  } catch (e) { /* no console */ }
})();
