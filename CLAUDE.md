# FlexIQ (calisthenics-coach) — project context

Read this first in every session.

## What the app is
FlexIQ is a free web app for calisthenics, cardio, stretching and weight training. It started as a Claude artifact called Calisthenics Coach and is now a standalone site. It was made public on 25 Dec 2026, so anyone can create an account. The owner's goal is to help people who did not have access to this kind of guidance. The app is completely free, with no charges of any kind.

Owner: Jordan Kirschner. Repo: kirschnerjordan-cmyk/calisthenics-coach.
Live site (most up to date): Netlify. A GitHub Pages copy also exists at kirschnerjordan-cmyk.github.io/calisthenics-coach/calisthenics-coach/.
Source is in `src/`. Built output goes to `calisthenics-coach/`.
Hosting: Netlify free tier (300 credits a month, no paid plan). Accounts and data: Supabase free tier.

## Branch and release rules (IMPORTANT)
- All code changes go to the `staging` branch. Do not commit to `main` directly. This saves Netlify credits.
- Weekly release: staging is merged into `main` on Saturdays at 2 a.m. Israel time (Asia/Jerusalem). The first release is Saturday 2 January 2027 at 2 a.m. Israel time. The owner asked for an early release on 29 Dec 2026, so everything up to commit 221141f is on `main`.
- A Friday preview of what is waiting in staging is planned.
- Do not merge to `main` unless the owner asks.

## Current status (as of 27 Dec 2026)
Built and live:
- Navigation (29 Dec 2026): the tabs are Home, Skills, Train, Progress and Coach Max, plus Admin for the admin. Train holds Weights, Calisthenics (opens the Skills tab), Cardio and Stretching.
- Skills: 8 groups, 146 skills at launch, with types, levels and search. The Flexibility category was removed on 25 Dec.
- Plyometrics: 24 skills. Rings: 17 skills. Flips and tricks: 24 skills, with one-way figures and a safety note.
- Stretching: stretch calendar, "Find a stretch" box, timers, XP for stretches, and a muscle-based routine builder.
- Weights tab: about 580 lifts in the library, 46 with their own 3D figure. Sets, reps, weight logging, rest timers, saved workouts, and last time's numbers. Still being refined.
- My workouts: users build their own workouts. The pre-set plan stays the default.
- Cardio: the Run page is now a general cardio page. Running is an optional add-on at sign-up, on by default.
- Gamification: levels, XP, streaks (removed from the sign-in page), monthly totals and history. Gym sessions count toward streak and XP.
- Accounts: anyone can sign up. Guests can tour the app, but nothing is saved until they have an account. New users get a short first-time setup. Users pick their units. Weeks start on Sunday.
- Admin: one admin account. The admin dashboard shows totals only (no per-person details, no time-in-app tracking). The "Moves people asked for" list shows Built and Decline and never shows who asked. Sign-ups, email confirmations and sign-ins are logged to `public.account_log`.

- Safety questions (31 Dec 2026, on staging): flips and tricks, and the heavy lifts in `src/data/heavy.json`, ask once per account before the steps, logging, adding or starting. Progress photos are for adults only and stay hidden until `supabase/021_confirmations.sql` has been run. Run it before the release: until then a signed-in person's answer can't be saved, so those moves stay behind their question. When a wording changes, raise its version in `src/engine/waivers.ts` and in the database.
- Two devices: changes are joined item by item (`src/engine/merge.ts`), so no workout is dropped.

## Next steps
1. Keep refining the Weights tab.
2. Coach Max AI chat: the tab exists but is not available yet. It says what it will do. Build later.
3. Community / peer benchmarks are in trial phase. Data will come from testing.
4. Promo videos are being produced. Each one stays a draft until the owner approves it.

## Rules for building
- Every exercise needs its own 3D figure, muscle picture and how-to. This is the top priority. A move without its own figure shows "No video yet". Never show a near-match figure.
- Keep displays simple. Never show the same info in more than one place.
- Do not remove tabs. If there are too many, recommend instead.
- Exercise screens: name the side by body part (right/left leg or arm), show the set number, rep target on top with entry at the bottom, a timer for stretches, and a weight field for weighted moves.
- Figures: joints bend correctly, and hands never pass through legs or bars.
- Privacy: never show personal data in the admin area. Admin totals only.
- Security, privacy and copyright must hold up at scale.
- Design: black background with rainbow colours. Keep the rainbow sign-in. Logo colours: green #3ddc97, cyan, pink, amber, violet on near-black.
- Do not add invented features, results or testimonials to any promo text.

## Promo video rules
- Under 30 seconds (45 seconds hard max). Vertical format for TikTok, Reels and Shorts.
- Voiceover. End with "try it for free, link in bio".
- No copyright credit or AI line on screen. No admin dashboard, emails or personal data on screen.
- Do not state a skill count. Say "lots of skills, cardio and stretches to choose from".
- Cardio shows someone running. Weight training shows a lift such as a bench press.
- Cartoon figures: correct joints, correct feet, never passing through the floor or their own body.
- Each video should differ from the others, not just swap muscles.

## Open decisions for the owner
- Name check for "FlexIQ": handles, domain, and trademark.
- Business contact email: undecided. The owner's personal email is the contact for now.
