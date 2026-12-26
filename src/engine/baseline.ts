import { SKILLS, allSkillKeys, exOf, isRetired, skillDef } from './library';
import { markDone, skillTree } from './training';
import { todayStr } from './dates';
import type { SkillLevel, State } from './types';

// The quick starting check. A few plain questions, and each one only appears when the earlier answers make it
// worth asking. The answers are then applied to every skill path, so nobody is quizzed skill by skill.

export type Answers = Record<string, number>;
export interface Question { id: string; q: string; hint?: string; opts: [number, string][]; show?: (a: Answers) => boolean }
const at = (a: Answers, id: string) => a[id] ?? -1;

export const QUESTIONS: Question[] = [
  { id: 'pull', q: 'Pull-ups in a row', hint: 'full hang to chin over the bar', opts: [[0, '0'], [1, '1–2'], [3, '3–4'], [5, '5–7'], [8, '8–9'], [10, '10–14'], [15, '15+']] },
  { id: 'hang', q: 'How long can you hang from a bar?', opts: [[0, 'Under 10 s'], [10, '10 s'], [30, '30 s'], [60, '1 min+']], show: a => at(a, 'pull') === 0 },
  { id: 'push', q: 'Push-ups in a row', opts: [[0, '0'], [1, '1–9'], [10, '10–24'], [25, '25–39'], [40, '40+']] },
  { id: 'squat', q: 'Bodyweight squats in a row', hint: 'heels down, full depth', opts: [[0, '0–9'], [10, '10–19'], [20, '20–29'], [30, '30+']] },
  { id: 'plank', q: 'Plank hold', opts: [[0, 'Under 30 s'], [30, '30 s'], [60, '1 min'], [120, '2 min+']] },
  { id: 'knee', q: 'Hanging knee raises in a row', hint: 'knees to hip height, no swinging', opts: [[0, '0'], [1, '1–7'], [8, '8–14'], [15, '15+']], show: a => at(a, 'pull') >= 1 || at(a, 'hang') >= 30 },
  { id: 'pistol', q: 'Single-leg (pistol) squat', opts: [[0, 'Not yet'], [1, 'Down to a box'], [2, 'Full depth']], show: a => at(a, 'squat') >= 30 },
  { id: 'dip', q: 'Parallel bar dips in a row', opts: [[0, '0'], [1, '1–4'], [5, '5–9'], [10, '10–19'], [20, '20+']], show: a => at(a, 'push') >= 10 },
  { id: 'hs', q: 'Handstand', opts: [[0, 'Not yet'], [1, 'Against a wall'], [5, 'Free, 5 s'], [10, 'Free, 10 s'], [30, 'Free, 30 s+']], show: a => at(a, 'push') >= 25 },
  { id: 'lsit', q: 'L-sit', opts: [[0, 'Not yet'], [1, 'Knees tucked'], [5, '5 s'], [10, '10 s'], [20, '20 s+']], show: a => at(a, 'plank') >= 60 && at(a, 'push') >= 10 },
  { id: 'mu', q: 'Muscle-ups in a row', opts: [[0, '0'], [1, '1–2'], [3, '3+']], show: a => at(a, 'pull') >= 8 && at(a, 'dip') >= 5 },
  { id: 'fl', q: 'Front lever', opts: [[0, 'Not yet'], [1, 'Tuck'], [2, 'Advanced tuck'], [3, 'Straddle'], [4, 'Full']], show: a => at(a, 'pull') >= 8 },
  { id: 'pl', q: 'Planche', opts: [[0, 'Not yet'], [1, 'Tuck'], [2, 'Advanced tuck'], [3, 'Straddle'], [4, 'Full']], show: a => at(a, 'push') >= 40 },
];
/** The questions to show for the answers so far. */
export const asked = (a: Answers) => QUESTIONS.filter(q => !q.show || q.show(a));

