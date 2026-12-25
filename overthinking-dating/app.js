"use strict";

const STORAGE_KEY = "overthinking-dating-state-v1";
const BACKUP_KEY = "overthinking-dating-sicherung-erste-ausgabe";
const STATE_VERSION = 2;
const content = window.OVERTHINKING_CONTENT;
if (!content || content.days?.length !== 21 || content.tools?.length !== 30 || content.sources?.length !== 52) {
  throw new Error("Die Buchinhalte fehlen oder sind unvollständig.");
}

const ROUTE_LABELS = Object.freeze({
  today: "Begleit-App zum Buch",
  check: "Die Ampel",
  days: "Das 21-Tage-Workbook",
  tools: "Die SOS-Toolbox",
  audios: "Audios für typische Situationen",
  sources: "Die Belege zum Buch",
  ausgabe: "Du hast die erste Ausgabe?"
});

// true, sobald die neu gesprochenen Dateien in audio/ liegen. Bis dahin laufen die alten Aufnahmen mit Hinweis.
const AUDIOS_NEU = true;
const AUDIO_EPISODES = Object.freeze([
  { number: 1, title: "Wenn die Nachricht ausbleibt", situation: "Für den Abend, an dem du alle paar Minuten aufs Display siehst.", duration: "2:25", oldDuration: "1:59", file: "v2-01-wenn-die-nachricht-ausbleibt.mp3", oldFile: "01-wenn-die-nachricht-ausbleibt.mp3", chapter: "Kapitel 1", tools: [1, 3] },
  { number: 2, title: "Online, aber keine Antwort", situation: "Wenn „online“ plötzlich wie eine Botschaft an dich aussieht.", duration: "1:52", oldDuration: "1:55", file: "v2-02-online-aber-keine-antwort.mp3", oldFile: "02-online-aber-keine-antwort.mp3", chapter: "Kapitel 7", tools: [15, 16] },
  { number: 3, title: "Wenn Ruhe wie Desinteresse wirkt", situation: "Wenn es ruhiger wird und du schon das Ende siehst.", duration: "1:55", oldDuration: "1:51", file: "v2-03-wenn-ruhe-wie-desinteresse-wirkt.mp3", oldFile: "03-wenn-ruhe-wie-desinteresse-wirkt.mp3", chapter: "Kapitel 8 und 10", tools: [18, 21] },
  { number: 4, title: "Bevor du noch einmal fragst", situation: "Wenn das Ja schon da war und die Frage trotzdem wiederkommt.", duration: "1:50", oldDuration: "1:51", file: "v2-04-bevor-du-noch-einmal-fragst.mp3", oldFile: "04-bevor-du-noch-einmal-fragst.mp3", chapter: "Kapitel 5", tools: [12, 11] },
  { number: 5, title: "Bevor du die wütende Nachricht sendest", situation: "Wenn der Satz fertig ist und dein Daumen schneller ist als du.", duration: "2:21", oldDuration: "1:46", file: "v2-05-bevor-du-die-wuetende-nachricht-sendest.mp3", oldFile: "05-bevor-du-die-wuetende-nachricht-sendest.mp3", chapter: "Kapitel 4", tools: [9, 10] },
  { number: 6, title: "Wenn du im Streit leer wirst", situation: "Wenn die Worte weg sind und du nur noch nickst.", duration: "2:08", oldDuration: "1:52", file: "v2-06-wenn-du-im-streit-leer-wirst.mp3", oldFile: "06-wenn-du-im-streit-leer-wirst.mp3", chapter: "Kapitel 3", tools: [8, 7, 6] },
  { number: 7, title: "Ein Bedürfnis ohne Angriff aussprechen", situation: "Für das Gespräch, das du morgen führen willst.", duration: "1:59", oldDuration: "1:55", file: "v2-07-ein-beduerfnis-ohne-angriff-aussprechen.mp3", oldFile: "07-ein-beduerfnis-ohne-angriff-aussprechen.mp3", chapter: "Kapitel 11", tools: [23, 24] }
]);

const CHECK_QUESTIONS = Object.freeze([
  { key: "tempo", label: "Tempo der Gedanken", options: [
    { color: "gelb", title: "Es rast", text: "Alles dreht sich um eine Erklärung, und die fühlt sich zwingend an." },
    { color: "rot", title: "Zäh oder leer", text: "Ich fühle wenig, alles ist gleich weit weg." },
    { color: "gruen", title: "Beweglich", text: "Ich halte mehrere Erklärungen für möglich." }
  ]},
  { key: "atem", label: "Atem", options: [
    { color: "gelb", title: "Oben in der Brust", text: "Er ist kurz und angespannt." },
    { color: "rot", title: "Flach", text: "Ich merke ihn kaum." },
    { color: "gruen", title: "Bis in den Bauch", text: "Er geht von selbst." }
  ]},
  { key: "spannung", label: "Kiefer und Schultern", options: [
    { color: "gelb", title: "Fest", text: "Der Kiefer ist hart, Schultern oder Bauch sind angespannt." },
    { color: "rot", title: "Weit weg", text: "Ich spüre meinen Körper kaum." },
    { color: "gruen", title: "Locker", text: "Ich kann die Schultern fallen lassen." }
  ]},
  { key: "impuls", label: "Drang", options: [
    { color: "gelb", title: "Sofort etwas tun", text: "Fragen, nachsehen oder schreiben." },
    { color: "rot", title: "Gar nichts mehr", text: "Ich sage „ist schon okay“ und meine nichts damit." },
    { color: "gruen", title: "Ich kann warten", text: "Ich könnte auch eine Antwort hören, die mir nicht gefällt." }
  ]}
]);

const DEFAULT_STATE = Object.freeze({
  version: STATE_VERSION,
  currentDay: 1,
  selectedDay: null,
  completedDays: [],
  favoriteTools: [],
  usedTools: [],
  dayNotes: {},
  dayReflections: {},
  dayFields: {},
  toolEntries: {},
  archive: null,
  drafts: { unsent: "" },
  checkDraft: {},
  lastCheck: null,
  checkHistory: [],
  timers: {},
  reminderTime: "20:00"
});

const app = document.querySelector("#app");
const toast = document.querySelector("#toast");
const settingsDialog = document.querySelector("#settings-dialog");
const toolDialog = document.querySelector("#tool-dialog");
const toolDialogContent = document.querySelector("#tool-dialog-content");
const confirmDialog = document.querySelector("#confirm-dialog");
let state = loadState();
let deferredInstallPrompt = null;
let toolFilter = "all";
let toolQuery = "";
let sourceQuery = "";
let sourceChapter = "all";
let toastTimer = null;

