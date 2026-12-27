import { isDate, uid } from './dates';

// Repairs saved or imported data before the app uses it. A damaged or hostile file must never be able to
// crash a screen, so anything with the wrong shape is dropped or replaced with a safe value.

type Obj = Record<string, any>;
const isObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);
const text = (x: unknown, max: number) => (typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, max) : '');
const fin = (x: unknown): x is number => typeof x === 'number' && isFinite(x);
const list = (x: unknown): Obj[] => (Array.isArray(x) ? x.filter(isObj) : []);
const strings = (x: unknown, max = 200) => (Array.isArray(x) ? x.filter(v => typeof v === 'string').map(v => v.slice(0, max)) : []);
/** Names every object already has (like `constructor`), which must never be used as an id. */
const BANNED = { has: (k: string) => k in {} || k === 'prototype' };
/** Copies an object, keeping only safe keys whose value passes `ok`. */
const dict = (x: unknown, ok: (v: any) => boolean): Obj => {
  const out: Obj = {};
  if (isObj(x)) for (const k of Object.keys(x)) if (!BANNED.has(k) && k.length <= 80 && ok(x[k])) out[k] = x[k];
  return out;
};
const TYPES = ['reps', 'time', 'assist', 'weight', 'weighted'];
const days = (x: unknown) => (Array.isArray(x) ? [...new Set(x.map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))] : undefined);
const SET_KEYS = ['reps', 'sec', 'kg', 'assistKg'];

const cleanSet = (s: Obj): Obj => {
  const o: Obj = { ...s };
  for (const k of SET_KEYS) if (o[k] != null && !(isFinite(+o[k]) && +o[k] >= 0 && +o[k] <= 1e5)) delete o[k];
  return o;
};

