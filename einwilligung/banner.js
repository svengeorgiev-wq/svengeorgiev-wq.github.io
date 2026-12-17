// Cookie-Banner fuer munichpublishing.de (17.12.2026): Google Analytics und Meta-Pixel laden erst nach "Erlauben".
// Auswahl im localStorage mp_einwilligung, Widerruf ueber "Cookie-Einstellungen" neben dem Datenschutz-Link, ohne solchen Link unten auf der Seite.
// <script ... data-nur-google> laedt nach Zustimmung nur Google Analytics (Seiten, die nie ein Meta-Pixel hatten).
(function () {
  var CSS = `
.mpc { position:fixed; left:0; right:0; bottom:0; z-index:9999; background:#fff; color:#14213d; font:14px/1.4 Arial,sans-serif; padding:10px 16px calc(10px + env(safe-area-inset-bottom)); box-shadow:0 -4px 18px rgba(0,0,0,.35); max-height:85vh; overflow:auto }
.mpc[hidden], .mpc [hidden] { display:none }
.mpc .in { max-width:1120px; margin:0 auto; display:flex; gap:10px 28px; align-items:center; flex-wrap:wrap }
.mpc p { margin:0; flex:1 1 420px }
.mpc .mehr { flex:1 1 100% }
.mpc .mehr p { margin:0 0 8px }
.mpc .kn { display:flex; gap:10px; flex:0 1 320px }
.mpc .kn button { flex:1; min-height:44px; border:0; border-radius:4px; background:#14213d; color:#fff; font:700 15px Arial,sans-serif; cursor:pointer }
.mpc .li { background:none; border:0; padding:0; color:#14213d; font:inherit; text-decoration:underline; cursor:pointer }
.mpc button:focus-visible { outline:3px solid #ffbf00; outline-offset:2px }
@media (max-width:700px) { .mpc .in { gap:8px } .mpc p { flex-basis:100% } .mpc .kn { flex:1 1 100% } }
`;
  var K = 'mp_einwilligung', box, geladen = false, nurGoogle = !!(document.currentScript && document.currentScript.hasAttribute('data-nur-google'));
  function lies() { try { return localStorage.getItem(K); } catch (e) { return null; } }
  function merk(v) { try { localStorage.setItem(K, v); } catch (e) {} }
  function skript(u) { var s = document.createElement('script'); s.async = true; s.src = u; document.head.appendChild(s); }
  function messen() {
    if (geladen) return; geladen = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date()); gtag('config', 'G-6FR5EV6DQ6');
    skript('https://www.googletagmanager.com/gtag/js?id=G-6FR5EV6DQ6');
    if (nurGoogle) return;
    var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    window._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    skript('https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', '1748559909177102'); fbq('track', 'PageView');
  }
  function weg() {
    var h = location.hostname.split('.').slice(-2).join('.');
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (/^(_ga|_gid|_gat|_fbp|_fbc)/.test(n)) ['', '; domain=' + location.hostname, '; domain=.' + h].forEach(function (d) {
        document.cookie = n + '=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT' + d;
      });
    });
  }
  function wahl(v) {
    var vorher = lies(); merk(v); box.hidden = true;
    if (v === 'ja') messen();
    else { weg(); if (vorher === 'ja' || geladen) location.reload(); }
  }
  function zeigen() { box.hidden = false; }
  function bauen() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    box = document.createElement('div'); box.className = 'mpc'; box.hidden = true;
    box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Cookie-Einstellungen');
    box.innerHTML = '<div class="in"><p>D\u00fcrfen Google und Meta deinen Besuch messen, auch f\u00fcr Werbung? <button type="button" class="li" data-m aria-expanded="false">Mehr dazu</button></p>' +
      '<div class="kn"><button type="button" data-w="nein">Ablehnen</button><button type="button" data-w="ja">Erlauben</button></div>' +
      '<div class="mehr" hidden><p><b>Google Analytics</b> (Google Ireland Ltd.) z\u00e4hlt Besuche und zeigt uns, wie die Seite genutzt wird. Cookies: _ga, bis zu 2 Jahre.</p>' +
      '<p><b>Meta-Pixel</b> (Meta Platforms Ireland Ltd.) misst, ob unsere Werbung auf Facebook und Instagram wirkt, und kann deinen Besuch deinem Konto dort zuordnen. Cookie: _fbp, bis zu 90 Tage.</p>' +
      '<p>Beide k\u00f6nnen Daten in den USA verarbeiten. Ohne dein Ja laden wir beides nicht, das Formular funktioniert trotzdem. Deine Auswahl kannst du jederzeit unten auf der Seite unter \u201eCookie-Einstellungen\u201c \u00e4ndern. Deine Auswahl speichern wir in deinem Browser. <a class="li" href="https://munichpublishing.de/Datenschutz">Datenschutz</a></p></div></div>';
    box.addEventListener('click', function (e) {
      var w = e.target.getAttribute('data-w');
      if (w) wahl(w);
      else if (e.target.hasAttribute('data-m')) { var m = box.querySelector('.mehr'); m.hidden = !m.hidden; e.target.setAttribute('aria-expanded', String(!m.hidden)); }
    });
    document.body.appendChild(box);
    var d = document.querySelectorAll('a[href*="munichpublishing.de/Datenschutz"]'), z = null;
    for (var i = 0; i < d.length; i++) if (!box.contains(d[i])) z = d[i];
    var a = document.createElement('a'); a.href = '#'; a.textContent = 'Cookie-Einstellungen';
    a.addEventListener('click', function (e) { e.preventDefault(); zeigen(); });
    if (z) {
      a.className = z.className;
      z.parentNode.insertBefore(a, z.nextSibling); z.parentNode.insertBefore(document.createTextNode(' | '), a);
    } else {
      var f = document.createElement('p'); f.style.cssText = 'margin:0;padding:12px 16px;text-align:center;font:14px Arial,sans-serif;background:#fff';
      a.style.cssText = 'color:#14213d;text-decoration:underline'; f.appendChild(a); document.body.appendChild(f);
    }
    if (!lies()) zeigen();
  }
  if (lies() === 'ja') messen();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bauen); else bauen();
})();