function cloneDefault() {
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

// Als Funktionen, nicht als const: loadState() läuft schon weiter oben beim Start
function isObject(value) { return Boolean(value) && typeof value === "object" && !Array.isArray(value); }
function asObject(value) { return isObject(value) ? value : {}; }
function asList(value) { return Array.isArray(value) ? value : []; }
function numbersUpTo(value, max) { return [...new Set(asList(value).map(Number))].filter((n) => Number.isInteger(n) && n >= 1 && n <= max).sort((a, b) => a - b); }

function normalizeState(saved) {
  return {
    ...cloneDefault(),
    ...saved,
    completedDays: numbersUpTo(saved.completedDays, 21),
    favoriteTools: numbersUpTo(saved.favoriteTools, 30),
    usedTools: numbersUpTo(saved.usedTools, 30),
    checkHistory: asList(saved.checkHistory),
    drafts: { ...DEFAULT_STATE.drafts, ...asObject(saved.drafts) },
    dayNotes: asObject(saved.dayNotes),
    dayReflections: asObject(saved.dayReflections),
    dayFields: asObject(saved.dayFields),
    toolEntries: asObject(saved.toolEntries),
    checkDraft: asObject(saved.checkDraft),
    timers: asObject(saved.timers),
    selectedDay: Number.isInteger(saved.selectedDay) && content.days[saved.selectedDay - 1] ? saved.selectedDay : null,
    lastCheck: ["gelb", "rot", "gruen"].includes(asObject(saved.lastCheck).color) ? saved.lastCheck : null
  };
}

function entryText(entry) {
  const parts = typeof entry === "string" ? [entry] : Object.values(asObject(entry));
  return parts.filter((part) => typeof part === "string" && part.trim()).join("\n");
}

// Stand der ersten Ausgabe (22 Tools) einmalig auf die neue Zählung bringen
function migrateState(saved) {
  if (Number(saved.version) >= STATE_VERSION) return saved;
  const target = Object.fromEntries(content.firstEdition.tools.map((tool) => [tool.number, tool.to]));
  const mapList = (list) => numbersUpTo(numbersUpTo(list, 22).map((n) => target[n]).filter(Boolean), 30);
  const mapKeys = (object) => Object.fromEntries(Object.entries(asObject(object)).filter(([n]) => target[n]).map(([n, value]) => [target[n], value]));
  const archive = { tools: {}, days: {} };
  for (const tool of content.firstEdition.tools) {
    const text = entryText(asObject(saved.toolEntries)[tool.number]);
    if (!tool.to && text) archive.tools[tool.number] = text;
  }
  for (const day of content.firstEdition.days) {
    const answer = entryText(asObject(saved.dayReflections)[day.number]);
    const note = entryText(asObject(saved.dayNotes)[day.number]);
    if (answer || note) archive.days[day.number] = { answer, note };
  }
  const timers = Object.fromEntries(Object.entries(mapKeys(saved.timers)).filter(([, timer]) => isObject(timer) && !timer.finished && timer.endAt > Date.now()));
  const hasArchive = Object.keys(archive.tools).length + Object.keys(archive.days).length > 0;
  return {
    ...saved,
    version: STATE_VERSION,
    favoriteTools: mapList(saved.favoriteTools),
    usedTools: mapList(saved.usedTools),
    toolEntries: mapKeys(saved.toolEntries),
    timers,
    dayNotes: {},
    dayReflections: {},
    dayFields: {},
    archive: hasArchive ? archive : null
  };
}

function loadState() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    const saved = JSON.parse(raw || "null");
    if (!isObject(saved)) return cloneDefault();
    const next = normalizeState(migrateState(saved));
    if (!(Number(saved.version) >= STATE_VERSION)) {
      if (!localStorage.getItem(BACKUP_KEY)) localStorage.setItem(BACKUP_KEY, raw);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
    return next;
  } catch (error) {
    console.error("Gespeicherter Stand nicht lesbar", error);
    try { if (raw && !localStorage.getItem(BACKUP_KEY)) localStorage.setItem(BACKUP_KEY, raw); } catch { /* Speicher nicht verfügbar */ }
    return cloneDefault();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
  })[character]);
}

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-visible");
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function routeFromHash() {
  const route = location.hash.replace(/^#/, "").split("/")[0];
  return ROUTE_LABELS[route] ? route : "today";
}

function go(route) {
  if (location.hash === `#${route}`) render();
  else location.hash = route;
  requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0 }));
}

