import { addDays, daysBetween, dowOf, sundayOf, todayStr, uid } from './dates';
import { exOf, isTimeEx, skillDef, allSkillKeys } from './library';
import { r1 } from './units';
import type { Entry, Log, Rx, SetLog, State } from './types';

// ---------- basics ----------
export const doneSets = (e: Entry) => (e.sets || []).filter(s => s.done);
export const setVal = (S: State, id: string, s: SetLog) => (isTimeEx(S, id) ? +(s.sec || 0) : +(s.reps || 0));
export const entryPain = (e: Entry) => Math.max(0, ...(e.pain || []).map(p => +p.level || 0));
export const sortedLogs = (S: State) => S.logs.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

export function entriesFor(S: State, id: string, after?: string) {
  const out: { log: Log; entry: Entry }[] = [];
  for (const l of sortedLogs(S)) for (const e of l.entries)
    if (e.exId === id && !e.skipped && doneSets(e).length && (!after || l.date >= after)) out.push({ log: l, entry: e });
  return out;
}

export function rxText(S: State, id: string, rx?: Rx): string {
  if (!rx) return 'Log what you do';
  const u = isTimeEx(S, id) ? ' s' : '';
  const range = rx.lo === rx.hi ? `${rx.lo}${u}` : `${rx.lo}–${rx.hi}${u}`;
  return `${rx.sets} × ${range}`;
}

// ---------- plan ----------
export function planFor(S: State, date: string) {
  const base = S.schedule[String(dowOf(date))] || { cal: null };
  const o = S.overrides[date] || {};
  let cal = 'cal' in o ? (o.cal ?? null) : base.cal;
  if (S.programStart && date < S.programStart && !('cal' in o)) cal = null;
  return { cal, skipped: !!o.skip, moved: o.from || null };
}

/** The next planned workout after a date, within two weeks. */
export function nextPlanned(S: State, from: string) {
  for (let i = 1; i <= 14; i++) { const d = addDays(from, i); const k = planFor(S, d).cal; if (k && S.sessions[k]) return { date: d, key: k }; }
  return null;
}

// ---------- records ----------
export interface Metric { key: string; v: number; label: string; text: (v: number) => string }

export function realAssist(S: State, kg: number, mid?: string) {
  const m = (S.machines || []).find(x => x.id === (mid || 'm1'));
  const r = m && +(m.ratio || 0) > 0 ? +m.ratio! : 1;
  return r1(kg * r);
}

export function prMetric(S: State, id: string, e: Entry): Metric | null {
  const d = exOf(S, id);
  const ds = doneSets(e).filter(s => s.tech !== 'poor' && s.rom !== 'partial');
  if (!ds.length) return null;
  if (d.t === 'assist') {
    const ok = ds.filter(s => (+(s.reps || 0)) >= 5 && s.assistKg != null && s.assistKg !== '');
    if (!ok.length) return null;
    return { key: id + '|' + (e.machineId || 'm1'), v: -Math.min(...ok.map(s => +s.assistKg!)), label: 'Lowest assistance for 5+ reps', text: v => `${-v} kg help` };
  }
  if (d.t === 'weight' || d.t === 'weighted') {
    const v = Math.max(...ds.map(s => (+(s.kg || 0)) * (1 + (+(s.reps || 0)) / 30)));
    return v ? { key: id, v: r1(v), label: 'Estimated 1-rep max', text: v => `${v} kg` } : null;
  }
  const v = Math.max(...ds.map(s => setVal(S, id, s)));
  const t = isTimeEx(S, id);
  return { key: id + (d.opts ? '|' + (e.opt || 0) : ''), v, label: t ? 'Longest hold' : 'Most reps in a set', text: v => (t ? `${v} s` : `${v} reps`) };
}

export function computePRs(S: State) {
  const best: Record<string, { v: number; date: string; exId: string; m: Metric }> = {};
  const events: { date: string; exId: string; from: number; to: number; m: Metric }[] = [];
  for (const l of sortedLogs(S)) for (const e of l.entries) {
    if (e.skipped) continue;
    const m = prMetric(S, e.exId, e); if (!m) continue;
    const b = best[m.key];
    if (!b) best[m.key] = { v: m.v, date: l.date, exId: e.exId, m };
    else if (m.v > b.v) { events.push({ date: l.date, exId: e.exId, from: b.v, to: m.v, m }); best[m.key] = { v: m.v, date: l.date, exId: e.exId, m }; }
  }
  return { best, events };
}

// ---------- skills ----------
function bwAt(S: State, log: Log) { return log.bw || S.profile.weightKg || 70; }