/** What the answers say about single exercises. `sure`: asked directly. The rest follows from something harder. */
function facts(a: Answers) {
  const sure: Record<string, number> = {}, implied: Record<string, number> = {};
  const n = (id: string) => at(a, id);
  if (n('pull') >= 1) { sure.strict_pullup = n('pull'); Object.assign(implied, { dead_hang: 60, active_hang: 30, scap_pullup: 10, assisted_pullup: 8, foot_assisted_pullup: 8, negative_pullup: 5, pullup_singles: 1 }); }
  if (n('hang') >= 10) sure.dead_hang = n('hang');
  if (n('push') >= 1) sure.pushup = n('push');
  if (n('push') >= 10) Object.assign(implied, { scap_pushup: 15, knee_pushup: 15, incline_pushup: 15 });
  if (n('pull') >= 3) Object.assign(implied, { aussie_row: 12, flexed_hang: 10 });
  if (n('push') >= 25) implied.wide_pushup = 10;
  if (n('push') >= 40) Object.assign(implied, { diamond_pushup: 10, decline_pushup: 12 });
  if (n('dip') >= 1) { sure.bar_dip = n('dip'); Object.assign(implied, { pb_support: 30, seated_support: 30, scap_dip: 10, bench_dip: 15, assisted_dip: 8, negative_dip: 5 }); }
  if (n('plank') >= 30) sure.plank = n('plank');
  if (n('plank') >= 60) implied.hollow_hold = n('plank') >= 120 ? 45 : 30;
  if (n('plank') >= 120) implied.side_plank = 45;
  if (n('squat') >= 10) sure.bw_squat = n('squat');
  if (n('pistol') >= 1) sure.box_pistol = 8;
  if (n('pistol') >= 2) sure.pistol_squat = 1;
  if (n('knee') >= 1) sure.hanging_knee_raise = n('knee');
  if (n('knee') >= 15) Object.assign(implied, { compression_single: 12, tuck_comp_lift: 10 });
  if (n('hs') >= 1) { sure.wall_hs = 30; implied.overhead_elevation = 30; }
  if (n('hs') >= 5) sure.freestanding_hs = n('hs');
  if (n('lsit') >= 1) sure.tuck_lsit = 10;
  if (n('lsit') >= 5) sure.full_lsit = n('lsit');
  if (n('mu') >= 1) sure.muscle_up = n('mu');
  const lever = (id: string, list: string[]) => { if (n(id) >= 1) sure[list[n(id) - 1]] = 10; };
  lever('fl', ['tuck_fl', 'adv_tuck_fl', 'straddle_fl', 'full_fl']);
  lever('pl', ['tuck_planche', 'adv_tuck_planche', 'straddle_planche', 'full_planche']);
  return { sure, implied };
}
const meets = (lv: SkillLevel, f: Record<string, number>) => {
  const c = lv.c;
  if (!c || !lv.ex || c.kg || c.kgPct || c.count) return false;
  return lv.ex.some(e => f[e] != null && f[e] >= (c.sec || c.reps || 1));
};

/**
 * Where each answer puts someone on a path. Being able to do a step means every easier step on that path is done
 * too. After that it keeps going only through steps the answers clearly cover.
 */
export function startingStep(levels: SkillLevel[], a: Answers): number {
  const { sure, implied } = facts(a), all = { ...implied, ...sure };
  let i = levels.reduce((best, lv, k) => (meets(lv, sure) ? k + 1 : best), 0);
  while (i < levels.length && meets(levels[i], all)) i++;
  return i;
}

export const BASELINE_NOTE = 'From your starting check';
/** Notes on steps that setup ticked, rather than training. */
export const OURS = [BASELINE_NOTE, 'Set in setup'];

/** Ticks the starting steps of skills that joined the library after someone took the check. Paths they have touched are left alone. */
export function seedNewSkills(S: State) {
  if (!S.baseline?.a) return;
  for (const k of Object.keys(SKILLS)) {
    if (S.skills[k] || isRetired(k)) continue;
    const upTo = startingStep(SKILLS[k].levels, S.baseline.a);
    for (let i = 0; i < upTo; i++) markDone(S, k, i, BASELINE_NOTE);
  }
}

/** Applies the answers to every skill path and sets first targets. Steps ticked by hand or by training are left alone. */
export function applyBaseline(S: State, raw: Answers) {
  // Answers to questions that are no longer on screen don't count.
  const a: Answers = {};
  for (const q of asked(raw)) if (raw[q.id] != null) a[q.id] = raw[q.id];
  if (!Object.keys(a).length) return;
  S.baseline = { date: todayStr(), a };
  for (const k of allSkillKeys(S)) {
    const st = S.skills[k];
    if (st) for (const i of Object.keys(st.manual)) if (OURS.includes(st.manual[+i].note || '')) delete st.manual[+i];
    const upTo = startingStep(skillDef(S, k)!.levels, a);
    if (upTo) for (const n of skillTree(S, k).nodes) if (n.i < upTo && n.status !== 'done') markDone(S, k, n.i, BASELINE_NOTE);
  }
  const { sure } = facts(a);
  if (at(a, 'hang') === 0) sure.dead_hang = 8;
  for (const [id, v] of Object.entries(sure)) {
    if (S.logs.some(l => l.entries.some(e => e.exId === id))) continue;
    const time = exOf(S, id).t === 'time';
    S.rx[id] = time ? { sets: 3, lo: Math.max(5, Math.round(v * 0.6)), hi: Math.max(8, v), opt: 0 } : { sets: 3, lo: Math.max(1, Math.round(v * 0.6)), hi: Math.max(2, v), opt: 0 };
  }
}