function setActiveNavigation(route) {
  document.querySelectorAll("[data-nav]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.nav === route);
    if (button.dataset.nav === route) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  document.querySelector("#route-label").textContent = ROUTE_LABELS[route] || "Begleit-App";
}

function completedCount() {
  return new Set(state.completedDays.map(Number)).size;
}

function nextOpenDay() {
  return content.days.find((day) => !state.completedDays.includes(day.number))?.number || 21;
}

function render() {
  const route = routeFromHash();
  setActiveNavigation(route);
  const renderers = { today: renderToday, check: renderCheck, days: renderDays, tools: renderTools, audios: renderAudios, sources: renderSources, ausgabe: renderFirstEdition };
  app.innerHTML = `<section class="view">${renderers[route]()}</section>`;
  app.dataset.currentRoute = route;
  if (route === "sources") renderSourceList();
  tickTimers();
}

function resultCopy(color) {
  return {
    gruen: {
      label: "Grün",
      title: "Du kannst es ansprechen.",
      text: "Einmal und mit einem Satz, der nichts unterstellt.",
      quotes: [["In der Beziehung", "„Du warst heute stiller als sonst. Ist etwas, oder war es einfach ein langer Tag?“"], ["Beim Kennenlernen", "„Ich habe ein paar Tage nichts von dir gehört. Hast du am Wochenende Lust auf ein Treffen?“"]],
      tools: [[21, "Wenn du nicht weißt, ob es Kopfkino ist"], [24, "Für ein größeres Thema"], [26, "Wenn die Antwort ausweicht"], [29, "Wenn du für später vorsorgen willst"]]
    },
    gelb: {
      label: "Gelb",
      title: "Ein Tool, dann eine Stunde.",
      text: "Frag jetzt nicht, sieh nicht nach und schreib nicht. Mach ein Tool zu Ende. Danach wartest du eine Stunde, auch wenn es dir schon besser geht.",
      tools: [[1, "Wenn du nicht weißt, womit anfangen"], [9, "Wenn du wütend bist"], [13, "Wenn deine Hand schon zum Handy geht"], [12, "Wenn dein Kopf Erklärungen liefert"]]
    },
    rot: {
      label: "Rot",
      title: "Kein Gespräch. Bewegung und Wärme.",
      text: "Du musst jetzt nichts klären. Danach kann es anfangen zu rasen. Dann bist du auf Gelb und nimmst das lange Ausatmen.",
      tools: [[7, "Wenn du aufstehen kannst"], [2, "Wenn du kurz allein bist"], [6, "Wenn du am Tisch sitzen bleibst"], [8, "Wenn jemand eine Antwort will"]]
    }
  }[color];
}

function renderToday() {
  const done = completedCount();
  const nextDay = nextOpenDay();
  const last = state.lastCheck ? resultCopy(state.lastCheck.color) : null;
  return `
    <div class="home-grid">
      <article class="book-card">
        <img class="book-cover" src="assets/book-cover-v2.jpg" width="640" height="907" alt="Buchcover: Overthinking beim Dating und in Beziehungen, Lea Hoffmann">
        <div class="book-card-copy">
          <p class="eyebrow">Begleit-App zum Buch</p>
          <h2>Raus aus dem Gedankenkarussell</h2>
          <p>Overthinking beim Dating und in Beziehungen, von Lea Hoffmann. Hier hast du die Ampel, alle 30 Tools und die 21 Tage zur Hand.</p>
        </div>
      </article>

      <article class="glass-card hero-card">
        <p class="eyebrow">Erst die Farbe, dann das Tool</p>
        <h1>Rast es in dir, oder ist alles leer?</h1>
        ${quickColors()}
        ${last ? `<div class="state-summary"><span class="state-dot ${state.lastCheck.color}"></span><strong>${last.label}</strong><span class="quiet-copy">zuletzt geprüft</span></div>` : ""}
        <div class="button-row">
          <button class="button primary" type="button" data-new-check>Unsicher? Vier kurze Fragen</button>
          ${last ? `<button class="button secondary" type="button" data-tool="${last.tools[0][0]}">Tool ${last.tools[0][0]} öffnen</button>` : ""}
        </div>
      </article>

      <article class="glass-card quick-note">
        <p class="eyebrow">Dein nächster Schritt</p>
        <h3>Tag ${nextDay} · ${escapeHtml(content.days[nextDay - 1].title)}</h3>
        <div class="progress-line" style="--progress:${Math.round(done / 21 * 100)}%"><span></span></div>
        <p class="progress-copy">${done} von 21 Tagen markiert. Auslassen bricht nichts ab.</p>
        <button class="button secondary" type="button" data-day="${nextDay}">Tag ${nextDay} öffnen</button>
      </article>

      <article class="glass-card quick-note">
        <p class="eyebrow">Tool 10</p>
        <h3>Ungesendet</h3>
        <p>Schreib den einen Satz hierhin statt in den Chat. Niemand bekommt ihn. Morgen um zehn liest du ihn noch einmal.</p>
        <textarea data-draft="unsent" aria-label="Ungesendeter Nachrichtenentwurf" placeholder="Hier darf es stehen, ohne gesendet zu werden …">${escapeHtml(state.drafts.unsent)}</textarea>
        <div class="button-row"><button class="text-button" type="button" data-clear-draft="unsent">Entwurf leeren</button></div>
        <p class="save-hint">Automatisch nur in diesem Browser gespeichert</p>
      </article>

      <article class="glass-card audio-callout">
        <div>
          <p class="eyebrow">Sieben kurze Audios</p>
          <h3>Wenn Lesen gerade zu viel ist</h3>
          <p>Such dir die Situation aus, in der du gerade steckst, und hör zu.</p>
        </div>
        <button class="button primary" type="button" data-route="audios">Audios für typische Situationen</button>
      </article>
    </div>`;
}

function quickColors() {
  return `<div class="quick-colors">
    ${[["gelb", "Es rast", "Gelb"], ["rot", "Alles ist leer", "Rot"], ["gruen", "Beides nicht", "Grün, wenn du mehrere Erklärungen für möglich hältst"]].map(([color, title, text]) => `<button class="choice ${color}" type="button" data-quick-color="${color}"><span><strong>${title}</strong><span>${text}</span></span></button>`).join("")}
  </div>`;
}

function renderCheck() {
  const answered = Object.keys(state.checkDraft).filter((key) => state.checkDraft[key]).length;
  const result = state.lastCheck && (state.lastCheck.quick || JSON.stringify(state.lastCheck.answers) === JSON.stringify(state.checkDraft));
  if (result && state.lastCheck.quick) return renderCheckResult(state.lastCheck.color) + safetyCard();
  return `
    <div class="check-intro">
      <p class="eyebrow">Die Ampel · Kapitel 1 im Buch</p>
      <h1>Erst die Farbe, dann das Tool</h1>
      <p class="lede">Tippe an, was gerade am ehesten passt. Im Zweifel gilt das Erste, das dir einfällt.</p>
      <p class="quiet-copy">Benutz die Ampel höchstens zweimal am Tag und nur, wenn du gerade etwas tun willst. Sie ist kein Test und keine Diagnose.</p>
    </div>
    <div class="check-grid">
      ${CHECK_QUESTIONS.map((question, index) => `
        <article class="check-card">
          <header><span class="check-index">${index + 1}</span><h3>${question.label}</h3></header>
          <div class="choice-grid">
            ${question.options.map((option) => `
              <button class="choice ${option.color} ${state.checkDraft[question.key] === option.color ? "is-selected" : ""}" type="button" data-check-key="${question.key}" data-check-color="${option.color}" aria-pressed="${state.checkDraft[question.key] === option.color}">
                <span><strong>${option.title}</strong><span>${option.text}</span></span>
              </button>`).join("")}
          </div>
        </article>`).join("")}
    </div>
    <div class="check-actions">
      <span class="quiet-copy">${answered} von 4 beantwortet</span>
      <button class="button primary" type="button" data-evaluate-check ${answered < 4 ? "disabled" : ""}>Einordnen</button>
    </div>
    ${result ? renderCheckResult(state.lastCheck.color) : ""}
    ${safetyCard()}`;
}

function renderCheckResult(color) {
  const copy = resultCopy(color);
  return `
    <article class="glass-card check-result ${color}">
      <p class="result-kicker">${copy.label}</p>
      <h2>${copy.title}</h2>
      <p>${copy.text}</p>
      ${(copy.quotes || []).map(([label, quote]) => `<p class="tool-quote"><small>${label}</small>${quote}</p>`).join("")}
      <div class="tool-suggestions">
        ${copy.tools.map(([number, hint]) => `<button class="suggestion" type="button" data-tool="${number}"><small>${hint}</small><strong>Tool ${number} · ${escapeHtml(content.tools[number - 1].title)}</strong></button>`).join("")}
      </div>
      ${color === "gelb" ? `<section class="hour-block">
        <h3>Danach: eine Stunde</h3>
        <p>Leg das Handy in einen anderen Raum, wenn es geht, und nimm dir etwas vor, bei dem du denken musst. Die App klingelt nicht, stell dir dafür den Küchenwecker.</p>
        ${timerBlock("stunde", 3600, "1 Stunde")}
        <h3>Nach der Stunde: die Kontrollfrage</h3>
        <p class="tool-quote">„Will ich fragen, damit das Gefühl aufhört?“</p>
        <details><summary>Ja</summary><p>Dann fragst du heute nicht mehr. Stell dir die Frage morgen Vormittag noch einmal. Willst du es dann immer noch wissen, fragst du, einmal.</p></details>
        <details><summary>Nein, ich will wirklich wissen, was los ist</summary><p>Dann bist du auf Grün und kannst es ansprechen.</p><button class="button secondary" type="button" data-quick-color="gruen">Weiter zu Grün</button></details>
      </section>` : ""}
      <div class="button-row" style="margin-top:1rem"><button class="text-button" type="button" data-new-check>Neu prüfen</button></div>
    </article>`;
}

function safetyCard() {
  return `<article class="glass-card safety-card"><strong>Wenn es mehr ist als ein schwerer Abend</strong><p class="quiet-copy">Die App ersetzt keine ärztliche oder psychotherapeutische Behandlung. Erste Adresse ist deine Hausarztpraxis, Therapieplätze vermittelt in Deutschland die <a href="tel:116117">116117</a>. TelefonSeelsorge, rund um die Uhr, kostenfrei und anonym: <a href="tel:08001110111">0800 111 0 111</a>, <a href="tel:08001110222">0800 111 0 222</a> oder <a href="tel:116123">116 123</a>. Bedroht oder kontrolliert dich jemand: Hilfetelefon <a href="tel:116016">116 016</a> für Frauen, <a href="tel:08001239900">0800 123 99 00</a> für Männer. In akuter Gefahr <a href="tel:110">110</a>, bei Lebensgefahr <a href="tel:112">112</a>.</p></article>`;
}

function setQuickColor(color) {
  clearFinishedTimer("stunde");
  const check = { color, quick: true, at: new Date().toISOString() };
  state.checkDraft = {};
  state.lastCheck = check;
  state.checkHistory = [check, ...state.checkHistory].slice(0, 30);
  saveState();
  go("check");
}

function evaluateCheck() {
  const answers = CHECK_QUESTIONS.map((question) => state.checkDraft[question.key]);
  if (answers.some((answer) => !answer)) return;
  clearFinishedTimer("stunde");
  const counts = answers.reduce((all, color) => ({ ...all, [color]: (all[color] || 0) + 1 }), {});
  let color = "gelb";
  if ((counts.rot || 0) >= 2) color = "rot";
  else if ((counts.gelb || 0) >= 2) color = "gelb";
  else if ((counts.gruen || 0) >= 2) color = "gruen";
  const check = { color, answers: { ...state.checkDraft }, at: new Date().toISOString() };
  state.lastCheck = check;
  state.checkHistory = [check, ...state.checkHistory].slice(0, 30);
  saveState();
  render();
  requestAnimationFrame(() => document.querySelector(".check-result")?.scrollIntoView({ behavior: "smooth", block: "center" }));
}

function renderDays() {
  if (state.selectedDay) return renderDayDetail(Number(state.selectedDay));
  const done = completedCount();
  const weeks = [1, 2, 3];
  return `
    <div>
      <p class="eyebrow">Das Workbook im Buch</p>
      <h1>Das 21-Tage-Workbook</h1>
      <p class="lede">Ein kleiner Schritt am Tag, wenige Minuten. Tag 7 und Tag 14 sind Ruhetage. Lässt du einen Tag aus, machst du am nächsten dort weiter.</p>
    </div>
    <article class="glass-card days-summary">
      <div class="days-progress"><strong>${done}</strong><span>von 21 Tagen markiert</span></div>
      <div class="progress-line" style="--progress:${Math.round(done / 21 * 100)}%"><span></span></div>
      <div class="day-grid">
        ${content.days.map((day) => `<button class="day-cell ${state.completedDays.includes(day.number) ? "is-done" : ""} ${state.currentDay === day.number ? "is-current" : ""}" type="button" data-day="${day.number}" aria-label="Tag ${day.number}: ${escapeHtml(day.title)}">${day.number}</button>`).join("")}
      </div>
    </article>
    <div class="week-list">
      ${weeks.map((week) => `
        <section class="glass-card week-block">
          <p class="eyebrow">Woche ${week}</p>
          <h2>${escapeHtml(content.days.find((day) => day.week === week).weekTitle)}</h2>
          <div class="week-days">
            ${content.days.filter((day) => day.week === week).map((day) => `
              <button class="week-day ${state.completedDays.includes(day.number) ? "is-done" : ""}" type="button" data-day="${day.number}">
                <span class="week-day-number">${day.number}</span><span><strong>${escapeHtml(day.title)}</strong><small>${day.restDay ? "Ruhetag" : escapeHtml(day.chapter)}</small></span><span class="week-day-status">${state.completedDays.includes(day.number) ? "✓" : "→"}</span>
              </button>`).join("")}
          </div>
        </section>`).join("")}
    </div>`;
}



function renderDayDetail(number) {
  const day = content.days[number - 1];
  const done = state.completedDays.includes(number);
  return `
    <button class="text-button" type="button" data-days-overview>← Alle 21 Tage</button>
    <article class="glass-card day-detail">
      <div class="day-detail-head"><div><p class="eyebrow">Woche ${day.week} · ${escapeHtml(day.weekTitle)}</p><h1>Tag ${day.number} · ${escapeHtml(day.title)}</h1></div>${day.restDay ? '<span class="day-badge">Ruhetag</span>' : ""}</div>
      <span class="chapter-link">Im Buch: ${escapeHtml(day.chapter)}</span>
      <section class="day-section"><h3>Darum geht es</h3><p>${escapeHtml(day.impulse)}</p><p class="benefit">${escapeHtml(day.impulseBenefit)}</p></section>
      <section class="day-section"><h3>Dein Schritt</h3><p>${escapeHtml(day.exercise)}</p><p class="benefit">${escapeHtml(day.exerciseBenefit)}</p>
        <div class="audio-tools">${number === 1 ? '<button class="chip" type="button" data-route="check">Ampel öffnen</button>' : ""}${day.tools.map((tool) => `<button class="chip" type="button" data-tool="${tool}">Tool ${tool} · ${escapeHtml(content.tools[tool - 1].title)}</button>`).join("")}${number === 21 ? '<button class="chip" type="button" data-route="tools">Alle 30 Tools</button>' : ""}</div></section>
      <section class="day-reflection">
        <h3>Zum Ausfüllen</h3>
        ${day.fields.map((label, index) => `<label for="field-${number}-${index}">${escapeHtml(label)}</label><textarea class="short" rows="1" id="field-${number}-${index}" data-day-field="${number}" data-field-index="${index}">${escapeHtml(asObject(state.dayFields[number])[index] || "")}</textarea>`).join("")}
      </section>
      <section class="day-reflection">
        <label for="reflection-${number}"><strong>Frage für den Abend:</strong> ${escapeHtml(day.reflection)}</label>
        <textarea id="reflection-${number}" data-day-reflection="${number}" placeholder="Weißt du nichts, lass es leer.">${escapeHtml(state.dayReflections[number] || "")}</textarea>
        <p class="benefit">${escapeHtml(day.reflectionBenefit)}</p>
        <p class="save-hint">Automatisch nur in diesem Browser gespeichert</p>
      </section>
      <div class="button-row" style="margin-top:1rem"><button class="button ${done ? "secondary" : "primary"}" type="button" data-complete-day="${number}">${done ? "Markierung entfernen" : "Diesen Tag markieren"}</button></div>
      <div class="day-nav"><button class="button ghost" type="button" data-day="${Math.max(1, number - 1)}" ${number === 1 ? "disabled" : ""}>← Tag ${number - 1}</button><button class="button ghost" type="button" data-day="${Math.min(21, number + 1)}" ${number === 21 ? "disabled" : ""}>Tag ${number + 1} →</button></div>
    </article>`;
}

function toolStates(number) {
  return [content.tools[number - 1].color];
}

function stateLabel(color) {
  return color === "gruen" ? "Grün" : color === "gelb" ? "Gelb" : "Rot";
}

function toolMatches(tool) {
  const filterMatch = toolFilter === "all" || (toolFilter === "favorites" ? state.favoriteTools.includes(tool.number) : toolStates(tool.number).includes(toolFilter));
  const haystack = `${tool.number} ${tool.title} ${tool.summary} ${tool.when} Kapitel ${tool.chapter} ${tool.chapterTitle}`.toLowerCase();
  return filterMatch && haystack.includes(toolQuery.toLowerCase());
}

function renderTools() {
  const tools = content.tools.filter(toolMatches);
  return `
    <div><p class="eyebrow">Alle 30 Tools aus dem Buch</p><h1>Die SOS-Toolbox</h1><p class="lede">Such deine Farbe, nimm ein Tool und mach es zu Ende.</p>
      <details class="star-info"><summary>Was die Sterne heißen</summary><p class="quiet-copy">★★★ Es gibt kontrollierte Studien oder Auswertungen mehrerer Studien. ★★ Das Prinzip dahinter ist belegt. ★ Erfahrung, bisher ohne Studie.</p></details>
      <button class="text-button" type="button" data-route="ausgabe">Andere Nummern in deinem Buch? Du hast die erste Ausgabe</button></div>
    <input id="tool-search" type="search" value="${escapeHtml(toolQuery)}" placeholder="Tool suchen" aria-label="Tools durchsuchen" style="margin-top:1rem">
    <div class="filter-bar" aria-label="Tools filtern">
      ${[["all","Alle"],["gelb","Gelb"],["rot","Rot"],["gruen","Grün"],["favorites","Favoriten"]].map(([value,label]) => `<button class="chip ${toolFilter === value ? "is-active" : ""}" type="button" data-tool-filter="${value}">${label}</button>`).join("")}
    </div>
    <div class="tool-grid" id="tool-list">${renderToolCards(tools)}</div>`;
}

function renderToolCards(tools) {
  if (!tools.length) return '<p class="quiet-copy">Kein passendes Tool gefunden.</p>';
  const grouped = ["gelb", "rot", "gruen"].includes(toolFilter);
  const sorted = grouped ? [...tools].sort((x, y) => x.order - y.order) : tools;
  return sorted.map((tool, index) => `
    ${grouped && tool.group && tool.group !== sorted[index - 1]?.group ? `<h2 class="tool-group">${escapeHtml(tool.group)}</h2>` : ""}
    <article class="tool-card">
      <span class="tool-number">${tool.number}</span>
      <div>
        <h3>${escapeHtml(tool.title)}</h3>
        <p>${escapeHtml(tool.summary)}</p>
        <div class="tool-meta"><span class="evidence" aria-label="${tool.stars} von 3 Sternen">${"★".repeat(tool.stars)}${"☆".repeat(3 - tool.stars)}</span>${toolStates(tool.number).map((color) => `<span class="state-pill ${color}">${stateLabel(color)}</span>`).join("")}</div>
        <button class="tool-open" type="button" data-tool="${tool.number}">Anwenden</button>
      </div>
      <button class="favorite-button ${state.favoriteTools.includes(tool.number) ? "is-active" : ""}" type="button" data-favorite-tool="${tool.number}" aria-label="${state.favoriteTools.includes(tool.number) ? "Aus Favoriten entfernen" : "Als Favorit markieren"}" aria-pressed="${state.favoriteTools.includes(tool.number)}">★</button>
    </article>`).join("");
}

function renderAudios() {
  return `
    <div class="audio-intro">
      <p class="eyebrow">Sieben kurze Audios</p>
      <h1>Audios für typische Situationen</h1>
      <p class="lede">Such dir aus, was gerade passiert. Jedes Audio führt dich durch einen ersten Schritt und nennt das passende Kapitel und die Tools.</p>
      <p class="quiet-copy">Die Audios starten nur nach deinem Tipp. Beim ersten Start wird das Audio auch für später ohne Internet gespeichert.</p>
      ${AUDIOS_NEU ? "" : '<p class="quiet-copy"><strong>Hinweis:</strong> Gesprochen werden noch die Nummern der ersten Ausgabe. Es gelten die Nummern, die unter dem Audio stehen.</p>'}
    </div>
    <div class="audio-grid">
      ${AUDIO_EPISODES.map((episode) => {
        const episodeTools = episode.tools.map((number) => content.tools[number - 1]);
        return `
          <article class="glass-card audio-card">
            <header class="audio-card-head">
              <span class="audio-number">${episode.number}</span>
              <div><h2>${escapeHtml(episode.title)}</h2><p class="audio-card-copy">${escapeHtml(episode.situation)}</p></div>
              <span class="audio-duration">${AUDIOS_NEU ? episode.duration : episode.oldDuration} Min.</span>
            </header>
            <audio class="audio-player" controls preload="metadata" src="audio/${escapeHtml(AUDIOS_NEU ? episode.file : episode.oldFile)}" aria-label="Audio ${episode.number}: ${escapeHtml(episode.title)}">Dein Browser kann dieses Audio nicht abspielen.</audio>
            <p class="audio-reference"><strong>Im Buch:</strong> ${episode.chapter} · ${episodeTools.map((tool) => `Tool ${tool.number} „${escapeHtml(tool.title)}“`).join(" · ")}</p>
            <div class="audio-tools">${episodeTools.map((tool) => `<button class="chip" type="button" data-tool="${tool.number}">Tool ${tool.number} öffnen</button>`).join("")}</div>
          </article>`;
      }).join("")}
    </div>`;
}

function renderSources() {
  return `
    <div><p class="eyebrow">${content.sources.length} wissenschaftliche Arbeiten</p><h1>Die Belege zum Buch</h1><p class="lede">Alle Studien aus dem Buch, nach Kapiteln, mit Link zur Arbeit.</p></div>
    <div class="sources-toolbar">
      <input id="source-search" type="search" value="${escapeHtml(sourceQuery)}" placeholder="Name, Titel oder Zeitschrift suchen" aria-label="Belege durchsuchen">
      <select id="source-chapter" aria-label="Nach Kapitel filtern"><option value="all">Alle Kapitel</option>${Object.entries(content.chapters).map(([number, title]) => `<option value="${number}" ${String(sourceChapter) === number ? "selected" : ""}>${number} · ${escapeHtml(title)}</option>`).join("")}</select>
    </div>
    <p class="source-count" id="source-count"></p>
    <div class="source-list" id="source-list"></div>
    ${safetyCard()}`;
}

function renderFirstEdition() {
  const first = content.firstEdition;
  const archive = state.archive;
  const row = (tool) => {
    const now = content.tools[(tool.to || tool.near) - 1];
    return `<li class="edition-row"><span class="edition-old">${tool.number}</span><div><small>${escapeHtml(tool.title)}</small>
      ${tool.to ? `<button class="edition-new" type="button" data-tool="${now.number}">Jetzt Tool ${now.number} · ${escapeHtml(now.title)}</button>` : `<p>${escapeHtml(tool.summary)}</p><button class="edition-new" type="button" data-tool="${now.number}">Gibt es nicht mehr. Am nächsten kommt Tool ${now.number} · ${escapeHtml(now.title)}</button>`}</div></li>`;
  };
  const tools = first.tools.filter((tool) => archive?.tools?.[tool.number]);
  const days = first.days.filter((day) => archive?.days?.[day.number]);
  return `
    <div><p class="eyebrow">Alte und neue Nummern</p><h1>Du hast die erste Ausgabe?</h1>
      <p class="lede">Steht in deinem Buch etwas von 22 Tools, dann such links deine Nummer. Daneben steht, wo das Tool in dieser App zu finden ist.</p>
      <p class="quiet-copy">Favoriten, Eintragungen und Häkchen sind schon umgezogen. Die 21 Tage in der App folgen der neuen Ausgabe, deshalb heißen sie anders als in deinem Buch.</p></div>
    <ol class="edition-list glass-card">${first.tools.map(row).join("")}</ol>
    ${tools.length || days.length ? `<section class="glass-card edition-archive"><h2>Deine Notizen aus der ersten Ausgabe</h2>
      ${tools.map((tool) => `<h3>Tool ${tool.number} · ${escapeHtml(tool.title)}</h3><p class="archive-text">${escapeHtml(archive.tools[tool.number])}</p>`).join("")}
      ${days.map((day) => `<h3>Tag ${day.number} · ${escapeHtml(day.title)}</h3><p class="quiet-copy">${escapeHtml(day.reflection)}</p><p class="archive-text">${escapeHtml([archive.days[day.number].answer, archive.days[day.number].note].filter(Boolean).join("\n"))}</p>`).join("")}</section>` : ""}
    <button class="button secondary" type="button" data-route="tools">Zu den 30 Tools</button>`;
}

function renderSourceList() {
  const list = document.querySelector("#source-list");
  if (!list) return;
  const query = sourceQuery.trim().toLowerCase();
  const filtered = content.sources.filter((source) => {
    const chapterMatch = sourceChapter === "all" || source.chapters.includes(Number(sourceChapter));
    return chapterMatch && source.citation.toLowerCase().includes(query);
  });
  document.querySelector("#source-count").textContent = `${filtered.length} von ${content.sources.length} Belegen`;
  list.innerHTML = filtered.map((source) => `
    <article class="source-card">
      <p>${escapeHtml(source.citation)}</p>
      <div class="source-meta"><span class="source-chapters">Kapitel ${source.chapters.join(", ")}</span><a class="source-link" href="${escapeHtml(source.url)}" target="_blank" rel="noopener">Zur Arbeit ↗</a></div>
    </article>`).join("") || '<p class="quiet-copy">Keine Belege gefunden.</p>';
}

function getToolEntry(number, key = "text") {
  const entry = state.toolEntries[number];
  if (entry && typeof entry === "object") return entry[key] || "";
  return key === "text" && typeof entry === "string" ? entry : "";
}

function toolField(number, key, label, type = "textarea", placeholder = "") {
  const value = getToolEntry(number, key);
  const attributes = `data-tool-field="${number}" data-tool-key="${key}"`;
  if (type === "check") return `<label class="check-line"><input type="checkbox" ${attributes} ${value ? "checked" : ""}><span>${label}</span></label>`;
  if (type === "input" || type === "date") return `<label>${label}<input type="${type === "date" ? "date" : "text"}" ${attributes} value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}"></label>`;
  return `<label>${label}<textarea ${attributes} placeholder="${escapeHtml(placeholder)}">${escapeHtml(value)}</textarea></label>`;
}

function endDateHint() {
  const start = getToolEntry(28, "sent");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return "Trag das Datum ein, dann rechnet die App die zehn Tage aus.";
  const plus = (days) => { const date = new Date(`${start}T12:00:00`); date.setDate(date.getDate() + days); return date.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }); };
  return `Einmal nachfassen: ${plus(3)}. Enddatum: ${plus(10)}.`;
}

