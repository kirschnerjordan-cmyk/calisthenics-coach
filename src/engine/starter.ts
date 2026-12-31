import demos from '../data/demos.json';
import { exOf, isTimeEx } from './library';
import type { Answers } from './baseline';
import type { Rx, Session, State } from './types';

// The exercises the plan adds around someone's goals, so every week trains push, pull, legs and core.
// Each area is a ladder from easiest to hardest. A rung opens only when the starting check, or something logged since,
// says the person can do it. The rungs that are always open are the ones nobody was asked about and anyone can scale.

export type Area = 'push' | 'pull' | 'legs' | 'core';
export const AREAS: Area[] = ['push', 'pull', 'legs', 'core'];
interface Rung { id: string; lo: number; hi: number; open?: (a: Answers) => boolean }
const min = (q: string, n: number) => (a: Answers) => (a[q] ?? -1) >= n;

export const LADDERS: Record<Area, Rung[]> = {
  push: [
    { id: 'incline_pushup', lo: 6, hi: 10 }, { id: 'knee_pushup', lo: 5, hi: 8 }, { id: 'pushup', lo: 3, hi: 5, open: min('push', 1) },
    { id: 'wide_pushup', lo: 5, hi: 8, open: min('push', 10) }, { id: 'pike_pushup', lo: 5, hi: 8, open: min('push', 10) }, { id: 'bar_dip', lo: 3, hi: 5, open: min('dip', 5) },
    { id: 'diamond_pushup', lo: 6, hi: 10, open: min('push', 40) }, { id: 'decline_pushup', lo: 8, hi: 12, open: min('push', 40) },
  ],
  pull: [
    { id: 'dead_hang', lo: 10, hi: 20 }, { id: 'aussie_row', lo: 5, hi: 8 }, { id: 'active_hang', lo: 15, hi: 20, open: a => min('pull', 1)(a) || min('hang', 30)(a) },
    { id: 'scap_pullup', lo: 6, hi: 8, open: a => min('pull', 1)(a) || min('hang', 30)(a) }, { id: 'foot_assisted_pullup', lo: 5, hi: 8, open: min('pull', 1) }, { id: 'negative_pullup', lo: 3, hi: 5, open: min('pull', 1) },
    { id: 'strict_pullup', lo: 1, hi: 2, open: min('pull', 1) }, { id: 'chinup', lo: 3, hi: 5, open: min('pull', 5) }, { id: 'close_pullup', lo: 3, hi: 5, open: min('pull', 8) }, { id: 'wide_pullup', lo: 3, hi: 5, open: min('pull', 8) },
  ],
  legs: [
    { id: 'x_calf_raise', lo: 10, hi: 15 }, { id: 'x_glute_bridge', lo: 8, hi: 12 }, { id: 'x_wall_sit', lo: 15, hi: 25 }, { id: 'bw_squat', lo: 8, hi: 12, open: min('squat', 10) },
    { id: 'split_squat', lo: 6, hi: 10, open: min('squat', 20) }, { id: 'sl_glute_bridge', lo: 8, hi: 12, open: min('squat', 20) }, { id: 'bulgarian_squat', lo: 6, hi: 10, open: min('squat', 30) },
    { id: 'box_pistol', lo: 5, hi: 8, open: min('pistol', 1) }, { id: 'pistol_squat', lo: 1, hi: 2, open: min('pistol', 2) },
  ],
  core: [
    { id: 'x_bird_dog', lo: 6, hi: 10 }, { id: 'x_dead_bug', lo: 6, hi: 10 }, { id: 'crunch', lo: 8, hi: 12 }, { id: 'plank', lo: 20, hi: 30, open: min('plank', 30) }, { id: 'reverse_crunch', lo: 8, hi: 12, open: min('plank', 30) },
    { id: 'side_plank', lo: 15, hi: 25, open: min('plank', 60) }, { id: 'hollow_hold', lo: 15, hi: 25, open: min('plank', 60) }, { id: 'hanging_knee_raise', lo: 5, hi: 8, open: min('knee', 1) }, { id: 'hanging_leg_raise', lo: 5, hi: 8, open: min('knee', 15) },
  ],
};
const RUNG = new Map(AREAS.flatMap(x => LADDERS[x].map(r => [r.id, r] as const)));

