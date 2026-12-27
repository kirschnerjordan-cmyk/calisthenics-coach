import { figureFor } from './demo';
import { words } from './skillbuild';
import { MORE_STRETCHES, STRETCHES } from './stretch';

// The master exercise list. A name someone types is checked against it, so only real exercises get a picture and a how-to.
// It joins the app's own stretches, a short list of common physical-therapy moves, and about 900 exercises from
// Free Exercise DB (names only; its photos and instructions are not used, the steps were written for FlexIQ: tools/lifts/howto.py).

export interface Item { n: string; stretch: boolean; muscle: string; how: string[]; fig: string | null }

const PT: [string, 0 | 1, string, string, string[]?][] = [
  ['Sleeper stretch', 1, 'shoulders', 'Lie on the sore side with that elbow bent in front of you. Gently press the forearm toward the floor with the other hand.'],
  ['Towel shoulder stretch', 1, 'shoulders', 'Hold a towel behind your back, one hand high and one low. Pull up gently with the top hand.', ['towel stretch', 'behind back towel stretch', 'internal rotation towel stretch']],
  ['Couch stretch', 1, 'quadriceps', 'Kneel with the back shin up a couch or wall and the other foot in front. Lift your chest and squeeze the back glute.'],
  ['90/90 hip stretch', 1, 'glutes', 'Sit with both knees bent at right angles, one in front and one to the side. Lean over the front shin.', ['90 90 stretch', '90/90 hip']],
  ['Happy baby', 1, 'adductors', 'Lie on your back, hold the outsides of your feet and pull the knees toward your armpits.'],
  ['Downward dog', 1, 'hamstrings', 'From hands and feet, lift the hips high, press the chest toward the legs and let the heels sink.', ['downward facing dog', 'down dog']],
  ['Thread the needle', 1, 'middle back', 'On hands and knees, slide one arm under the other and rest the shoulder on the floor.'],
  ['Lizard pose', 1, 'quadriceps', 'From a long lunge, bring both hands inside the front foot and sink the hips.', ['lizard stretch']],
  ['Sphinx pose', 1, 'abdominals', 'Lie face down, rest on your forearms and let the lower back relax.', ['sphinx stretch']],
  ['Seated spinal twist', 1, 'lower back', 'Sit tall, cross one foot over the other leg and turn toward the raised knee.'],
  ['Lying spinal twist', 1, 'lower back', 'Lie on your back, drop both knees to one side and keep the shoulders down.', ['supine twist']],
  ['Ankle dorsiflexion stretch', 1, 'calves', 'Half kneel facing a wall and drive the front knee toward it with the heel down.', ['knee to wall', 'ankle mobility']],
  ['Wall angels', 0, 'shoulders', 'Stand with your back to a wall and slide your arms up and down without losing contact.', ['wall slide']],
  ['Chin tuck', 0, 'neck', 'Draw your chin straight back, as if making a double chin. Hold, then relax.'],
  ['Band pull apart', 0, 'shoulders', 'Hold a band in front at shoulder height and pull the hands apart until it touches your chest.'],
  ['Shoulder dislocates', 0, 'shoulders', 'Hold a stick or band wide and take it slowly over your head and behind you with straight arms.', ['shoulder pass through']],
  ['Pendulum exercise', 0, 'shoulders', 'Lean on a table and let the arm hang. Move your body so the arm swings in small circles.', ['codman pendulum']],
  ['Clamshell', 0, 'abductors', 'Lie on your side with knees bent, feet together. Open the top knee without rolling back.', ['clam shell']],
  ['Straight leg raise', 0, 'quadriceps', 'Lie on your back with one knee bent. Tighten the thigh of the straight leg and lift it until your thighs are level, then lower slowly.'],
  ['Supine sciatic nerve slider', 0, 'hamstrings', 'On your back, hold behind one thigh. Straighten the knee as you let your head go back, then bend it as you tuck your chin. Move smoothly and ease off if it tingles.', ['sciatic nerve slider', 'sciatic nerve glide', 'sciatic nerve floss']],
  ['Glute bridge', 0, 'glutes', 'Lie on your back, knees bent, feet flat. Squeeze your glutes and lift the hips until shoulders, hips and knees line up.', ['supine bridge', 'hip bridge', 'floor bridge']],
  ['Single leg RDL', 0, 'hamstrings', 'Stand on one leg with a soft knee. Push the hips back and let the other leg rise behind you, back flat, then stand up.', ['single leg romanian deadlift', 'single leg deadlift']],
  ['Single leg RDL, 3 way', 0, 'hamstrings', 'Hinge on one leg and reach to the outside, the middle and the inside, keeping the hips level.', ['single leg deadlift 3 way', 'single leg romanian deadlift 3 way']],
  ['Side-lying leg raise', 0, 'abductors', 'Lie on your side, top leg straight and in line with your body. Lift it without rolling back, then lower slowly.', ['side lying hip abduction']],
  ['Wall sit', 0, 'quadriceps', 'Slide down a wall until your thighs are level and hold, knees over ankles.'],
  ['Bird dog', 0, 'lower back', 'On hands and knees, reach one arm and the opposite leg long, then switch.'],
  ['Dead bug', 0, 'abdominals', 'Lie on your back, arms up and knees bent. Lower the opposite arm and leg while the back stays flat.'],
  ['External rotation', 0, 'shoulders', 'Elbow bent at your side, rotate the forearm outward against a band or light weight.', ['band external rotation', 'shoulder external rotation']],
  ['Internal rotation', 0, 'shoulders', 'Elbow bent at your side, rotate the forearm toward your stomach against a band or light weight.', ['band internal rotation']],
  ['Terminal knee extension', 0, 'quadriceps', 'With a band behind the knee, straighten the leg fully and squeeze the thigh.'],
  ['Calf raise', 0, 'calves', 'Rise onto your toes, pause, and lower slowly.'],
  ['Nerve glide', 0, 'forearms', 'Slowly straighten and bend the arm or leg as your therapist showed, without holding a stretch.', ['nerve floss']],
  ['Jefferson curl', 0, 'hamstrings', 'Standing on a box with a light weight, round down one vertebra at a time, then roll back up.'],
];

