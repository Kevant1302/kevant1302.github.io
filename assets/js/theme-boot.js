/* Picks light or dark before the page draws (shared by case-study pages). */
/* Picks light or dark before the page draws: dark after sunset in Calgary, unless the visitor chose a theme. */
(function () {
  var KEV = window.KEV = window.KEV || {};
  var rad = Math.PI / 180, dayMs = 864e5, J1970 = 2440588, J2000 = 2451545, e = rad * 23.4397;
  function toDays(d) { return d.valueOf() / dayMs - 0.5 + J1970 - J2000; }
  function fromJulian(j) { return new Date((j + 0.5 - J1970) * dayMs); }
  KEV.sun = function (date, lat, lng) {
    lat = lat || 51.0447; lng = lng || -114.0719; /* Calgary */
    var lw = rad * -lng, phi = rad * lat, d = toDays(date);
    var n = Math.round(d - 0.0009 - lw / (2 * Math.PI));
    var ds = 0.0009 + lw / (2 * Math.PI) + n;
    var M = rad * (357.5291 + 0.98560028 * ds);
    var L = M + rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + rad * 102.9372 + Math.PI;
    var dec = Math.asin(Math.sin(e) * Math.sin(L));
    var noon = J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
    var w = Math.acos((Math.sin(-0.833 * rad) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)));
    var a = 0.0009 + (w + lw) / (2 * Math.PI) + n;
    var set = J2000 + a + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
    return { sunrise: fromJulian(noon - (set - noon)), sunset: fromJulian(set) };
  };
  KEV.themeMode = function () {
    try { return localStorage.getItem('kevlops-theme') || 'auto'; } catch (err) { return 'auto'; }
  };
  KEV.applyTheme = function () {
    var mode = KEV.themeMode(), theme = mode;
    if (mode === 'auto') {
      var now = new Date(), s = KEV.sun(now);
      theme = (now < s.sunrise || now > s.sunset) ? 'dark' : 'light';
    }
    var root = document.documentElement, prev = root.dataset.theme;
    if (prev && prev !== theme && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('theme-shift'); setTimeout(function () { root.classList.remove('theme-shift'); }, 700);
    }
    root.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#121B20' : '#F4F4EF');
    if (KEV.onThemeChange) KEV.onThemeChange(theme);
  };
  KEV.setThemeMode = function (mode) {
    try { if (mode === 'auto') localStorage.removeItem('kevlops-theme'); else localStorage.setItem('kevlops-theme', mode); } catch (err) {}
    KEV.applyTheme();
  };
  KEV.applyTheme();
})();
