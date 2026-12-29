(() => {
  "use strict";
  // E-Book-Fassung: 8 Audios, direkt abspielbar. Speichert und liest nichts auf dem Geraet.
  const $ = (s) => document.querySelector(s);
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>';
  const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4.2v14H6zM13.8 5H18v14h-4.2z"/></svg>';
  const zwei = (n) => String(n).padStart(2, "0");
  const ton = $("#ton"), spieler = $("#spieler"), knopf = $("#sp-knopf"), zeit = $("#sp-zeit");
  let auf = null, laeuft = null;

  $("#liste").innerHTML = MOMENTE.map((m) => `
    <li id="m${m.nr}"><button class="zeile" type="button" data-nr="${m.nr}" aria-expanded="false">
      <span class="nr">${zwei(m.nr)}</span><span class="mitte"><span class="bereich">${m.bereich}</span><span class="satz">„${m.titel}“</span></span><span class="zeichen"></span></button>
      <div class="auf" hidden><div class="teile">${m.teile.map((t) => `<p><b>${t.k}:</b> ${t.t}</p>`).join("")}</div><p class="klein">Eure Absprache fürs nächste Mal steht im <span class="eb">E-Book</span> bei Moment ${zwei(m.nr)}.</p></div></li>`).join("");

  function zeichne() {
    const spielt = laeuft && !ton.paused;
    for (const m of MOMENTE) {
      const li = $(`#m${m.nr}`), b = li.firstElementChild, an = spielt && laeuft === m;
      b.setAttribute("aria-expanded", auf === m.nr);
      b.setAttribute("aria-label", `Audio ${m.nr}, ${m.titel} ${an ? "Anhalten" : "Abspielen"}`);
      b.lastElementChild.innerHTML = an ? PAUSE : PLAY;
      li.lastElementChild.hidden = auf !== m.nr;
    }
    knopf.innerHTML = spielt ? PAUSE : PLAY;
    knopf.setAttribute("aria-label", spielt ? "Anhalten" : "Abspielen");
  }
  function starte(m) {
    if (laeuft !== m) {
      laeuft = m;
      ton.src = `audio/${zwei(m.nr)}.mp3`;
      zeit.max = m.dauer; zeit.value = 0;
      spieler.hidden = false;
      if ("mediaSession" in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: m.titel, artist: "Topf, Deckel, ADHS" });
    } else if (ton.error) ton.load();
    $("#sp-titel").textContent = `${zwei(m.nr)} „${m.titel}“`;
    ton.play().catch((e) => { if (e.name !== "AbortError") $("#sp-titel").textContent = "Lädt gerade nicht. Bitte noch einmal tippen."; });
  }
  $("#liste").addEventListener("click", (e) => {
    const b = e.target.closest(".zeile");
    if (!b) return;
    const m = MOMENTE.find((x) => x.nr === Number(b.dataset.nr));
    if (laeuft === m && !ton.paused) ton.pause();
    else { auf = m.nr; starte(m); }
    zeichne();
  });
  knopf.addEventListener("click", () => (ton.paused ? starte(laeuft) : ton.pause()));
  zeit.addEventListener("input", () => { ton.currentTime = zeit.value; });
  ["play", "pause", "ended", "error"].forEach((n) => ton.addEventListener(n, zeichne));
  ton.addEventListener("loadedmetadata", () => { zeit.max = ton.duration; });
  ton.addEventListener("timeupdate", () => {
    zeit.value = ton.currentTime;
    const r = Math.max(0, Math.round((ton.duration || laeuft.dauer) - ton.currentTime));
    $("#sp-rest").textContent = `${Math.floor(r / 60)}:${zwei(r % 60)}`;
    const i = laeuft.teile.filter((t) => t.ab <= ton.currentTime).length - 1;
    document.querySelectorAll(`#m${laeuft.nr} .teile p`).forEach((p, j) => p.classList.toggle("jetzt", j === i && !ton.ended));
  });

  zeichne();
  const ziel = location.hash.match(/^#m?(\d{1,2})$/);   // z. B. …/partner-ebook/#18
  const m0 = ziel && MOMENTE.find((m) => m.nr === Number(ziel[1]));
  if (m0) { auf = m0.nr; zeichne(); $(`#m${auf}`).scrollIntoView(); }
})();
