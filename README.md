# Goalrep

Goalrep (formerly Calisthenics Coach) is a personal training tracker: short calisthenics sessions, a skippable skill tree, cardio logs and progress. Installable on a phone, works offline, syncs to a private account.

## Run it

```
npm install
npm run dev     # http://localhost:5173
npm test        # engine tests (tree, plan, week, stats, validation)
npm run build   # writes the site to calisthenics-coach/
python3 tests/e2e.py   # clicks every screen as guest and signed in, on fast, slow and offline networks (needs: pip install playwright && playwright install chromium; run after npm run build)
```

## How it is served

GitHub Pages serves this branch as it is. `npm run build` writes the finished site into the `calisthenics-coach/` folder, which is the live path
(`…github.io/calisthenics-coach/calisthenics-coach/`). Commit that folder together with the source change that produced it.

## Brand

Name: Goalrep. Tagline: "Set the goal. Count the reps." The logo is a rainbow-bordered tile with a progress ring and check, drawn in `src/ui/Logo.tsx` and `public/icon.svg`. Accent colours: green #3ddc97, cyan #4cc9f0, pink #ff5e7e, amber #ffb020, violet #a78bfa on #0b0d10. The home-screen PNG icons are embedded in `index.html` and `public/manifest.webmanifest` as data URIs.

The repository, the live path and the saved-data keys (`calicoach-*`) keep their old names so existing links and data keep working.

## Layout

- `src/engine` – the one data model and everything derived from it: types, store (guest and account data kept apart), training rules and skill tree, weekly plan, stats, validation.
- `src/cloud` – accounts and sync over the Supabase REST API. Local first, queued while offline, most recent edit wins.
- `src/screens` – Sign-in, Setup, Home, Workout (runner), Skills (tree), Cardio, Progress, Profile.
- `src/ui` – shared components: icons, buttons, sheet, toasts with undo, the chart.
- `public` – icons, web app manifest, service worker.
- `supabase` – SQL for the database (one private row per user, approved-email sign-up, admin card, account deletion).

## Not built yet

Coach Max (the AI chat) has a marked placeholder card on Profile. No chat UI or API calls exist.

## Privacy

Data is stored in the browser, and for signed-in users in one row only their account can read. No analytics or trackers.
