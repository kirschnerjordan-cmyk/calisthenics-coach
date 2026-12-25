import { addDays, weekStart, todayStr } from './dates';
import { exOf, skillDef } from './library';
import { computePRs, logSets, pathSkills, type Best } from './training';
import { METRIC, YD, dIn, dOut, hms, parseHMS, r1, unitKm } from './units';
import type { Cardio, CardioType, State, Units } from './types';

// Every number shown on Progress and Cardio is derived here from the raw logs.

// ---------- cardio ----------
/**
 * Every activity the log offers. `dist`: 'need' asks for a distance, 'opt' accepts one, 'none' hides it.
 * `pace` says how speed reads: time per km or mile, distance per hour, or time per 100 m / 500 m.
 * `met` is the energy cost at an easy, moderate and hard effort, used when speed can't tell.
 */
export interface Activity { id: CardioType; n: string; dist: 'need' | 'opt' | 'none'; pace: 'pace' | 'speed' | 'p100' | 'p500'; met?: [number, number, number] }
export const CARDIO: Activity[] = [
  { id: 'run', n: 'Run', dist: 'need', pace: 'pace' },
  { id: 'walk', n: 'Walk', dist: 'need', pace: 'pace' },
  { id: 'bike', n: 'Cycle', dist: 'need', pace: 'speed' },
  { id: 'swim', n: 'Swim', dist: 'need', pace: 'p100', met: [5.3, 7, 9.8] },
  { id: 'hike', n: 'Hike', dist: 'opt', pace: 'pace', met: [5.3, 6.5, 7.8] },
  { id: 'row', n: 'Row', dist: 'opt', pace: 'p500', met: [5, 7, 8.5] },
  { id: 'elliptical', n: 'Elliptical', dist: 'opt', pace: 'speed', met: [4.5, 6, 8.5] },
  { id: 'stairs', n: 'Stairs', dist: 'none', pace: 'pace', met: [5, 7.5, 9] },
  { id: 'rope', n: 'Jump rope', dist: 'none', pace: 'pace', met: [8.8, 10.5, 12.3] },
  { id: 'hiit', n: 'HIIT', dist: 'none', pace: 'pace', met: [5, 7, 9] },
  { id: 'other', n: 'Other', dist: 'opt', pace: 'speed', met: [3.5, 6, 8.5] },
];
export const activity = (act: string): Activity => CARDIO.find(c => c.id === act) || CARDIO[CARDIO.length - 1];
export const cardioType = (r: Cardio) => r.act || 'run';
export const cardioName = (r: Cardio) => (cardioType(r) === 'other' && r.name) || CARDIO.find(c => c.id === cardioType(r))?.n || r.name || 'Other';

const swims = (act: string) => activity(act).pace === 'p100' || activity(act).pace === 'p500';
/** The unit a distance is typed in: meters or yards in the water and on a rower, otherwise km or miles. */
export const distUnit = (act: string, u: Units) => (activity(act).pace === 'p100' ? (u.d === 'mi' ? 'yd' : 'm') : activity(act).pace === 'p500' ? 'm' : u.d);
export function distOut(act: string, km: number, u: Units): number { const d = distUnit(act, u); return d === 'm' ? Math.round(km * 1000) : d === 'yd' ? Math.round(km / YD) : dOut(km, u); }
export function distIn(act: string, v: number, u: Units): number { const d = distUnit(act, u); return d === 'm' ? v / 1000 : d === 'yd' ? v * YD : dIn(v, u); }
export const distText = (act: string, km: number, u: Units = METRIC) => `${distOut(act, km, u)} ${distUnit(act, u)}`;

/** The distance one pace figure covers, in km. */
const paceKm = (act: string, u: Units) => { const p = activity(act).pace; return p === 'p500' ? 0.5 : p === 'p100' ? (u.d === 'mi' ? 100 * YD : 0.1) : unitKm(u); };
export const isSpeed = (act: string) => activity(act).pace === 'speed';
export const paceUnit = (act: string, u: Units = METRIC) => (isSpeed(act) ? (u.d === 'mi' ? 'mph' : 'km/h') : activity(act).pace === 'p500' ? '/500 m' : swims(act) ? (u.d === 'mi' ? '/100 yd' : '/100 m') : `/${u.d}`);

/** The bare pace or speed figure, the way it is typed: "5:30" or "24.5". */
export function paceValue(act: string, km: number, sec: number | null, u: Units = METRIC): string | null {
  if (!(km > 0) || !sec || !(sec > 0)) return null;
  return isSpeed(act) ? String(r1(km / unitKm(u) / (sec / 3600))) : hms(sec / km * paceKm(act, u));
}
/** Reads a typed pace or speed as seconds per km. */
export function parsePace(act: string, v: string, u: Units): number | null {
  if (isSpeed(act)) { const n = +v.replace(',', '.'); return v.trim() && n > 0 ? 3600 / (n * unitKm(u)) : null; }
  const s = parseHMS(v.includes(':') || !v.trim() ? v : `${v}:00`);
  return s ? s / paceKm(act, u) : null;
}
/** Average pace or speed with its unit. */
export function paceText(act: string, km: number, sec: number | null, u: Units = METRIC): string {
  const v = paceValue(act, km, sec, u);
  return v == null ? '—' : `${v} ${paceUnit(act, u)}`;
}

