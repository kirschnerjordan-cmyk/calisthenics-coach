# The exercise figure

One 3D body plays every exercise. A move is a short list of key positions; the figure works out the joints in between.

- `source.json`: every exercise, its positions, captions and main muscles. `src/data/demos.json` is the trimmed copy the app reads; change both.
- `poses.js`: every position (how it touches the bar or floor, joint angles). `build.js` turns an exercise into a move and adds its equipment.
- `gym.js`: the gym lifts (barbell, dumbbell, cable, machine). `gym_lifts.py` has their names, captions, muscles and how-to; `python3 gym.py` writes them into `source.json`, `src/data/demos.json` and `src/data/ex7.json`. `python3 sheet.py out.png id,id` renders the first and last position of each move side by side for a quick look. Set `CHROME=/path/to/chrome` to bake with an installed browser.
- `more.js`, `more2.js`, `more3.js`, `more4.js`, `plyo2.js`: the rest of the weights library. One `LIFT(...)` or `JUMP(...)` holds a lift's names, muscles, mistakes, gear, captions and positions. `python3 more.py --test` checks them, `python3 look.py out.png id,id` draws a contact sheet with warnings, and `python3 more.py` writes the data files. New gear is drawn in `stage.js` under "library gear".
- `tricks.js`: flips, rolls and swings. These play one way on a clock, with a real jump arc while in the air. The notes at the top explain a position.
- `engine.js`, `solve.js`, `stage.js`, `api.js`: what runs on the phone. `sh pack.sh` joins them into `public/fig/figure.js`.
- `python3 bake.py ../../public/fig [id,id]` (after `sh pack.sh`): writes `moves.js`, the stills, thumbnails and muscle pictures. Needs `pip install playwright pillow`.
- `python3 check.py`: looks at 14 frames between every pair of positions and prints anything that goes through the floor, a bar or a bench, or a hand that leaves its grip.
- `python3 hands.py [id,id]`: prints every move where a hand sinks more than 1.2 cm into a leg or the other arm, and where the two hands sit on top of each other. A hand resting on a thigh reads 2 to 3 cm.
- `a_body.py`, `mh.py`, `b_fit.py`, `c_export.py`: rebuild `body.js` from the source models (clone Charleeh/ecorche into `ecorche/`, MakeHuman's `base.obj`, `default.mhskel`, `default_weights.mhw` and the two body targets into `makehuman/`). Needs `pip install bpy trimesh scipy`.

New moves also need an entry with a written how-to in `src/data/ex6.json`. Skills built from them go in `src/data/skills2.json`.

Colour only the main muscles: four at most. Raise `VER` in `src/ui/Demo.tsx` after any change to `public/fig`.
New skills that people add are matched to a figure by name in `src/engine/demo.ts`.