function waveHint() {
  const running = state.timers[4]?.finished ? null : state.timers[4];
  const end = running ? new Date(running.endAt) : new Date(Date.now() + 2400000);
  const clock = (date) => date.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  return `„Es ist ${clock(new Date(end.getTime() - 2400000))} Uhr. Bis ${clock(end)} Uhr kann es schlimmer werden. Danach lässt das Stresshormon nach.“`;
}

const BREATH = Object.freeze({ 1: [4, 8, "Ausatmen"], 2: [4, 8, "Summen"], 9: [4, 6, "Ausatmen"] });

function timerBlock(key, duration, label, mode = "timer") {
  return `<div class="timer-orb"><strong data-timer-readout="${key}">${formatTime(duration)}</strong><small data-timer-stage="${key}">${label}</small></div><div class="button-row"><button class="button primary" type="button" data-start-timer="${key}" data-duration="${duration}" data-mode="${mode}">Starten</button><button class="button secondary" type="button" data-reset-timer="${key}">Zurücksetzen</button></div>`;
}

function renderToolAction(tool) {
  const n = tool.number;
  const lines = (heading, ...fields) => `<h3>${heading}</h3>${fields.join("")}`;
  switch (n) {
    case 1: return `<h3>Zehn Atemzüge</h3>${timerBlock(n, 120, "4 ein, 8 aus", "breath")}`;
    case 2: return `<h3>Fünf lange Töne</h3>${timerBlock(n, 60, "Ein, dann summen", "breath")}`;
    case 3: return lines("Was offen ist", toolField(n, "text", "Das weiß ich gerade nicht", "textarea"));
    case 4: return `<h3>Sag dir beide Zeiten laut</h3><p class="tool-quote" data-wave>${waveHint()}</p>${timerBlock(n, 2400, "40 Minuten")}`;
    case 5: return `<h3>Zehn Minuten liegen</h3><p>Starte die Zeit und leg das Handy in einen anderen Raum. Die App klingelt nicht.</p>${timerBlock(n, 600, "10 Minuten")}`;
    case 6: return `<h3>Eine Minute</h3>${timerBlock(n, 60, "30 Sekunden je Ohr", "ohr")}${getToolEntry(n) ? toolField(n, "text", "Deine Notiz") : ""}`;
    case 7: return lines("Zum Abhaken", toolField(n, "room", "Raum: Ich bin in einem anderen Zimmer.", "check"), toolField(n, "light", "Licht: Das helle Licht ist an.", "check"), toolField(n, "cup", "Tasse: Sie ist leer.", "check"));
    case 8: return lines("Für morgen", toolField(n, "text", "Das sage ich morgen dazu", "textarea", "Ein Satz genügt."));
    case 9: return `<h3>Dreißig Atemzüge</h3><p>Wenn das Handy außer Reichweite liegt, zählt der Küchenwecker. Sonst läuft die Zeit hier.</p>${timerBlock(n, 300, "4 ein, 6 aus", "breath")}`;
    case 10: return `<h3>Ungesendet</h3><label>Der eine Satz, mit Datum und Uhrzeit<textarea data-draft="unsent" placeholder="Niemand bekommt ihn.">${escapeHtml(state.drafts.unsent)}</textarea></label><p class="save-hint">Dasselbe Feld wie auf der Startseite. Bleibt nur auf diesem Gerät.</p>`;
    case 11: return lines("Deine Zeilen", toolField(n, "evidence", "Datum, was war, nicht gefragt, was danach war", "textarea", "12.11. Kurz angebunden. Nicht gefragt. Am nächsten Tag …"));
    case 12: return lines("Drei Sätze mit deinem Namen", toolField(n, "name", "Dein Vorname", "input"), toolField(n, "thought", "Was los ist, und was du jetzt tust", "textarea", "… will gerade fragen, ob alles okay ist. … räumt jetzt die Spülmaschine aus."));
    case 13: return lines("Zum Abhaken", toolField(n, "cup", "Die Tasse ist leer.", "check"), toolField(n, "stayed", "Ich habe nicht nachgesehen.", "check"));
    case 14: return lines("Für heute", toolField(n, "stop", "Ich sehe heute kein zweites Mal nach.", "check"));
    case 15: return `<h3>Zwei Spalten</h3><div class="two-columns">${toolField(n, "known", "Was weiß ich?", "textarea", "Die Wörter, die Uhrzeit")}${toolField(n, "filled", "Was denke ich mir dazu?", "textarea", "Ein Satz")}</div>`;
    case 16: return lines("Ausgeschaltet in", toolField(n, "whatsapp", "WhatsApp", "check"), toolField(n, "instagram", "Instagram", "check"), toolField(n, "other", "Weitere Apps", "input"));
    case 17: return `<h3>Eine Stunde</h3>${timerBlock(n, 3600, "1 Stunde")}`;
    case 18: return `<h3>Bis morgen um dieselbe Zeit</h3><p>Die Zeit läuft weiter, auch wenn du die App schließt. Klingeln kann sie nicht, stell dir dafür den Wecker.</p>${timerBlock(n, 86400, "24 Stunden")}`;
    case 19: return lines("Dein häufigster Satz", toolField(n, "text", "So fängt er an", "textarea", "Ich bin schon wieder …"));
    case 20: return lines("Das kann ich heute", toolField(n, "one", "1", "input"), toolField(n, "two", "2", "input"), toolField(n, "three", "3", "input"));
    case 21: return lines("Fünf Fragen", toolField(n, "topic", "Was dich stört, in einem Satz"), toolField(n, "q1", "1 · Fakt oder Vermutung?", "input"), toolField(n, "q2", "2 · Einmal oder Muster?", "input"), toolField(n, "q3", "3 · Passt das Reden zum Handeln?", "input"), toolField(n, "q4", "4 · War etwas davor?", "input"), toolField(n, "q5", "5 · Was sagt dein eigener Zustand?", "input"), toolField(n, "result", "Ergebnis: beruhigen, beobachten bis zu einem Datum oder ansprechen", "input"));
    case 22: return lines("Drei Situationen mit Datum", toolField(n, "fact1", "1", "input"), toolField(n, "fact2", "2", "input"), toolField(n, "fact3", "3", "input"), toolField(n, "good", "Gute Tage in den letzten drei Monaten", "input", "Zahl aus dem Kalender"));
    case 23: return lines("Übersetzen", toolField(n, "blame", "Der Vorwurf, so wie er dir auf der Zunge liegt"), toolField(n, "need", "Ich hätte gern …"));
    case 24: return lines("Deine vier Sätze", toolField(n, "concern", "1 · Worum es geht", "textarea", "Ich möchte dich um etwas bitten."), toolField(n, "experience", "2 · Was dir fehlt", "textarea", "Mir fehlt …"), toolField(n, "request", "3 · Eine kleine, konkrete Bitte", "textarea", "Können wir …?"), toolField(n, "no", "4 · Was gilt, wenn es nicht geht", "textarea", "Wenn das nicht passt, …"));
    case 25: return lines("Dein Satz", toolField(n, "own", "In deinen Worten"), toolField(n, "again", "Frühestens wieder ansprechen am", "date"));
    case 26: return lines("Dein Nachsatz", toolField(n, "sentence", "Der Satz", "textarea", "Ist gut. Lass uns am … noch mal darüber reden."), toolField(n, "day", "Der Tag", "date"));
    case 27: return lines("Dein Plan", toolField(n, "way", "Auf dem Heimweg"), toolField(n, "home", "Zu Hause"), toolField(n, "write", "Wann ich schreibe, und was"));
    case 28: return `<h3>Deine zehn Tage</h3>${toolField(n, "sent", "Deine letzte Nachricht war am", "date")}<p class="tool-quote" data-end-date>${endDateHint()}</p>${toolField(n, "then", "Das tue ich am Enddatum")}`;
    case 29: return `<h3>Dein Plan</h3><div class="two-columns">${toolField(n, "when", "Wenn …")}${toolField(n, "then", "dann …")}</div>${toolField(n, "place", "Der Zettel hängt", "input")}`;
    default: return lines("Wo es sitzt", toolField(n, "text", "Die Stelle im Körper", "textarea", "Brust, Hals, Magen"));
  }
}