/** Each answer, and the exercise that answers it. */
const ASKED: Record<string, string> = { pull: 'strict_pullup', hang: 'dead_hang', push: 'pushup', squat: 'bw_squat', plank: 'plank', knee: 'hanging_knee_raise', dip: 'bar_dip' };
/** An easier move done this well opens the first rung above it. */
const OPENS: [string, number, string, number][] = [['knee_pushup', 12, 'push', 1], ['x_wall_sit', 45, 'squat', 10], ['crunch', 15, 'plank', 30], ['x_dead_bug', 12, 'plank', 30]];

/** What someone can do: the starting check, raised by what they have logged since. Null values were never answered. */
export function ability(S: State): Answers {
  const a: Answers = { ...(S.baseline?.a || {}) }, best: Record<string, number> = {};
  for (const l of S.logs) for (const e of l.entries) if (!e.skipped) for (const s of e.sets) if (s.done && s.tech !== 'poor') best[e.exId] = Math.max(best[e.exId] || 0, +((isTimeEx(S, e.exId) ? s.sec : s.reps) || 0));
  for (const [q, ex] of Object.entries(ASKED)) if (best[ex] > 0) a[q] = Math.max(a[q] ?? 0, best[ex]);
  for (const [ex, n, q, v] of OPENS) if (best[ex] >= n) a[q] = Math.max(a[q] ?? 0, v);
  return a;
}
const open = (area: Area, a: Answers) => LADDERS[area].filter(r => !r.open || r.open(a)).map(r => r.id);
/** Changes when a rung opens or closes, so the plan is rebuilt then and only then. */
export const abilitySig = (a: Answers) => AREAS.map(x => LADDERS[x].reduce((n, r, i) => n + (!r.open || r.open(a) ? 2 ** i : 0), 0).toString(36)).join('.') + (a.pull === 0 ? 'p' : '') + (a.push === 0 ? 'u' : '');

const MUSCLES: Record<Area, string> = { push: 'chest triceps fdelt serratus traps', pull: 'lats rhomb biceps lowtraps forearm rdelt', legs: 'quads glutes hams calves adductors', core: 'abs obliques hipflex lowback' };
/** The part of the body an exercise trains most, read from its own muscle picture. */
export function areaOf(ex: string, cat?: string): Area {
  for (const x of AREAS) if (LADDERS[x].some(r => r.id === ex)) return x;
  const fig = (demos.ex as unknown as Record<string, { ph?: { m: Record<string, number> }[] }>)[ex], sum: Record<string, number> = {};
  for (const p of fig?.ph || []) for (const [m, v] of Object.entries(p.m)) for (const x of AREAS) if (MUSCLES[x].split(' ').includes(m)) sum[x] = (sum[x] || 0) + v;
  const top = AREAS.filter(x => sum[x]).sort((p, q) => sum[q] - sum[p])[0];
  return top || (AREAS.includes(cat as Area) ? cat as Area : 'push');
}

/** Moves the starting check ruled out: "0 pull-ups" rules out every full pull-up, "0 push-ups" every full push-up. */
export const ruledOut = (ex: string, a: Answers) =>
  (a.pull === 0 && /pullup|chinup|muscle_up/.test(ex) && !/scap|assist|negative|singles/.test(ex)) || (a.push === 0 && /pushup|hspu/.test(ex) && !/scap|knee|incline/.test(ex))
  || (a.dip === 0 && ex === 'bar_dip') || ((a.hs ?? 9) < 5 && ex === 'freestanding_hs') || ((a.lsit ?? 9) < 5 && ex === 'full_lsit') || (a.pl === 0 && ex === 'tuck_planche');

/** The hardest open exercise for the same area that the plan does not use yet. */
export const instead = (ex: string, cat: string | undefined, a: Answers, taken: Set<string>) => open(areaOf(ex, cat), a).reverse().find(id => !taken.has(id)) || null;

