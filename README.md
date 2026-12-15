# CardioDx — Cardiovascular Pathology Diagnosis

A Prolog expert system with Certainty Factors, WHY/HOW explanations and emergency red flags,
with a bilingual (English / Arabic), light / dark web interface.

Live demo: deployed on Vercel (static hosting).

## How it runs

The interface auto-detects its engine:

| Where | Engine |
|---|---|
| Static hosting (Vercel, GitHub Pages, any web server) | `engine.js`, a JavaScript port of the Prolog rules (knowledge generated from `prolog/kb.pl`) |
| Locally with SWI-Prolog | the real Prolog server (`prolog/server.pl`) |

A small note on the start screen shows which engine is active. Both engines return identical results
(checked on 150 random sessions: 10,734 comparisons, 0 differences).

## Files

    index.html  style.css  app.js  i18n.js    the web interface (no build step)
    engine.js                                  JavaScript port of the inference engine
    kb-data.js                                 knowledge base exported from prolog/kb.pl
    fonts/                                     Cairo + Inter (bundled, works offline)
    prolog/                                    the original SWI-Prolog expert system
        kb.pl  engine.pl  explain.pl  server.pl  test.pl  results.pl  export_kb.pl

## Deploy on Vercel

1. Push this folder to a GitHub repository (files at the repository root).
2. On vercel.com: Add New -> Project -> import the repository.
3. Framework Preset: **Other**. Build Command: empty. Output Directory: empty (root). Deploy.

## Run with the real Prolog engine (locally)

Requires SWI-Prolog 9+.

    swipl prolog/server.pl        # then open http://localhost:8080
    cd prolog && swipl -g main -t halt test.pl     # 9 test cases

## Change the knowledge

Edit `prolog/kb.pl`, then regenerate the JavaScript copy:

    cd prolog
    swipl -q -g main -t halt export_kb.pl > ../kb-data.js

Add the English/Arabic name, advice and question text for new items in `i18n.js`.

Educational project. Not a medical device. In an emergency call your local emergency number.