function renderPart(part) {
  if (part.t === "ol" || part.t === "ul") return `<${part.t} class="tool-steps">${part.x.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</${part.t}>`;
  if (part.t === "q") return `<p class="tool-quote">${escapeHtml(part.x)}</p>`;
  if (part.t === "h") return `<h4>${escapeHtml(part.x)}</h4>`;
  return `<p>${escapeHtml(part.x)}</p>`;
}

// Eine abgelaufene Zeit zeigt die App einmal als „Geschafft“, danach steht der Timer wieder auf Anfang
function clearFinishedTimer(key) {
  if (state.timers[key]?.finished) { delete state.timers[key]; saveState(); }
}

function openTool(number, keepScroll = false) {
  const tool = content.tools[number - 1];
  if (!tool) return;
  if (!keepScroll) clearFinishedTimer(number);
  toolDialogContent.innerHTML = `
    <header class="tool-sheet-head"><div><p class="eyebrow">Tool ${tool.number} · Kapitel ${tool.chapter}</p><h2 id="tool-dialog-heading">${escapeHtml(tool.title)}</h2></div><button class="icon-button" type="button" data-close-dialog aria-label="Schließen">×</button></header>
    <div class="tool-meta"><span class="state-pill ${tool.color}">${stateLabel(tool.color)}</span><span class="evidence" aria-label="${tool.stars} von 3 Sternen">${"★".repeat(tool.stars)}${"☆".repeat(3 - tool.stars)}</span></div>
    <dl class="tool-facts"><dt>Wann</dt><dd>${escapeHtml(tool.when)}</dd><dt>Wie lange</dt><dd>${escapeHtml(tool.duration)}</dd></dl>
    <section class="tool-do"><h3>Was du tust</h3>${tool.parts.map(renderPart).join("")}</section>
    <section class="tool-action">${renderToolAction(tool)}</section>
    <section class="tool-do"><h3>Was passiert</h3><p>${escapeHtml(tool.happens)}</p></section>
    ${tool.note ? `<section class="tool-do"><h3>Gut zu wissen</h3><p>${escapeHtml(tool.note)}</p></section>` : ""}
    <details class="tool-why"><summary>Warum es wirkt</summary><p>${escapeHtml(tool.why)}</p></details>
    <p class="tool-reference">Im Buch: Kapitel ${tool.chapter}, ${escapeHtml(tool.chapterTitle)}</p>
    <div class="button-row"><button class="button ${state.usedTools.includes(number) ? "secondary" : "primary"}" type="button" data-used-tool="${number}">${state.usedTools.includes(number) ? "Als ausprobiert markiert" : "Als ausprobiert markieren"}</button></div>`;
  if (!toolDialog.open) toolDialog.showModal();
  if (!keepScroll) toolDialogContent.scrollTop = 0;
  tickTimers();
}