// ---------- the time a session takes ----------
/** Seconds for one session: about 40 seconds of work a set, plus the rest after it. */
export const sessionSec = (S: State, s: Pick<Session, 'items'>) => s.items.reduce((t, it) => t + (it.sets || S.rx[it.exId]?.sets || 2) * (40 + (it.rest ?? 60)), 0);
const ADD = { sets: 2, rest: 45 }, ADD_SEC = ADD.sets * (40 + ADD.rest);
/** The most a planned session may take and still be called 15 minutes. */
const MOST = 1045;

export interface Goal { id: string; ex: string; n: string; step: string; cat?: string }
export interface Day { goals: Goal[]; items: Session['items'] }

/** Spreads the goals over the days, goals first, then adds easy-to-reach exercises until each day has 3 or 4 and the week covers every area. */
export function fillDays(S: State, goals: Goal[], n: number, a: Answers): Day[] {
  const itemOf = (g: Goal) => ({ exId: g.ex, rest: isTimeEx(S, g.ex) ? 45 : 60 });
  const cost = (gs: Goal[]) => sessionSec(S, { items: gs.map(itemOf) });
  const slots = (gs: Goal[]) => { const g = gs.length || 1; return Math.max(3 - g, Math.min(4 - g, Math.floor((MOST - cost(gs)) / ADD_SEC))); };
  const days: Goal[][] = Array.from({ length: n }, () => []);
  // A second goal joins a day only when the day stays short and the week still has room for every area.
  goals.forEach((g, i) => {
    const at = Array.from({ length: n }, (_, k) => (i + k) % n).find(d => {
      const day = days[d];
      if (!day.length) return true;
      if (day.length > 1 || cost([...day, g]) + ADD_SEC > MOST) return false;
      const next = days.map((x, k) => (k === d ? [...x, g] : x)), covered = new Set(next.flat().map(x => areaOf(x.ex, x.cat)));
      return next.reduce((t, x) => t + slots(x), 0) >= AREAS.length - covered.size;
    });
    if (at != null) days[at].push(g);
  });
  days.forEach((d, i) => { if (!d.length) d.push(goals[i % goals.length]); });

  const taken = new Set(goals.map(g => g.ex)), count: Record<Area, number> = { push: 0, pull: 0, legs: 0, core: 0 }, turn = { ...count }, seen = new Set<string>();
  for (const x of new Set(days.flat())) count[areaOf(x.ex, x.cat)]++;
  const pool = (x: Area, wide: boolean) => { const all = open(x, a), free = all.filter(id => !taken.has(id)); return (free.length ? free : all).slice(wide ? 0 : -3); };
  return days.map(gs => {
    const own = new Set(gs.map(g => areaOf(g.ex, g.cat))), room = slots(gs);
    const areas = AREAS.slice().sort((p, q) => +own.has(p) - +own.has(q) || count[p] - count[q]).slice(0, room);
    // Rotate through the open exercises; when that would repeat a day, step to the next combination.
    let add: string[] = [], key = '';
    for (const wide of [false, true]) {
      const lists = areas.map(x => pool(x, wide)), total = lists.reduce((t, l) => t * l.length, 1);
      for (let k = 0; k < total; k++) {
        let r = k;
        add = lists.map((l, j) => { const id = l[(turn[areas[j]] + r % l.length) % l.length]; r = Math.floor(r / l.length); return id; });
        key = [...gs.map(g => g.ex), ...add].sort().join();
        if (!seen.has(key)) break;
      }
      if (!seen.has(key)) break;
    }
    seen.add(key);
    areas.forEach(x => { count[x]++; turn[x]++; });
    for (const id of add) if (!S.rx[id]) { const r = RUNG.get(id)!; S.rx[id] = { sets: ADD.sets, lo: r.lo, hi: r.hi, opt: 0 } satisfies Rx; }
    return { goals: gs, items: [...gs.map(itemOf), ...add.map(id => ({ exId: id, rest: ADD.rest, sets: ADD.sets }))] };
  });
}
export const nameOf = (S: State, id: string) => exOf(S, id).n;
