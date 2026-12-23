/* Kevlops site script: API console + terminal, secret delta mode, Calgary day/night theme.
   Plain JavaScript, no dependencies. The theme is picked earlier by the small script in <head>. */
(function () {
  'use strict';

  var KEV = window.KEV || {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var API = '/api/';
  var ENDPOINTS = ['kevant', 'delta', 'stack', 'projects', 'contact'];
  var cache = {};

  /* ---------- helpers ---------- */
  function $(sel) { return document.querySelector(sel); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function highlight(obj) {
    return esc(JSON.stringify(obj, null, 2))
      .replace(/"([^"]+)"(?=:)/g, '<span class="k">"$1"</span>')
      .replace(/: "([^"]*)"/g, ': <span class="s">"$1"</span>')
      .replace(/(\n\s+)"([^"]*)"(,?)/g, '$1<span class="s">"$2"</span>$3')
      .replace(/: (null|true|false|\d+)/g, ': <span class="n">$1</span>');
  }
  function calgaryTime(d) {
    return d.toLocaleTimeString('en-CA', { timeZone: 'America/Edmonton', hour: 'numeric', minute: '2-digit' });
  }
  function store(key, val) {
    try { if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, val); } catch (e) { /* storage blocked */ }
  }
  function getJSON(ep) {
    if (cache[ep]) return Promise.resolve(cache[ep]);
    return fetch(API + ep + '.json', { headers: { Accept: 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error(r.status + ' ' + r.statusText);
      return r.json();
    }).then(function (data) { cache[ep] = data; return data; });
  }

  /* ---------- sticky header border ---------- */
  var header = $('header.site');
  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- API console ---------- */
  var out = $('#out'), url = $('#url'), status = $('#status');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.endpoints button'));
  var current = 'kevant';

  function setStatus(ok, text) {
    status.textContent = text;
    status.className = ok ? 'ok' : 'err';
  }
  function render(html) {
    if (reduceMotion) { out.innerHTML = html; return; }
    out.classList.add('fade');
    setTimeout(function () { out.innerHTML = html; out.classList.remove('fade'); out.scrollTop = 0; }, 140);
  }
  function show(ep) {
    current = ep;
    tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.ep === ep)); });
    url.innerHTML = '<span>kevlops.com</span>/api/' + esc(ep) + '.json';
    return getJSON(ep).then(function (data) {
      setStatus(true, '200 OK');
      render(highlight(data));
      return data;
    }).catch(function (err) {
      setStatus(false, 'Error');
      render('<span class="n">Could not load /api/' + esc(ep) + '.json (' + esc(err.message) + ')</span>');
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(t.dataset.ep); });
    t.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); show(n.dataset.ep);
    });
  });
  $('#send').addEventListener('click', function () { show(current); });
  show('kevant');

  /* ---------- terminal ---------- */
  var form = $('#prompt'), input = $('#cmd');
  var history = [], hIndex = 0;

  function print(text, cls) {
    return '<span class="' + (cls || '') + '">' + esc(text) + '</span>';
  }
  function echoCommand(cmd) { return '<span class="p">$ </span>' + esc(cmd) + '\n'; }
  function write(html) { render(html); }
  function openUrl(href) { window.open(href, '_blank', 'noopener'); }

  var COMMANDS = {
    help: function () {
      return print('Commands', 'k') + '\n' + esc(
        '  whoami          who I am\n' +
        '  ls              list API files\n' +
        '  curl <file>     fetch an API file\n' +
        '  projects        what I have built\n' +
        '  stack | delta | contact\n' +
        '  open <github|linkedin|email>\n' +
        '  date            Calgary time and sunset\n' +
        '  theme <light|dark|auto>\n' +
        '  history | clear\n' +
        '  sudo hire-kevant\n\n') +
        print('Psst: click outside this box and type d-e-l-t-a.', 'p');
    },
    whoami: function () { return fetchAndShow('kevant'); },
    ls: function () {
      return print('api/', 'k') + '\n  ' + ENDPOINTS.map(function (e) { return e + '.json'; }).join('\n  ') + '\n  index.json';
    },
    curl: function (args) {
      var name = (args[0] || '').replace(/^https?:\/\/(www\.)?kevlops\.com/, '').replace(/^\/?(api\/)?/, '').replace(/\.json$/, '');
      if (!name) return print('usage: curl <file>   e.g. curl projects.json', 'n');
      if (name !== 'index' && ENDPOINTS.indexOf(name) === -1) return print('curl: (22) 404 Not Found: /api/' + name + '.json', 'n');
      return fetchAndShow(name);
    },
    cat: function (args) { return COMMANDS.curl(args); },
    stack: function () { return fetchAndShow('stack'); },
    delta: function () { return fetchAndShow('delta'); },
    contact: function () { return fetchAndShow('contact'); },
    projects: function () {
      return getJSON('projects').then(function (list) {
        return list.map(function (p) {
          return print('\u25B3 ' + p.name, 'k') + '  ' + print(p.type + ', ' + p.when, 'p') + '\n  ' + esc(p.summary);
        }).join('\n\n');
      });
    },
    open: function (args) {
      var links = {
        github: 'https://github.com/Kevant1302',
        linkedin: 'https://www.linkedin.com/in/kevantpatel',
        email: 'mailto:kevant.patel13@gmail.com'
      };
      var target = links[(args[0] || '').toLowerCase()];
      if (!target) return print('usage: open <github|linkedin|email>', 'n');
      if (target.indexOf('mailto:') === 0) window.location.href = target; else openUrl(target);
      return print('Opening ' + args[0] + '\u2026', 's');
    },
    date: function () {
      var now = new Date(), sun = KEV.sun ? KEV.sun(now) : null;
      var lines = 'Calgary: ' + now.toLocaleString('en-CA', { timeZone: 'America/Edmonton', weekday: 'long', hour: 'numeric', minute: '2-digit' });
      if (sun) lines += '\nSunrise ' + calgaryTime(sun.sunrise) + '   Sunset ' + calgaryTime(sun.sunset);
      lines += '\nTheme: ' + document.documentElement.dataset.theme + (KEV.themeMode() === 'auto' ? ' (following Calgary sunset)' : ' (chosen by you)');
      return print(lines);
    },
    theme: function (args) {
      var mode = (args[0] || '').toLowerCase();
      if (['light', 'dark', 'auto'].indexOf(mode) === -1) return print('usage: theme <light|dark|auto>', 'n');
      KEV.setThemeMode(mode);
      return print('Theme set to ' + mode + '.', 's');
    },
    history: function () {
      return history.length ? history.map(function (h, i) { return '  ' + (i + 1) + '  ' + esc(h); }).join('\n') : print('No history yet.', 'p');
    },
    clear: function () { return ''; },
    sudo: function (args) {
      if ((args[0] || '') === 'hire-kevant') {
        setTimeout(function () {
          window.location.href = 'mailto:kevant.patel13@gmail.com?subject=' + encodeURIComponent("Let's talk about a role");
        }, 1400);
        return print('[sudo] password for recruiter: ********', 'p') + '\n' +
          print('\u2714 Access granted. Opening a draft email to Kevant\u2026', 's');
      }
      return print('Nice try. This incident will be reported to Kevant (he will find it funny).', 'n');
    },
    rm: function () { return print('rm: permission denied: this portfolio is load-bearing.', 'n'); },
    exit: function () { return print('There is no exit. But there is an email: kevant.patel13@gmail.com', 'p'); },
    echo: function (args) { return esc(args.join(' ')); },
    hello: function () { return print('Hi! Type help to see what I can do.', 's'); }
  };
  COMMANDS.hi = COMMANDS.hello;

  function fetchAndShow(ep) {
    if (ENDPOINTS.indexOf(ep) !== -1) {
      current = ep;
      tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.ep === ep)); });
    }
    url.innerHTML = '<span>kevlops.com</span>/api/' + esc(ep) + '.json';
    return getJSON(ep).then(function (data) { setStatus(true, '200 OK'); return highlight(data); });
  }

  function run(raw) {
    var cmd = raw.trim();
    if (!cmd) return;
    history.push(cmd); hIndex = history.length;
    var parts = cmd.split(/\s+/), name = parts[0].toLowerCase(), fn = COMMANDS[name];
    var result;
    try {
      result = fn ? fn(parts.slice(1)) : print(name + ': command not found. Type help.', 'n');
    } catch (e) { result = print('Something broke: ' + e.message, 'n'); }
    Promise.resolve(result).then(function (html) {
      write(name === 'clear' ? '' : echoCommand(cmd) + html);
    }).catch(function (err) {
      setStatus(false, 'Error');
      write(echoCommand(cmd) + print('Request failed (' + err.message + ')', 'n'));
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    run(input.value);
    input.value = '';
  });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp' && history.length) {
      hIndex = Math.max(0, hIndex - 1); input.value = history[hIndex]; e.preventDefault();
    } else if (e.key === 'ArrowDown' && history.length) {
      hIndex = Math.min(history.length, hIndex + 1); input.value = history[hIndex] || ''; e.preventDefault();
    } else if (e.key === 'Tab' && input.value.trim()) {
      var v = input.value.trim().toLowerCase();
      var match = Object.keys(COMMANDS).filter(function (c) { return c.indexOf(v) === 0; });
      if (match.length === 1) { input.value = match[0] + ' '; e.preventDefault(); }
    }
  });

  /* ---------- secret delta mode ---------- */
  var buffer = '';
  var toast = $('#toast');
  var toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 3200);
  }
  function mountainsSVG(width, height) {
    // Peaks are laid out for the real width of the hero, so nothing is cropped or stretched.
    var heights = [0.62, 0.9, 0.55, 1, 0.7, 0.85, 0.6, 0.95, 0.66, 0.8];
    var step = Math.round(height * 1.12), count = Math.ceil(width / step) + 1, body = '';
    for (var i = 0; i < count; i++) {
      var h = Math.round((height - 12) * heights[i % heights.length]);
      var x = Math.round(i * step + (i % 2 ? Math.round(height * 0.18) : 0)), w = Math.round(h * 1.15 + height * 0.24), top = height - h;
      var capH = Math.round(h * 0.28), capW = Math.round(capH * (w / h));
      body += '<path class="peak" d="M' + x + ' ' + top + ' L' + (x + w) + ' ' + height + ' L' + (x - w) + ' ' + height + ' Z"/>' +
        '<path class="cap" d="M' + x + ' ' + top + ' L' + (x + capW) + ' ' + (top + capH) + ' L' + (x - capW) + ' ' + (top + capH) + ' Z"/>';
    }
    return '<svg viewBox="0 0 ' + width + ' ' + height + '" focusable="false">' + body + '</svg>';
  }
  function drawMountains() {
    var range = $('#delta-range');
    range.innerHTML = mountainsSVG(Math.max(320, range.clientWidth), range.clientHeight || 170);
  }
  window.addEventListener('resize', function () {
    if (document.body.classList.contains('delta-mode')) drawMountains();
  });
  function setDelta(on) {
    if (on) drawMountains();
    document.body.classList.toggle('delta-mode', on);
    showToast(on ? '\u0394 mode on. Change is the only constant. (Esc to exit)' : '\u0394 mode off.');
  }
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (e.key === 'Escape' && document.body.classList.contains('delta-mode')) { setDelta(false); return; }
    if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length !== 1) return;
    buffer = (buffer + e.key.toLowerCase()).slice(-5);
    if (buffer === 'delta') { buffer = ''; setDelta(!document.body.classList.contains('delta-mode')); }
  });

  /* ---------- theme toggle ---------- */
  var toggle = $('#theme-toggle');
  function updateToggle() {
    var dark = document.documentElement.dataset.theme === 'dark';
    toggle.setAttribute('aria-pressed', String(dark));
    toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    var sun = KEV.sun ? KEV.sun(new Date()) : null;
    toggle.title = (KEV.themeMode() === 'auto' && sun)
      ? 'Following Calgary: sunrise ' + calgaryTime(sun.sunrise) + ', sunset ' + calgaryTime(sun.sunset)
      : 'Theme chosen by you. Type "theme auto" in the console to follow Calgary again.';
  }
  KEV.onThemeChange = updateToggle;
  toggle.addEventListener('click', function () {
    KEV.setThemeMode(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  });
  updateToggle();
  // re-check the Calgary sun every 5 minutes while in auto mode
  setInterval(function () { if (KEV.themeMode() === 'auto') KEV.applyTheme(); }, 300000);

  /* ---------- a note for developers ---------- */
  try {
    console.log('%c  \u0394  kevlops  ', 'background:#1C272C;color:#8FD0C9;font:600 16px system-ui;padding:6px 10px;border-radius:6px');
    console.log('Hey, fellow developer. This site is hand-written HTML, CSS and JS.\nThe console data comes from a static API: curl https://www.kevlops.com/api/index.json\nSource: https://github.com/Kevant1302/kevlops');
  } catch (e) { /* no console */ }

  KEV.store = store;
})();
