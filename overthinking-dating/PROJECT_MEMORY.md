# Gedankenkarussell (bis 25.12.2026: „Bei dir bleiben“)

- App type: static, account-free PWA companion to `Overthinking beim Dating und in Beziehungen` by Lea Hoffmann.
- Source manuscript: the rebuilt second edition, print PDF `Overthinking-Dating_Interior_2026-12-25.pdf`; generated source-faithful day, tool, and citation content lives in `content.js`.
- Fixed navigation labels: `Heute`, `21 Tage`, `30 Tools`, `Audios`, `Belege`. The core model is the manuscript's `Regulations-Ampel` with the four questions `Tempo`, `Atem`, `Spannung`, `Impuls`.
- The app implements all 21 workbook days, all 30 tools with evidence stars and chapter references, local notes/drafts, state-based tool routing, export/import, calendar handoff, and a visible installation guide.
- User data is local under `overthinking-dating-state-v1`; no account, email capture, backend, analytics, or cross-device sync.
- Public deployment target: `https://tools.munichpublishing.de/overthinking-dating/` through the central GitHub Pages repository.
- The user has granted standing authorization and instruction to commit, push, and live-verify every completed PWA release; do not request deployment permission again.
- The audio library contains seven book-faithful Eleven-v4 episodes (`v2-01` to `v2-07`, recorded 2026-12-25; the files without `v2-` belong to the first edition and stay) with spoken chapter/tool cross-references, Ramona voice continuity, no autoplay, and 1.5 s leading silence in every final MP3. Audio files are cached on demand when first played.
- Current shell query is `v=3`; service-worker cache is `overthinking-dating-v2.0.0`. Shell changes must advance both.
- Initial live release commit `a70db9a` was published on 2026-09-08. Cache-busted GitHub Pages and custom-domain checks returned HTTP 200 for HTML, JS, content, manifest, service worker, and the exact cover; browser QA passed at 390×844 and 1365×900 with persistence, offline restart, and zero console errors.
- The exact supplied cover is `assets/book-cover-v2.jpg`; look and icons follow the red cover (cream, red #cf3b26, petrol #0b4f55, mint #9adfd8, Instrument Serif).
- Source citations are deduplicated to the manuscript's 52 unique works. DOI enrichment was not performed because external Crossref submission was not authorized; unresolved entries link to a citation-specific Google Scholar search.
- Second edition: the route `ausgabe` maps old to new tool numbers for readers of the first edition.
