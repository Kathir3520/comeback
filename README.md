# Comeback

A personal training plan, workout player, food checklist and pull-up path.
Everything is saved on your device only (localStorage, photos in IndexedDB). No login, no server, no API keys.

## Run on your Mac

1. Install Node.js 20 or newer from nodejs.org (only once).
2. Open Terminal in this folder and install packages (only once):
   `npm install`
3. Start the app:
   `npm run dev`
4. Open http://localhost:5173 in your browser.

## Open it on your phone (same Wi-Fi)

1. Keep `npm run dev` running on the Mac. It already listens on your network.
2. Find the Mac's address: `ipconfig getifaddr en0` (for example 192.168.1.20).
3. On the phone, open `http://<that address>:5173`.

Over plain Wi-Fi this works for trying it out, but installing to the home screen and offline mode
need HTTPS, so use the free hosting below for daily use.

## Live app

https://kathir3520.github.io/comeback/ (GitHub Pages, from the `gh-pages` branch).
To publish a change: `npm run build:pages`, then push the `dist` folder to the `gh-pages` branch.

## Other free HTTPS hosting (Netlify)

1. `npm run build` creates the `dist` folder.
2. Sign up free at netlify.com, open "Add new site", then "Deploy manually", and drag the `dist` folder in.
3. Open the https link it gives you on your phone. Android Chrome: menu, "Install app". iPhone Safari: Share, "Add to Home Screen".

Your data stays on the phone even when hosted: the site only serves the app files.
Use Progress, then Export, now and then to keep a backup file.

## Other commands

- `npm test` runs the unit tests (schedule, phases, progression, pull-up rules, protein, storage, animations).
- `npm run build` type-checks and builds.
- Open `/gallery` to see every exercise animation. Add `?today=2027-01-04` to any URL to preview another date.