function formatTime(totalSeconds) {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  return hours ? `${String(hours).padStart(2,"0")}:${String(minutes).padStart(2,"0")}:${String(rest).padStart(2,"0")}` : `${String(minutes).padStart(2,"0")}:${String(rest).padStart(2,"0")}`;
}

function startTimer(toolNumber, duration, mode) {
  state.timers[toolNumber] = { endAt: Date.now() + duration * 1000, duration, mode };
  saveState();
  tickTimers();
}

function resetTimer(key) {
  delete state.timers[key];
  saveState();
  if (toolDialog.open && content.tools[Number(key) - 1]) openTool(Number(key), true);
  else render();
}

function tickTimers() {
  document.querySelectorAll("[data-timer-readout]").forEach((readout) => {
    const number = readout.dataset.timerReadout;
    const timer = state.timers[number];
    const stage = document.querySelector(`[data-timer-stage="${number}"]`);
    if (!timer) return;
    const remaining = Math.max(0, (timer.endAt - Date.now()) / 1000);
    readout.textContent = formatTime(remaining);
    if (stage) {
      if (remaining <= 0) stage.textContent = "Geschafft";
      else if (timer.mode === "breath") {
        const elapsed = timer.duration - remaining;
        const [inhale, exhale, label] = BREATH[number] || BREATH[1];
        stage.textContent = elapsed % (inhale + exhale) < inhale ? "Einatmen" : label;
      } else if (timer.mode === "ohr") stage.textContent = remaining > 30 ? "Erstes Ohr" : "Anderes Ohr";
      else stage.textContent = "Läuft";
    }
    if (remaining <= 0 && !timer.finished) {
      timer.finished = true;
      saveState();
      navigator.vibrate?.([100, 80, 100]);
      showToast("Die Zeit ist um.");
    }
  });
}

