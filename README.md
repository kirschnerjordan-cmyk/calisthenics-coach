# Calisthenics Coach

Train bodyweight skills, track runs and see your progress. A free, installable web app (PWA) that can later be wrapped for the App Store and Google Play.

## Run it locally

```
npm install
npm run dev        # http://localhost:5173
npx vitest run     # engine tests
npm run build      # production build in dist/
```

## How it's built

- React + TypeScript + Vite, installable as an app (vite-plugin-pwa), works offline.
- `src/engine` – the training logic, ported from the original Claude version: plan, progression (two workouts in a row at the top of the range), skill levels, records, weekly goals, plateau check, GPS run maths. Same save format, so old saves import.
- `src/screens` – Train, Workout, Skills, Run, Progress, Community, Profile.
- `src/cloud` – accounts and sync with Supabase (email sign-in link, one row per user, row-level security).

## Hosting (free)

GitHub Pages via `.github/workflows/deploy.yml`. In the repo: Settings > Pages > Source: GitHub Actions. Every push to `main` runs the tests, builds and deploys.

## Accounts (free tier)

1. Run `supabase/001_user_state.sql` in your Supabase project.
2. Add repo variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` (the publishable key).
3. In Supabase > Authentication > URL configuration, add your GitHub Pages URL as the site URL.

## Privacy

GPS points are used to compute distance and pace, then discarded. No coordinates or route shapes are saved or synced. Community sharing only ever includes percentages of goals.

## Later: app stores

Wrap `dist/` with Capacitor (`npx cap add ios`, `npx cap add android`). Paths are relative (`base: './'`), so the same build works there.
