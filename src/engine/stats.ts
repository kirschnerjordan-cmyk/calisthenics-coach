import { addDays, mondayOf, todayStr } from './dates';
import { exOf, skillDef } from './library';
import { computePRs, logSets, pathSkills, type Best } from './training';
import { hms, r1, r2 } from './units';
import type { Cardio, CardioType, State } from './types';

// Every number shown on Progress and Cardio is derived here from the raw logs.

// ---------- cardio ----------
export const CARDIO: { id: CardioType; n: string }[] = [
  { id: 'run', n: 'Run' }, { id: 'walk', n: 'Walk' }, { id: 'bike', n: 'Cycle' }, { id: 'swim', n: 'Swim' },
];
export const cardioType = (r: Cardio) => r.act || 'run';
export const cardioName = (r: Cardio) => CARDIO.find(c => c.id === cardioType(r))?.n || 'Other';

/** Average pace or speed for a session: min/km on foot, km/h on a bike, min/100 m in the water. */
export function paceText(act: string, km: number, sec: number | null): string {
  if (!(km > 0) || !sec || !(sec > 0)) return '—';
  if (act === 'bike') return `${r1(km / (sec / 3600))} km/h`;
  if (act === 'swim') return `${hms(sec / (km * 10))} /100 m`;
  return `${hms(sec / km)} /km`;
}

const runs = (S: State) => S.running.runs.filter(r => cardioType(r) === 'run');

/** Longest single run in km. */
export function longestRun(S: State): number {
  return r2(Math.max(0, ...runs(S).map(r => +r.km || 0)));
}

/** Fastest kilometer: the best average pace over any run of at least 1 km. */
export function best1k(S: State): { sec: number; date: string } | null {
  let best: { sec: number; date: string } | null = null;
  for (const r of runs(S)) {
    if (r.needsReview) continue;
    const tracked = r.bests?.['1 km'];
    const avg = +r.km >= 1 && r.sec ? r.sec / r.km : null;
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
  return { strength, cardio, total: strength + cardio };
}

/** Weeks in a row (Monday to Sunday, ending this week or last) with at least one logged session. */
export function weeklyStreak(S: State, today = todayStr()): number {
  const weeks = new Set([...S.logs.filter(l => logSets(l) > 0).map(l => mondayOf(l.date)), ...S.running.runs.map(r => mondayOf(r.date))]);
  let n = 0, w = mondayOf(today);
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