function setMeets(S: State, e: Entry, s: SetLog, c: Record<string, number>, log: Log) {
  if (!s.done || s.tech === 'poor') return false;
  if (c.reps && (+(s.reps || 0)) < c.reps) return false;
  if (c.sec && (+(s.sec || 0)) < c.sec) return false;
  if (c.kg && (+(s.kg || 0)) < c.kg) return false;
  if (c.kgPct && (+(s.kg || 0)) / bwAt(S, log) * 100 < c.kgPct) return false;
  if (c.assistPct != null) {
    if (s.assistKg == null || s.assistKg === '') return false;
    if (realAssist(S, +s.assistKg, e.machineId) / bwAt(S, log) * 100 > c.assistPct) return false;
  }
  return true;
}

export function firstMeet(S: State, exIds: string[], c: Record<string, number>, after: string | null): string | null {
  if (c.count) {
    let n = 0;
    for (const l of sortedLogs(S)) { if (after && l.date < after) continue;
      for (const e of l.entries) if (exIds.includes(e.exId) && doneSets(e).length && entryPain(e) < 3) { n++; if (n >= c.count) return l.date; } }
    return null;
  }
  for (const l of sortedLogs(S)) { if (after && l.date < after) continue;
    for (const e of l.entries) {
      if (!exIds.includes(e.exId) || e.skipped || entryPain(e) >= 4) continue;
      if (c.opt != null && (e.opt || 0) < c.opt) continue;
      if (doneSets(e).filter(s => setMeets(S, e, s, c, l)).length >= (c.sets || 1)) return l.date;
    } }
  return null;
}

export interface LevelState { i: number; n: string; note?: string; done: boolean; date: string | null; manual: boolean }

export function skillLevels(S: State, k: string): LevelState[] {
  const def = skillDef(S, k); if (!def) return [];
  const st = S.skills[k] || { manual: {}, resetAt: null, active: false };
  return def.levels.map((lv, i) => {
    const man = st.manual && st.manual[i];
    const auto = lv.ex && lv.c ? firstMeet(S, lv.ex, lv.c, st.resetAt || null) : null;
    const date = man ? man.date : auto;
    return { i, n: lv.n, note: lv.note, done: !!date, date, manual: !!man };
  });
}
export function skillCurrent(S: State, k: string) {
  const levels = skillLevels(S, k);
  const cur = levels.find(x => !x.done) || null;
  const done = levels.filter(x => x.done).length;
  return { levels, cur, done, total: levels.length, pct: levels.length ? done / levels.length : 0 };
}
export function pathSkills(S: State): string[] {
  const order = (S.skillOrder || []).filter(k => skillDef(S, k));
  return order.length ? order : allSkillKeys(S).filter(k => S.skills[k]?.active);
}

// ---------- weekly goals (shared as percentages only) ----------
export function weekGoals(S: State, ws: string) {
  const we = addDays(ws, 6), tgt: Record<string, number> = {}, act: Record<string, number> = {};
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), k = planFor(S, d).cal; if (!k || !S.sessions[k]) continue;
    S.sessions[k].items.forEach(it => { const rx = S.rx[it.exId]; if (!rx) return; const v = (it.sets || rx.sets || 0) * (rx.lo || 0); if (v > 0) tgt[it.exId] = (tgt[it.exId] || 0) + v; });
  }
  S.logs.forEach(l => { if (l.date < ws || l.date > we) return;
    l.entries.forEach(e => { if (e.skipped || !tgt[e.exId]) return; doneSets(e).forEach(s => { act[e.exId] = (act[e.exId] || 0) + setVal(S, e.exId, s); }); }); });
  const list = Object.keys(tgt).map(id => ({ id, n: exOf(S, id).n, pct: Math.round((act[id] || 0) / tgt[id] * 100), goal: tgt[id], done: act[id] || 0, run: false }));
  const rg = +(S.running.weekGoalKm || 0);
  if (rg > 0) { const km = S.running.runs.filter(r => r.date >= ws && r.date <= we).reduce((t, r) => t + (+r.km || 0), 0); list.push({ id: 'run', n: 'Running distance', pct: Math.round(km / rg * 100), goal: rg, done: km, run: true }); }
  const overall = list.length ? Math.round(list.reduce((t, x) => t + x.pct, 0) / list.length) : null;
  return { list: list.sort((a, b) => b.pct - a.pct), overall, ws, we };
}
export function goalWords(p: number): string {
  return p >= 300 ? 'tripled the goal' : p >= 200 ? 'doubled the goal' : p > 100 ? `beat the goal by ${p - 100}%` : p === 100 ? 'hit the goal' : `${p}% of the goal`;
}

