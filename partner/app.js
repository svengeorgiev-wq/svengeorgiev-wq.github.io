(() => {
  "use strict";
  // Ziel des Freischaltknopfs: MailerLite-Seite, noch nicht angelegt (Bonus-Modell Abschnitt 7).
  const ANMELDUNG = "https://munichpublishing.de/partner-audios";
  const $ = (s) => document.querySelector(s);
  const merke = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const q = new URLSearchParams(location.search);
  // ?zugang=1 bleibt in der Adresse: So oeffnet auch das Startbildschirm-Symbol am iPhone alle 40.
  if (q.get("zugang") === "1") merke("partner-zugang", "1");
  const alle = q.get("zugang") === "1" || merke("partner-zugang") === "1";
  const stelle = q.get("utm_content");
  if (stelle && /^[a-z0-9-]{1,40}$/.test(stelle)) merke("partner-stelle", stelle);
  const kennung = /^[a-z0-9-]{1,40}$/.test(stelle || "") ? stelle : merke("partner-stelle");
  const ziel = `${ANMELDUNG}?utm_source=app&utm_medium=hoerseite&utm_campaign=partner-audios${kennung ? `&utm_content=${kennung}` : ""}`;

  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>';
  const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4.2v14H6zM13.8 5H18v14h-4.2z"/></svg>';
  const SCHLOSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2h1.5v10h-13V10zm2 0h6V8a3 3 0 0 0-6 0z"/></svg>';
  const zwei = (n) => String(n).padStart(2, "0");
  const offen = (m) => alle || m.frei;
  const ton = $("#ton"), spieler = $("#spieler"), knopf = $("#sp-knopf"), zeit = $("#sp-zeit");
  let auf = null, laeuft = null;

  $("#zugang").innerHTML = alle
    ? '<p class="text">Alle 40 Audios sind auf diesem Gerät offen. Sucht die Nummer eures Moments.</p>'
    : `<p class="text">8 Audios könnt ihr gleich anhören. Mit eurer E-Mail-Adresse öffnet ihr alle 40.</p>
       <a class="frei" href="${ziel}">Alle 40 Audios freischalten</a>
       <p class="klein">Kein Abo, kein Account. Schon angemeldet? Öffnet die Hörseite über den Link in eurer Mail.</p>`;

  $("#liste").innerHTML = BEREICHE.map((name, i) => `<section><h2>${name}</h2><ol>${MOMENTE.filter((m) => m.b === i + 1).map((m) => `
    <li id="m${m.nr}" class="${offen(m) ? "" : "zu"}"><button class="zeile" type="button" data-nr="${m.nr}" aria-expanded="false">
      <span class="nr">${zwei(m.nr)}</span><span class="satz">„${m.titel}“</span><span class="zeichen"></span></button><div class="auf" hidden></div></li>`).join("")}</ol></section>`).join("");

  function inhalt(m) {
    return offen(m)
      ? `<div class="teile">${m.teile.map((t) => `<p><b>${t.k}:</b> ${t.t}</p>`).join("")}</div><p class="klein">Eure Absprache fürs nächste Mal steht im Buch auf S. ${m.s + 1}.</p>`
      : `<p class="text">Dieses Audio öffnet ihr zusammen mit allen anderen, in einem Schritt.</p><a class="frei" href="${ziel}">Alle 40 freischalten</a>`;
  }
  function zeichne() {
    const spielt = laeuft && !ton.paused;
    for (const m of MOMENTE) {
      const li = $(`#m${m.nr}`), b = li.firstElementChild, a = li.lastElementChild, hier = auf === m.nr;
      b.setAttribute("aria-expanded", hier);
      const an = spielt && laeuft.nr === m.nr;
      b.setAttribute("aria-label", `Audio ${m.nr}, ${m.titel} ${!offen(m) ? "Noch gesperrt" : an ? "Anhalten" : "Abspielen"}`);
      b.lastElementChild.innerHTML = !offen(m) ? SCHLOSS : an ? PAUSE : PLAY;
      if (hier && a.hidden) a.innerHTML = inhalt(m);
      a.hidden = !hier;
    }
    knopf.innerHTML = spielt ? PAUSE : PLAY;
    knopf.setAttribute("aria-label", spielt ? "Anhalten" : "Abspielen");
  }
  function starte(m) {
    if (!laeuft || laeuft.nr !== m.nr) {
      laeuft = m;
      ton.src = `audio/${zwei(m.nr)}.mp3`;
      $("#sp-titel").textContent = `${zwei(m.nr)} „${m.titel}“`;
      zeit.max = m.dauer; zeit.value = 0;
      spieler.hidden = false;
      if ("mediaSession" in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: m.titel, artist: "Topf, Deckel, ADHS" });
    }
    ton.play().catch((e) => { if (e.name !== "AbortError") $("#sp-titel").textContent = "Das Audio lädt gerade nicht. Bitte noch einmal tippen."; });
  }
  $("#liste").addEventListener("click", (e) => {
    const b = e.target.closest(".zeile");
    if (!b) return;
    const m = MOMENTE[b.dataset.nr - 1];
    if (!offen(m)) auf = auf === m.nr ? null : m.nr;
    else if (laeuft === m && !ton.paused) ton.pause();
    else { auf = m.nr; starte(m); }
    zeichne();
  });
  knopf.addEventListener("click", () => (ton.paused ? starte(laeuft) : ton.pause()));
  zeit.addEventListener("input", () => { ton.currentTime = zeit.value; });
  ["play", "pause", "ended"].forEach((n) => ton.addEventListener(n, zeichne));
  ton.addEventListener("loadedmetadata", () => { zeit.max = ton.duration; });
  ton.addEventListener("timeupdate", () => {
    zeit.value = ton.currentTime;
    const r = Math.max(0, Math.round((ton.duration || laeuft.dauer) - ton.currentTime));
    $("#sp-rest").textContent = `${Math.floor(r / 60)}:${zwei(r % 60)}`;
    const i = laeuft.teile.filter((t) => t.ab <= ton.currentTime).length - 1;
    document.querySelectorAll(`#m${laeuft.nr} .teile p`).forEach((p, j) => p.classList.toggle("jetzt", j === i && !ton.ended));
  });

  $("#suche").addEventListener("input", (e) => {
    const w = e.target.value.trim().toLowerCase().replace(/['‘`´]/g, "’");
    const n = /^\d+$/.test(w) ? Number(w) : 0;
    let treffer = 0;
    for (const m of MOMENTE) {
      const ja = !w || (n ? m.nr === n : `${m.titel} ${BEREICHE[m.b - 1]} ${m.teile.map((t) => t.k + " " + t.t).join(" ")} ${m.w.join(" ")}`.toLowerCase().includes(w));
      $(`#m${m.nr}`).hidden = !ja;
      treffer += ja;
    }
    document.querySelectorAll("#liste section").forEach((s) => { s.hidden = !s.querySelector("li:not([hidden])"); });
    $("#leer").hidden = treffer > 0;
    $("#leer").textContent = n ? "Die Nummern gehen von 1 bis 40." : "Dazu finden wir keinen Moment. Versucht ein anderes Wort oder die Nummer aus dem Buch.";
  });

  zeichne();
  const ziel0 = location.hash.match(/^#m?(\d{1,2})$/);   // z. B. …/partner/#18
  if (ziel0 && MOMENTE[ziel0[1] - 1]) { auf = Number(ziel0[1]); zeichne(); $(`#m${auf}`).scrollIntoView(); }
})();