function toggleDay(number) {
  if (state.completedDays.includes(number)) state.completedDays = state.completedDays.filter((day) => day !== number);
  else state.completedDays = [...state.completedDays, number].sort((a,b) => a-b);
  state.currentDay = nextOpenDay();
  saveState();
  render();
  showToast(state.completedDays.includes(number) ? `Tag ${number} ist markiert.` : `Markierung für Tag ${number} entfernt.`);
}

function toggleFavorite(number) {
  if (state.favoriteTools.includes(number)) state.favoriteTools = state.favoriteTools.filter((item) => item !== number);
  else state.favoriteTools = [...state.favoriteTools, number].sort((a,b) => a-b);
  saveState();
  render();
}

function downloadFile(name, contentText, type) {
  const url = URL.createObjectURL(new Blob([contentText], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportState() {
  const payload = { app: "overthinking-dating", version: STATE_VERSION, exportedAt: new Date().toISOString(), state };
  downloadFile(`gedankenkarussell-sicherung-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify(payload, null, 2), "application/json");
  showToast("Sicherung wurde erstellt.");
}

function importState(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const payload = JSON.parse(String(reader.result));
      if (payload.app !== "overthinking-dating" || !isObject(payload.state)) throw new Error("Falsches Format");
      state = normalizeState(migrateState(payload.state));
      saveState();
      settingsDialog.close();
      render();
      showToast("Sicherung wurde eingelesen.");
    } catch {
      showToast("Diese Sicherungsdatei passt nicht zur App.");
    }
  };
  reader.readAsText(file);
}

function pad(number) { return String(number).padStart(2, "0"); }
function icsDate(date) { return `${date.getFullYear()}${pad(date.getMonth()+1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`; }

function createCalendarFile() {
  const value = document.querySelector("#reminder-time").value || "20:00";
  state.reminderTime = value;
  saveState();
  const [hours, minutes] = value.split(":").map(Number);
  const start = new Date();
  start.setHours(hours, minutes, 0, 0);
  if (start <= new Date()) start.setDate(start.getDate() + 1);
  const end = new Date(start.getTime() + 15 * 60 * 1000);
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Munich Publishing//Gedankenkarussell//DE", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", `UID:gedankenkarussell-${Date.now()}@munichpublishing.de`, `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`, `DTEND:${icsDate(end)}`, "RRULE:FREQ=DAILY;COUNT=21",
    "SUMMARY:Gedankenkarussell: dein Schritt für heute", "DESCRIPTION:Öffne die App und mach dort weiter\\, wo du warst.",
    "URL:https://tools.munichpublishing.de/overthinking-dating/", "BEGIN:VALARM", "TRIGGER:-PT10M", "ACTION:DISPLAY", "DESCRIPTION:Gedankenkarussell", "END:VALARM", "END:VEVENT", "END:VCALENDAR"
  ].join("\r\n");
  downloadFile("gedankenkarussell-21-tage.ics", ics, "text/calendar;charset=utf-8");
  showToast("Kalenderdatei erstellt. Bitte öffnen und bestätigen.");
}

document.addEventListener("click", (event) => {
  const routeButton = event.target.closest("button[data-route], a[data-route]");
  if (routeButton) { document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close()); state.selectedDay = null; saveState(); go(routeButton.dataset.route); return; }
  const closeButton = event.target.closest("[data-close-dialog]");
  if (closeButton) { closeButton.closest("dialog")?.close(); return; }
  const dayButton = event.target.closest("[data-day]");
  if (dayButton) { state.selectedDay = Number(dayButton.dataset.day); state.currentDay = state.selectedDay; saveState(); go("days"); return; }
  if (event.target.closest("[data-days-overview]")) { state.selectedDay = null; saveState(); render(); return; }
  const completeButton = event.target.closest("[data-complete-day]");
  if (completeButton) { toggleDay(Number(completeButton.dataset.completeDay)); return; }
  const toolButton = event.target.closest("[data-tool]");
  if (toolButton) { openTool(Number(toolButton.dataset.tool)); return; }
  const favoriteButton = event.target.closest("[data-favorite-tool]");
  if (favoriteButton) { toggleFavorite(Number(favoriteButton.dataset.favoriteTool)); return; }
  const filterButton = event.target.closest("[data-tool-filter]");
  if (filterButton) { toolFilter = filterButton.dataset.toolFilter; render(); return; }
  const quickButton = event.target.closest("[data-quick-color]");
  if (quickButton) { setQuickColor(quickButton.dataset.quickColor); return; }
  const choiceButton = event.target.closest("[data-check-key]");
  if (choiceButton) { state.checkDraft[choiceButton.dataset.checkKey] = choiceButton.dataset.checkColor; state.lastCheck = null; saveState(); render(); return; }
  if (event.target.closest("[data-evaluate-check]")) { evaluateCheck(); return; }
  if (event.target.closest("[data-new-check]")) { state.checkDraft = {}; state.lastCheck = null; saveState(); go("check"); return; }
  const clearDraftButton = event.target.closest("[data-clear-draft]");
  if (clearDraftButton) { state.drafts[clearDraftButton.dataset.clearDraft] = ""; saveState(); render(); showToast("Entwurf geleert."); return; }
  const startTimerButton = event.target.closest("[data-start-timer]");
  if (startTimerButton) { startTimer(startTimerButton.dataset.startTimer, Number(startTimerButton.dataset.duration), startTimerButton.dataset.mode); const wave = document.querySelector("[data-wave]"); if (wave) wave.textContent = waveHint(); return; }
  const resetTimerButton = event.target.closest("[data-reset-timer]");
  if (resetTimerButton) { resetTimer(resetTimerButton.dataset.resetTimer); return; }
  const usedButton = event.target.closest("[data-used-tool]");
  if (usedButton) { const n=Number(usedButton.dataset.usedTool); if(!state.usedTools.includes(n)) state.usedTools.push(n); saveState(); openTool(n, true); showToast("Als ausprobiert markiert."); }
});

document.addEventListener("input", (event) => {
  if (event.target.matches("[data-draft]")) { state.drafts[event.target.dataset.draft] = event.target.value; saveState(); document.querySelectorAll(`[data-draft="${event.target.dataset.draft}"]`).forEach((field) => { if (field !== event.target) field.value = event.target.value; }); }
  if (event.target.matches("[data-day-field]")) { const { dayField, fieldIndex } = event.target.dataset; state.dayFields[dayField] = { ...asObject(state.dayFields[dayField]), [fieldIndex]: event.target.value }; saveState(); }
  if (event.target.matches("[data-day-reflection]")) { state.dayReflections[event.target.dataset.dayReflection] = event.target.value; saveState(); }
  if (event.target.matches("[data-tool-field]")) {
    const number = event.target.dataset.toolField;
    const key = event.target.dataset.toolKey;
    const existing = typeof state.toolEntries[number] === "string" ? { text: state.toolEntries[number] } : asObject(state.toolEntries[number]);
    state.toolEntries[number] = { ...existing, [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value };
    saveState();
    const hint = document.querySelector("[data-end-date]");
    if (hint) hint.textContent = endDateHint();
  }
  if (event.target.id === "tool-search") { toolQuery = event.target.value; const list=document.querySelector("#tool-list"); if(list) list.innerHTML=renderToolCards(content.tools.filter(toolMatches)); }
  if (event.target.id === "source-search") { sourceQuery = event.target.value; renderSourceList(); }
});

document.addEventListener("change", (event) => {
  if (event.target.id === "source-chapter") { sourceChapter = event.target.value; renderSourceList(); }
});

document.addEventListener("play", (event) => {
  if (!event.target.matches("audio")) return;
  const player = event.target;
  document.querySelectorAll("audio").forEach((other) => { if (other !== player) other.pause(); });
  if (player.dataset.offlineWarmed) return;
  player.dataset.offlineWarmed = "true";
  fetch(player.currentSrc || player.src).catch(() => { player.dataset.offlineWarmed = ""; });
}, true);

document.querySelector("#settings-open").addEventListener("click", () => {
  document.querySelector("#reminder-time").value = state.reminderTime || "20:00";
  settingsDialog.showModal();
});
document.querySelector("#install-button").addEventListener("click", async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
  } else {
    document.querySelector(".install-block details")?.setAttribute("open", "");
    showToast("Nutze die passende Anleitung direkt darunter.");
  }
});
document.querySelector("#calendar-button").addEventListener("click", createCalendarFile);
document.querySelector("#export-button").addEventListener("click", exportState);
document.querySelector("#import-file").addEventListener("change", (event) => { if (event.target.files?.[0]) importState(event.target.files[0]); event.target.value = ""; });
document.querySelector("#reset-button").addEventListener("click", () => confirmDialog.showModal());
document.querySelector("#confirm-reset").addEventListener("click", () => { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(BACKUP_KEY); state = cloneDefault(); settingsDialog.close(); render(); showToast("Lokale Daten wurden gelöscht."); });

window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); deferredInstallPrompt = event; });
window.addEventListener("keydown", (event) => { if (event.key === "Tab") document.body.classList.add("keyboard-navigation"); });
window.addEventListener("pointerdown", () => document.body.classList.remove("keyboard-navigation"));
window.addEventListener("hashchange", render);
window.addEventListener("load", () => {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js?v=3").catch(() => {});
});

setInterval(tickTimers, 250);
render();