const NOISE = new Set(['stretch', 'pose', 'exercise']);
const tokens = (n: string) => words(n).filter(w => !NOISE.has(w));
const key = (n: string) => [...tokens(n)].sort().join(' ');

interface Entry { item: Item; k: string; t: string[] }
function index(rows: { item: Item; also?: string[] }[]): Entry[] {
  return rows.flatMap(({ item, also }) => [item.n, ...(also || [])].map(n => ({ item, k: key(n), t: tokens(n) })));
}
const own = index([
  ...[...STRETCHES, ...MORE_STRETCHES].map(s => ({ item: { n: s.n, stretch: true, muscle: '', how: [s.cue], fig: `stretch_${s.id}` } })),
  ...PT.map(([n, st, muscle, how, also]) => ({ item: { n, stretch: !!st, muscle, how: [how], fig: figureFor(n) }, also })),
]);

let all: Entry[] | null = null;
/** Loads the big list once. Offline with nothing saved, the app's own list still works and the next call tries again. */
export async function loadCatalog(): Promise<(name: string, stretch: boolean) => Lookup> {
  if (!all) {
    try {
      const rows = (await import('../data/catalog.json')).default as unknown as [string, number, string, string[]][];
      all = [...own, ...index(rows.map(([n, st, muscle, how]) => ({ item: { n, stretch: !!st, muscle, how, fig: figureFor(n) } })))];
    } catch { return (name, stretch) => lookup(own, name, stretch); }
  }
  return (name, stretch) => lookup(all!, name, stretch);
}

/** The written steps filed under exactly this name, or none. */
export async function catalogSteps(name: string): Promise<string[]> {
  try { return ((await import('../data/catalog.json')).default as unknown as [string, number, string, string[]][]).find(r => r[0] === name)?.[3] || []; } catch { return []; }
}

export type Lookup = { found: Item; options: [] } | { found: null; options: Item[] };

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
const near = (a: string, b: string) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a) || distance(a, b) <= (Math.min(a.length, b.length) >= 7 ? 2 : 1)));
const pairs = (s: string) => Array.from({ length: Math.max(0, s.length - 1) }, (_, i) => s.slice(i, i + 2));
function dice(a: string, b: string): number {
  const x = pairs(a), left = pairs(b);
  if (!x.length || !left.length) return 0;
  const total = x.length + left.length;
  let same = 0;
  for (const p of x) { const i = left.indexOf(p); if (i >= 0) { same++; left.splice(i, 1); } }
  return (2 * same) / total;
}

/** An exact name is accepted. Anything else is only offered as a choice; nothing is ever guessed for the person. */
function lookup(entries: Entry[], name: string, stretch: boolean): Lookup {
  const k = key(name), q = tokens(name);
  if (!k) return { found: null, options: [] };
  const hit = entries.find(e => e.k === k && e.item.stretch === stretch) || entries.find(e => e.k === k);
  if (hit) return { found: hit.item, options: [] };
  const flat = q.join('');
  const scored = new Map<Item, number>();
  for (const e of entries) {
    const shared = q.filter(w => e.t.some(t => near(w, t))).length;
    const score = Math.max((2 * shared) / (q.length + e.t.length), dice(flat, e.t.join('')) - 0.05) + (e.item.fig ? 0.02 : 0) + (stretch && e.item.stretch ? 0.02 : 0);
    if (score >= 0.55 && score > (scored.get(e.item) || 0)) scored.set(e.item, score);
  }
  return { found: null, options: [...scored].sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]) };
}
