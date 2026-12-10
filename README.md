# L'Isola di Carta · 折纸星语岛

An iPad-first, anxiety-safe cognitive & pragmatic Italian web application featuring origami & watercolor paper-craft aesthetics, interactive comic sequences, visual vocabulary cards, guided reading, bar-model math word problems, optional zero-scoring voice reflection, and Google Drive / Google Sheets sync via Apps Script.

## Features
- **Piazza dei Fumetti & Segreti**: Comic dialogue sequencing, implicit meaning detective clues, literal-vs-real metaphor mirror cards, and gentle social-pragmatic choices.
- **Atelier delle Parole**: Visual lexical naming, synonym precision, and connector-guided narrative ordering.
- **Faro delle Storie e dei Numeri**: Tap-to-highlight math bar-model builder and segmented Italian reading with inline bilingual glosses.
- **Albero dei Sussurri & Atelier Origami**: Optional zero-scoring voice/sticker reflection and a 24-charm collectible origami postcard canvas.
- **Parent Analytics & Google Drive Bridge**: PIN-gated (`2015` default) 8-axis radar overview, AI next-step analysis bundler, Italian clinician weekly summary export, and offline-first IndexedDB → Apps Script → Google Drive/Sheets sync.

## Local Development
```bash
npm install
npm run dev
```

## Google Drive Sync Setup
Use `google-apps-script/Code.template.gs` in [Google Apps Script](https://script.google.com/), replace the placeholder folder IDs and `SYNC_TOKEN` with your own values, run `setupDatabase`, and deploy as a Web App.
