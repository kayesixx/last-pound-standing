# Last Pound Standing

A budget tracker that works like a fighting game. Your budget is your HP bar, every purchase is a hit, and money coming in heals you. The goal is to still be standing when the round ends.

**Play it:** https://kayesixx.github.io/last-pound-standing/

## Features
- Set a budget and an end date (1 week, 2 weeks, end of month, or any date)
- Log spending by category; big purchases land as critical hits
- Shows how much is safe to spend per day, your average daily spend, and a forecast of whether you'll make it
- Schedule recurring income and costs to appear automatically in the round and forecast
- Breaks spending down by category and keeps a record of past rounds
- Export spending and income entries as CSV for spreadsheets and scripts
- Installs on a phone as an app and works offline
- No account and no server. Data stays on your device; **Back up / Restore** saves it to a file or moves it to a new phone

## Install on your phone
- **iPhone (Safari):** open the link, tap Share, then *Add to Home Screen*.
- **Android (Chrome):** open the link, tap ⋮, then *Install app* (or *Add to Home screen*).

## Tech
A single `index.html` with plain HTML, CSS and JavaScript and no build step. The pixel sprite is drawn as SVG and the sound effects are generated with the Web Audio API. A small service worker (`sw.js`) caches the app so it works offline.