/** Whether the calorie estimate needs to ask how hard it was. */
export const needsEffort = (act: string) => !!activity(act).met;
/**
 * Estimated calories: MET x body weight x hours. Running and walking use the ACSM speed equations, cycling a
 * speed table, and everything else a MET value for the chosen effort.
 */
export function kcal(r: Pick<Cardio, 'act' | 'km' | 'sec' | 'effort'>, kg: number): number | null {
  if (!r.sec || !(r.sec > 0) || !(kg > 0)) return null;
  const act = r.act || 'run', h = r.sec / 3600, kmh = r.km > 0 ? r.km / h : 0, a = activity(act);
  let met: number;
  if (act === 'run' || act === 'walk') {
    if (!kmh) return null;
    const v = Math.min(kmh, 25) * 1000 / 60;
    met = ((kmh >= 8 || (act === 'run' && kmh > 6.4) ? 0.2 : 0.1) * v + 3.5) / 3.5;
  } else if (act === 'bike') {
    if (!kmh) return null;
    met = kmh < 16 ? 4 : kmh < 19.3 ? 6.8 : kmh < 22.5 ? 8 : kmh < 25.7 ? 10 : kmh < 32 ? 12 : 15.8;
  } else met = a.met![r.effort === 'easy' ? 0 : r.effort === 'hard' ? 2 : 1];
  return Math.round(met * kg * h);
}
/** Body weight on a date: the latest weigh-in up to then, or the profile weight. */
export function weightOn(S: State, date: string): number {
  const past = S.bw.filter(b => b.date <= date).sort((a, b) => (a.date < b.date ? -1 : 1)).pop();
  return past?.kg || S.profile.weightKg || 70;
}
/** One line for a logged session: distance, time, pace and calories, leaving out what it doesn't have. */
export function cardioLine(S: State, r: Cardio): string {
  const u = S.settings.units, act = cardioType(r), k = kcal(r, weightOn(S, r.date));
  return [r.km > 0 && distText(act, r.km, u), r.sec && hms(r.sec), r.km > 0 && r.sec && paceText(act, r.km, r.sec, u), k && `~${k} kcal`].filter(Boolean).join(' · ');
}

const runs = (S: State) => S.running.runs.filter(r => cardioType(r) === 'run');

/** Longest single run in km. */
export function longestRun(S: State): number {
  return Math.max(0, ...runs(S).map(r => +r.km || 0));
}

/** Fastest kilometer (or mile): the best average pace over any run at least that long, as seconds for that distance. */
export function best1k(S: State, dist = 1): { sec: number; date: string } | null {
  let best: { sec: number; date: string } | null = null;
  for (const r of runs(S)) {
    if (r.needsReview) continue;
    const tracked = dist === 1 ? r.bests?.['1 km'] : undefined;
    const avg = +r.km >= dist - 0.003 && r.sec ? r.sec / r.km * dist : null;
    const sec = tracked && avg ? Math.min(tracked, avg) : tracked || avg;
    if (sec && (!best || sec < best.sec)) best = { sec: Math.round(sec), date: r.date };
  }
  return best;
}

// ---------- progress ----------
/** Sessions logged in the calendar month of `today`. */
export function sessionsThisMonth(S: State, today = todayStr()) {
  const m = today.slice(0, 7);
  const strength = S.logs.filter(l => l.date.startsWith(m) && logSets(l) > 0).length;
  const cardio = S.running.runs.filter(r => r.date.startsWith(m)).length;
  const weights = (S.weights || []).filter(l => l.date.startsWith(m)).length;
  return { strength, weights, cardio, total: strength + weights + cardio };
}

/** Weeks in a row (Sunday to Saturday, ending this week or last) with at least one logged session. */
export function weeklyStreak(S: State, today = todayStr()): number {
  const weeks = new Set([...S.logs.filter(l => logSets(l) > 0).map(l => weekStart(l.date)), ...S.running.runs.map(r => weekStart(r.date)), ...(S.weights || []).map(l => weekStart(l.date))]);
  let n = 0, w = weekStart(today);
  if (!weeks.has(w)) w = addDays(w, -7);
  while (weeks.has(w)) { n++; w = addDays(w, -7); }
  return n;
}

export interface SkillBests { skill: string | null; name: string; rows: (Best & { name: string })[] }

/** Personal bests grouped by the chosen skill path each exercise belongs to. */
export function bestsBySkill(S: State): SkillBests[] {
  const all = Object.values(computePRs(S).best);
  const taken = new Set<Best>();
  const row = (b: Best) => ({ ...b, name: exOf(S, b.exId).n });
  const groups: SkillBests[] = pathSkills(S).map(k => {
    const def = skillDef(S, k)!;
    const exIds = new Set(def.levels.flatMap(l => l.ex || []));
    const mine = all.filter(b => exIds.has(b.exId) && !taken.has(b));
    mine.forEach(b => taken.add(b));
    return { skill: k, name: def.n, rows: mine.map(row) };
  });
  const rest = all.filter(b => !taken.has(b));
  if (rest.length) groups.push({ skill: null, name: 'Other exercises', rows: rest.map(row) });
  return groups.filter(g => g.rows.length);
}

/** Body-weight entries, oldest first. */
export const weightSeries = (S: State) => S.bw.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