export function cleanState(raw: Obj): Obj {
  const r: Obj = dict(raw, () => true);
  // An empty value must not replace a working default.
  for (const k of ['rx', 'sessions', 'schedule', 'overrides', 'skills']) if (!isObj(r[k])) delete r[k];
  if (!Array.isArray(r.skillOrder)) delete r.skillOrder;
  r.logs = list(r.logs).filter(l => isDate(l.date) && Array.isArray(l.entries)).map(l => ({
    ...l, id: text(l.id, 60) || uid(), title: l.title == null ? undefined : text(l.title, 200), kind: l.kind == null ? undefined : text(l.kind, 80),
    durSec: fin(l.durSec) && l.durSec >= 0 ? l.durSec : undefined,
    entries: list(l.entries).filter(e => typeof e.exId === 'string' && !BANNED.has(e.exId) && Array.isArray(e.sets)).map(e => ({ ...e, sets: list(e.sets).map(cleanSet) })),
  }));
  const run = isObj(r.running) ? r.running : {};
  r.running = {
    ...run, goalKm: fin(run.goalKm) && run.goalKm > 0 ? run.goalKm : undefined, goal1kSec: fin(run.goal1kSec) && run.goal1kSec > 0 ? run.goal1kSec : undefined,
    runs: list(run.runs).filter(c => isDate(c.date) && isFinite(+c.km) && +c.km >= 0 && +c.km <= 1000).map(c => ({
      ...c, id: text(c.id, 60) || uid(), km: +c.km, sec: c.sec != null && isFinite(+c.sec) && +c.sec > 0 ? +c.sec : null, act: c.act == null ? undefined : text(c.act, 40), name: c.name == null ? undefined : text(c.name, 40), effort: ['easy', 'moderate', 'hard'].includes(c.effort) ? c.effort : undefined, note: c.note == null ? undefined : text(c.note, 500),
    })),
  };
  r.bw = list(r.bw).filter(b => isDate(b.date) && isFinite(+b.kg) && +b.kg > 0 && +b.kg <= 1000).map(b => ({ ...b, kg: +b.kg }));
  r.customSkills = list(r.customSkills).filter(s => typeof s.id === 'string' && !BANNED.has(s.id) && Array.isArray(s.levels)).map(s => ({
    ...s, n: text(s.n, 80) || 'Skill', diff: fin(s.diff) ? s.diff : undefined,
    levels: list(s.levels).slice(0, 60).map(l => ({ ...l, n: text(l.n, 200) || 'Step', ex: l.ex == null ? undefined : strings(l.ex, 80), c: l.c == null ? undefined : isObj(l.c) ? l.c : undefined, note: l.note == null ? undefined : text(l.note, 300), pic: l.pic == null ? undefined : text(l.pic, 60), how: l.how == null ? undefined : strings(l.how, 500).slice(0, 8) })),
  })).filter(s => s.levels.length);
  r.customExercises = list(r.customExercises).filter(e => typeof e.id === 'string' && !BANNED.has(e.id)).map(e => ({
    ...e, n: text(e.n, 80) || 'Exercise', t: TYPES.includes(e.t) ? e.t : 'reps',
    ...Object.fromEntries(['i', 'x', 'h', 'opts'].filter(k => e[k] != null).map(k => [k, strings(e[k], 500)])),
  }));
  const between = (x: unknown, lo: number, hi: number) => (fin(+(x as number)) && +(x as number) >= lo ? Math.min(hi, Math.round(+(x as number))) : undefined);
  r.myStretches = list(r.myStretches).filter(s => typeof s.id === 'string' && s.id.startsWith('my_') && s.id.length <= 60).slice(0, 200).map(s => ({
    id: s.id, n: text(s.n, 60) || 'Stretch', cue: text(s.cue, 500), sec: between(s.sec, 5, 600) || 30, reps: between(s.reps, 1, 100), rounds: between(s.rounds, 1, 10), sides: s.sides === true,
    fig: s.fig == null ? undefined : text(s.fig, 60), how: s.how == null ? undefined : strings(s.how, 500).slice(0, 8),
  }));
  r.stretchKg = dict(r.stretchKg, v => fin(v) && v > 0 && v <= 500);
  r.stretchLog = list(r.stretchLog).filter(x => isDate(x.date) && typeof x.id === 'string' && x.id.length <= 60 && !BANNED.has(x.id)).slice(-600)
    .map(x => ({ date: x.date, id: x.id, sec: between(x.sec, 1, 3600), reps: between(x.reps, 1, 1000), sets: between(x.sets, 1, 100) || 1, kg: fin(x.kg) && x.kg > 0 && x.kg <= 500 ? x.kg : undefined,
      each: Array.isArray(x.each) ? x.each.filter((n: unknown) => fin(n) && (n as number) >= 1 && (n as number) <= 1000).slice(0, 100) : undefined }));
  r.myRoutines = list(r.myRoutines).filter(x => typeof x.id === 'string' && x.id.startsWith('r_') && x.id.length <= 60).slice(0, 50)
    .map(x => ({ id: x.id, n: text(x.n, 60) || 'My routine', ids: strings(x.ids, 60).slice(0, 50) }));
  r.machines = list(r.machines).filter(m => typeof m.id === 'string');
  if (r.sessions != null) {
    const s = dict(r.sessions, v => isObj(v) && Array.isArray(v.items));
    for (const k of Object.keys(s)) s[k] = { ...s[k], n: text(s[k].n, 200) || 'Workout', focus: s[k].focus == null ? undefined : text(s[k].focus, 400), items: list(s[k].items).filter(i => typeof i.exId === 'string' && !BANNED.has(i.exId)).slice(0, 60).map(i => ({ ...i, sets: i.sets == null ? undefined : between(i.sets, 1, 20), rest: i.rest == null ? undefined : between(i.rest, 0, 900) ?? 60 })) };
    r.sessions = s;
  }
  r.myDays = dict(r.myDays, v => typeof v === 'string' && v.length <= 80 && !BANNED.has(v));
  for (const d of Object.keys(r.myDays)) if (!/^[0-6]$/.test(d)) delete r.myDays[d];
  if (r.rx != null) r.rx = dict(r.rx, v => isObj(v) && fin(v.sets) && v.sets >= 1 && v.sets <= 50 && fin(v.lo) && fin(v.hi));
  if (r.schedule != null) r.schedule = dict(r.schedule, isObj);
  if (r.overrides != null) r.overrides = dict(r.overrides, isObj);
  if (r.skills != null) {
    const k = dict(r.skills, isObj);
    for (const id of Object.keys(k)) k[id] = { ...k[id], manual: dict(k[id].manual, v => isObj(v)), skipped: k[id].skipped == null ? undefined : Array.isArray(k[id].skipped) ? k[id].skipped.filter(Number.isInteger) : undefined, resetAt: typeof k[id].resetAt === 'string' ? k[id].resetAt : null };
    r.skills = k;
  }
  if (r.baseline != null) r.baseline = isObj(r.baseline) && isDate(r.baseline.date) && isObj(r.baseline.a) ? { date: r.baseline.date, a: dict(r.baseline.a, fin) } : undefined;
  if (typeof r.runOn !== 'boolean') r.runOn = undefined;
  r.legal = typeof r.legal === 'string' ? r.legal.slice(0, 20) : undefined;
  r.calDays = days(r.calDays); r.cardioDays = days(r.cardioDays);
  if (r.skillOrder != null) r.skillOrder = strings(r.skillOrder, 80).filter(k => !BANNED.has(k));
  if (r.programStart != null && !isDate(r.programStart)) r.programStart = null;
  if (r.planGen != null && !fin(r.planGen)) delete r.planGen;
  // A clock far in the future would make every later edit look old, so it is pulled back to now.
  const at = +r.updatedAt;
  r.updatedAt = isFinite(at) && at > 0 ? Math.min(at, Date.now() + 86400000) : 0;
  return r;
}
