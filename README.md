# FlexIQ

FlexIQ is a personal training tracker: short calisthenics sessions, a skippable skill tree, cardio logs and progress. Installable on a phone, works offline, syncs to a private account.

## Run it

```
npm install
npm run dev     # http://localhost:5173
npm test        # engine tests (tree, plan, week, stats, validation)
npm run build   # writes the site to calisthenics-coach/
python3 tests/e2e.py   # clicks every screen as guest and signed in, on fast, slow and offline networks (needs: pip install playwright && playwright install chromium; run after npm run build)
```

## How it is served

The live site is built from `main`: Netlify runs `npm run build` and publishes the `calisthenics-coach/` folder (`netlify.toml`, which also sets the
security headers), and GitHub Pages serves the same folder as it is (`…github.io/calisthenics-coach/calisthenics-coach/`). Commit that folder together
with the source change that produced it. Work in progress goes to the `staging` branch, which is not published.

## Exercise visuals

Every built-in exercise has a 3D figure that performs it and a standing picture of the muscles it works, main muscles only, darker for harder work. `public/fig` holds the figure (`figure.js`), the body, the moves and the pictures. `src/data/demos.json` has the captions and muscles, and `src/ui/Demo.tsx` shows them. All 364 built-in exercises have their own figure, and tests fail if any built-in exercise or skill step has no visual.
Names people type for their own stretches and skills are checked against `src/engine/catalog.ts` (the app's moves, common physio stretches, and names from Free Exercise DB; its photos and instructions are not used, see `tools/lifts/howto.py`). An inexact name gets a "Did you mean" choice, and a move with no matching figure is left without a picture. See `tools/fig/README.md` to add or change a move. The 3D body is CC BY-SA 4.0 (`public/fig/BODY-LICENSE.txt`).

## Weights tab and exercise library

The Weights tab runs gym sessions: each lift opens with the reps and weight from last time, a set is ticked when done and that starts the rest timer (rest is remembered per lift), and a session in progress is kept if the form is closed. People build their own workouts (`liftPlans`) and start them with one tap.

The library has about 730 exercises filed by body part, equipment and type of training. Every one has a moving figure (27 December 2026). A few names are the same movement and share one. 95 names use the first gym lifts (`g_…`, `tools/fig/gym.js`) or bodyweight moves; the other 637 are in `tools/fig/lib` (`w_…`), and `node tools/fig/lib.mjs` writes them to `src/data/libfigs.json` and `lifts.json` (run it again after `build.py`). Their captions (`libfigs.json`) and movements (`public/fig/moves2.js`) load only when such a lift is opened. `src/data/lifts.json` is built by `python3 tools/lifts/build.py <Free Exercise DB exercises.json>`: the lifts with their own figure (`g_…` in `tools/fig/gym.js` and `gym_lifts.py`, written out by `python3 tools/fig/gym.py`), plus every strength name from Free Exercise DB. **A near match is never shown**: an exercise without its own figure says "No video yet" (the same rule holds for skills and stretches, see `NO_VIDEO` in `src/engine/demo.ts`). A lift a person can't find is saved to their own list and sent to the admin's "Moves people asked for" list as kind `weights` (`supabase/011_move_requests_weights.sql`).

## Skill library

`src/data/core.json` has the first 25 skills and `src/data/skills2.json` the rest. Each skill has a category (`cat`), a type of move (`sub`), a difficulty from 1 to 10 and its steps. The categories and levels are defined in `src/engine/library.ts`, the search in `src/engine/find.ts`. To add a skill, add it to `skills2.json`; every step must name an exercise that has a figure. Tests check all of this.

The Flexibility section was removed (stretching lives on the Stretch tab). Its nine skills are still in `skills2.json` with `cat: "flex"`, so a path someone already chose keeps working, but `allSkillKeys` leaves them out of every list, search and the workout builder.

## Sounds

A finished set rings once and a finished timer rings three times (`src/ui/sound.ts`). Profile has the switch and a volume slider (`settings.volume`, 0 to 100, 70 to start); moving the slider plays the ring at the new level. A ring that could not play within two seconds is dropped, so it never sounds later at an unrelated tap.

## Plyometrics and rings

Two of the skill sections. Their exercises are written in `tools/fig/rings_plyo.py` (names, captions, muscles, how-to); `python3 rings_plyo.py` writes them into `source.json`, `src/data/demos.json` and `src/data/ex8.json`. The jumps themselves are in `tools/fig/plyo.js`, in the same timed format as the flips, and the ring positions are in `poses.js` under "rings". An exercise with `rings: 1` in `source.json` is drawn on rings in place of a bar. `python3 strip.py out.png id 8` shows a move frame by frame, and `python3 toes.py id` prints how high each foot is at every position.

## Build your own workout

Home has "My workouts". A workout a person builds (`src/screens/Build.tsx`, `src/engine/myworkouts.ts`) is saved with the planned sessions as `mine: true` and is never changed when the plan is rebuilt. The plan stays the default: a built workout only takes a weekday when the person gives it one (`myDays`). Exercises are picked by section or by search, and any skill step can be sent to a workout from its sheet.

## Brand

Name: FlexIQ. Tagline: "Set the goal. Count the reps." The logo is a rainbow-bordered tile with a progress ring and check, drawn in `src/ui/Logo.tsx` and `public/icon.svg`. Black (#0b0d10) by default, with a pair of rainbow colours per tab: lime #c6ff3d, cyan #3de7ff, magenta #ff3dcb, orange #ff8a3d, violet #a78bff, yellow #ffe03d. The home-screen PNG icons are embedded in `index.html` and `public/manifest.webmanifest` as data URIs.

The repository, the live path and the saved-data keys (`calicoach-*`, `goalrep-device`) keep their old names so existing links and data keep working.

## Layout

- `src/engine` – the one data model and everything derived from it: types, store (guest and account data kept apart), training rules and skill tree, weekly plan, the starting check (`baseline.ts`), steps for new skills (`skillbuild.ts`), units, stats, validation.
- `src/cloud` – accounts and sync over the Supabase REST API. Local first, queued while offline, most recent edit wins.
- `src/screens` – Sign-in, Setup, Home, Workout (runner), Build (your own workout), Skills (tree), Cardio, Weights (gym log and lift library), Stretch, Progress, Profile.
- `src/ui` – shared components: icons, buttons, sheet, toasts with undo, the chart.
- `public` – icons, web app manifest, service worker.
- `src/screens/Legal.tsx` – privacy policy, consumer health data policy, terms and licenses. Set `CONTACT` there, and change `LEGAL_VERSION` in `src/cloud/auth.ts` when the wording changes in a way that matters.
- `supabase` – SQL for the database, numbered in the order it was applied (one private row per user, public sign-up with an account log, admin totals, move requests, guest device count, account deletion). A new file is reviewed before it is run; `016` was run on 28 Dec 2026, ahead of `012` to `015`, which have not been run yet. They can run in number order after it.

## Not built yet

Coach Max (the AI chat) has its own section describing the idea. No chat UI or API calls exist.

## Security

- Row-level security: each account reads and writes only its own row. Saves are capped at 3 MB in the database and 2 MB in the app.
- New accounts must confirm their email. Admin rights need a listed address with a confirmation link that was really sent.
- The built page carries a Content Security Policy (`vite.config.ts`): only this site's own code runs, and it only talks to its own database.
- Saved and imported data is repaired by `src/engine/clean.ts` before use, and fuzz-tested.
- Signing out removes the account's data from the device once it is safely in the cloud. A live cardio session belongs to the account that started it and is removed when anyone else opens the app on that device; deleting an account also removes its unfinished gym session.

## Moves people show us

When a signed-in person adds a skill the app has no picture for, they can send a YouTube link, a screenshot, or neither. Requests land in `move_requests` (`supabase/007_move_requests.sql`): only the sender can read their own, ten waiting per account, screenshots are redrawn as a small JPEG in the browser first. The admin page shows how many are waiting. Building them is manual: add the figure and path, ship it, then mark the request `built`.

## Now that sign-ups are public

Done: the contact address is set in `src/screens/Legal.tsx`, and the approved-email trigger is removed (`supabase/010`). Still to check in the Supabase dashboard:

1. Have the legal pages reviewed.
2. Authentication: custom SMTP (the built-in sender only emails the project's own team), the site address in the redirect URLs, CAPTCHA, a minimum password length of 8, and leaked-password protection (off on 26 December 2026).
3. Run `supabase/012_move_request_kinds_and_trigger_grant.sql` after reading it. Until then a request for a flip or trick is sent without its kind, because the database would refuse it. Then run `supabase/013_admin_stats_gym_sessions.sql`: until it has run, "Workouts logged" on the admin page leaves out sessions from the Weights tab. Then run `supabase/014_account_log_follows_the_account.sql`: until it has run, deleting an account leaves its sign-in times in `account_log`, which the privacy policy says are removed.
   Then `supabase/015_safer_defaults.sql`: new tables start closed instead of open. After it, every migration must grant what the app needs by name.
4. Move the Supabase project to a paid plan. The free plan pauses a quiet project after about a week, has no downloadable backups, and its built-in email sender is limited to a few messages an hour.
5. Lower the per-account save limit (`user_state_data_size`, 3 MB today) to what real use needs, so many accounts can't fill the database.

## Copyright

Copyright 2026 FlexIQ. All rights reserved. The code is public so GitHub Pages can serve it; no license to reuse it is given. The 3D body and every picture made with it are the exception: they are CC BY-SA 4.0 (`public/fig/BODY-LICENSE.txt`). Open-source parts keep their own licenses, listed in `third-party-licenses.txt` on the site.
