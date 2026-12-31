# The exercise figure

One 3D body plays every exercise. A move is a short list of key positions; the figure works out the joints in between.

- `source.json`: every exercise, its positions, captions and main muscles. `src/data/demos.json` is the trimmed copy the app reads; change both.
- `poses.js`: every position (how it touches the bar or floor, joint angles). `build.js` turns an exercise into a move and adds its equipment.
- `gym.js`: the gym lifts (barbell, dumbbell, cable, machine). `gym_lifts.py` has their names, captions, muscles and how-to; `python3 gym.py` writes them into `source.json`, `src/data/demos.json` and `src/data/ex7.json`. `python3 sheet.py out.png id,id` renders the first and last position of each move side by side for a quick look. Set `CHROME=/path/to/chrome` to bake with an installed browser.
- `lib/*.js`: the rest of the exercise library, one file per kind of equipment (`barbell`, `dumbbell`, `cable`, `machine`, `kettlebell`, `body`, `jumps`, `other` for bands and medicine balls, `gear` for sleds, strongman, balls and straps). A line is `m('Exact lift name', [positions], 'caption|caption', 'muscle muscle.7', {options})`; `same('Lift', 'figure_id')` is only for another name of the very same movement. `lib/lib.js` has the shared stances, grips and equipment, with notes. `node lib.mjs` writes them into `source.json`, `src/data/libfigs.json`, `src/data/lifts.json` and `tools/lifts/own.json`, and prints how many lifts are left without a figure. The common mistakes of each lift are written by hand in `libfigs.json` and are kept. Every position of a move must list the same equipment: equipment that differs is drawn twice.
- `lib/cardio.js`: the cardio activities. `cyc: 1` means the move runs round and round without a pause. Their steps and mistakes are in `src/engine/cardioHow.ts`.
- `tricks.js`: flips, rolls and swings. These play one way on a clock, with a real jump arc while in the air. The notes at the top explain a position.
- `bodycodec.js`, `engine.js`, `solve.js`, `stage.js`, `api.js`: what runs on the phone. `sh pack.sh` joins them into `public/fig/figure.js`.
- `python3 bake.py ../../public/fig [id,id]` (after `sh pack.sh`): writes `moves.js`, `moves2.js` (the lifts of the weights library, fetched when one is opened), the stills, thumbnails and muscle pictures. Needs `pip install playwright pillow`.
- `tune.js`: runs while baking. It moves hands, bars and held weights out of the body, keeps wrists and elbows within reach, and picks for every stretch whether the arms swing from the joints or keep the hands on a line.
- `python3 review.py out_prefix all|id,id|from:file.json [frames]`: builds moves from source, measures them (`audit.js`: speed jumps, sliding feet, limbs through the body, the floor or equipment, joints past their range) and draws a filmstrip of each. `frames` 0 measures only. All of them take about two minutes. `python3 audit.py` measures the baked `moves.js`.
- `python3 check.py`: looks at 14 frames between every pair of positions and prints anything that goes through the floor, a bar or a bench, or a hand that leaves its grip.
- `python3 hands.py [id,id]`: prints every move where a hand sinks more than 1.2 cm into a leg or the other arm, and where the two hands sit on top of each other. A hand resting on a thigh reads 2 to 3 cm.
- `bodycodec.js`, `packbody.mjs`: the body is stored packed. `node packbody.mjs raw.js ../../public/fig/body.js` packs what `c_export.py` writes, unpacks it again and stops unless every point and triangle is the same. `bodycodec.js` also runs on the phone, to unpack it.
- `a_body.py`, `mh.py`, `b_fit.py`, `c_export.py`: rebuild the body from the source models (clone Charleeh/ecorche into `ecorche/`, MakeHuman's `base.obj`, `default.mhskel`, `default_weights.mhw` and the two body targets into `makehuman/`). Needs `pip install bpy trimesh scipy`.

How the motion works (`stage.js`, `plan` and `at`):
- Each arm is kept as joint angles. A palm turns over through thumb-up, never the long way round.
- A foot or hand that changes place on the floor is lifted, carried and put down. Hands leaving the floor lift before they travel. In moves with a clock (`tm`) a landing foot stands still from the moment it touches.
- `glide: 1` on an exercise in `source.json` means the feet are meant to slide (sliders, splits).
- A one-way move that ends somewhere else fades out and back in, so the loop never jumps.

New moves also need an entry with a written how-to in `src/data/ex6.json`. Skills built from them go in `src/data/skills2.json`.

Colour only the main muscles: four at most. Raise `VER` in `src/ui/Demo.tsx` after any change to `public/fig`.
New skills that people add are matched to a figure by name in `src/engine/demo.ts`.