// ---------- plateau check ----------
export function plateauScan(S: State, today = todayStr()) {
  const cut = addDays(today, -20), from = addDays(today, -56);
  const g: Record<string, { id: string; m: Metric; pts: { d: string; v: number }[] }> = {};
  sortedLogs(S).forEach(l => { if (l.date < from) return;
    l.entries.forEach(e => { if (e.skipped) return; const m = prMetric(S, e.exId, e); if (!m) return; (g[m.key] ||= { id: e.exId, m, pts: [] }).pts.push({ d: l.date, v: m.v }); }); });
  const out = { plateau: [] as { id: string; n: string; weeks: number; before: string; recent: string }[], up: [] as { id: string; n: string }[], few: 0 };
  Object.values(g).forEach(x => {
    const early = x.pts.filter(p => p.d < cut), late = x.pts.filter(p => p.d >= cut);
    const span = daysBetween(x.pts[0].d, x.pts[x.pts.length - 1].d);
    if (early.length < 2 || late.length < 2 || span < 21) { out.few++; return; }
    const be = Math.max(...early.map(p => p.v)), bl = Math.max(...late.map(p => p.v));
    const n = exOf(S, x.id).n;
    if (bl > be) out.up.push({ id: x.id, n }); else out.plateau.push({ id: x.id, n, weeks: Math.round(span / 7), before: x.m.text(be), recent: x.m.text(bl) });
  });
  return out;
}

// ---------- progression after a workout ----------
export interface Proposal { id: string; exId: string; kind: 'raise' | 'harder'; to: Partial<Rx> & { exId?: string }; reason: string }

function qualifies(S: State, id: string, e: Entry, rx: Rx) {
  const ds = doneSets(e);
  if (ds.length < rx.sets || entryPain(e) > 0) return false;
  if (ds.some(s => s.tech === 'poor' || (s.rir != null && +s.rir === 0))) return false;
  return ds.every(s => setVal(S, id, s) >= rx.hi);
}

/** Rule from the original app: progress only after two sessions in a row at the top of the range, one variable at a time. */
export function evaluate(S: State, log: Log): { notes: string[]; proposals: Proposal[] } {
  const notes: string[] = [], proposals: Proposal[] = [];
  for (const e of log.entries) {
    const id = e.exId, d = exOf(S, id), rx = S.rx[id];
    if (!rx || e.booster || e.skipped || !doneSets(e).length) continue;
    if (entryPain(e) > 0) { notes.push(`${d.n}: discomfort noted, so the target stays the same.`); continue; }
    if (d.t === 'assist' || d.t === 'weight' || d.t === 'weighted') continue; // load-based progression comes in the next phase
    if (!d.adv || !qualifies(S, id, e, rx)) continue;
    const prev = entriesFor(S, id).filter(x => x.log.id !== log.id && x.log.date <= log.date).pop();
    if (!prev || !qualifies(S, id, prev.entry, rx)) { notes.push(`${d.n}: top of the target reached. Do it again next time to move up.`); continue; }
    const step = d.step || 1, adv = d.adv.val;
    if (rx.hi >= adv) {
      const h = (d.h || []).find(x => exOf(S, x).n && !Object.values(S.sessions).some(s => s.items.some(i => i.exId === x)));
      if (h) proposals.push({ id: uid(), exId: id, kind: 'harder', to: { exId: h }, reason: `Top target reached in two workouts in a row. Ready to try ${exOf(S, h).n}.` });
      continue;
    }
    const lo = Math.min(rx.lo + step, adv), hi = Math.min(rx.hi + step, adv);
    proposals.push({ id: uid(), exId: id, kind: 'raise', to: { lo, hi }, reason: `All ${rx.sets} sets hit ${rx.hi}${isTimeEx(S, id) ? ' s' : ''} in two workouts in a row. Raise the target to ${lo}–${hi}${isTimeEx(S, id) ? ' s' : ''}.` });
  }
  return { notes, proposals };
}

export function streak(S: State, today = todayStr()): number {
  // Consecutive weeks (ending this week) with at least one logged workout.
  const weeks = new Set(S.logs.filter(l => l.entries.some(e => doneSets(e).length)).map(l => sundayOf(l.date)));
  let n = 0, w = sundayOf(today);
  if (!weeks.has(w)) w = addDays(w, -7);
  while (weeks.has(w)) { n++; w = addDays(w, -7); }
  return n;
}
