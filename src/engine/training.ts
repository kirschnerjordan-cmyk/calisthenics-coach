import { addDays, dowOf, weekStart, todayStr } from './dates';
import { SKILLS, exOf, isRetired, isTimeEx, skillDef, allSkillKeys } from './library';
import { METRIC, fmtW, r1, repsText } from './units';
import { ability, abilitySig, fillDays, instead, nameOf, ruledOut } from './starter';
import type { Cardio, Entry, Log, Rx, SetLog, SkillLevel, State, Units, WeightLog } from './types';

// ---------- basics ----------
export const doneSets = (e: Entry) => (e.sets || []).filter(s => s.done);
export const setVal = (S: State, id: string, s: SetLog) => (isTimeEx(S, id) ? +(s.sec || 0) : +(s.reps || 0));
const entryPain = (e: Entry) => Math.max(0, ...(e.pain || []).map(p => +p.level || 0));
const sortedLogs = (S: State) => S.logs.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
export const logSets = (l: Log) => l.entries.reduce((n, e) => n + doneSets(e).length, 0);

function entriesFor(S: State, id: string) {
  const out: { log: Log; entry: Entry }[] = [];
  for (const l of sortedLogs(S)) for (const e of l.entries)
    if (e.exId === id && !e.skipped && doneSets(e).length) out.push({ log: l, entry: e });
  return out;
}

export function rxText(S: State, id: string, rx?: Rx): string {
  const t = isTimeEx(S, id);
  if (!rx) return t ? 'Hold as long as you can with good form' : 'As many clean reps as you can';
  const range = rx.lo === rx.hi ? `${rx.lo}` : `${rx.lo}–${rx.hi}`;
  return t ? `Hold ${range} s` : repsText(range);
}

// ---------- plan ----------
/** The calisthenics session planned for a date, or null. */
export function planFor(S: State, date: string): string | null {
  const o = S.overrides[date];
  const cal = o && 'cal' in o ? (o.cal ?? null) : (S.schedule[String(dowOf(date))]?.cal ?? null);
  if (S.programStart && date < S.programStart && !(o && 'cal' in o)) return null;
  return cal && S.sessions[cal] ? cal : null;
}

// ---------- personal bests ----------
export interface Metric { key: string; v: number; label: string; text: (v: number) => string }

function realAssist(S: State, kg: number, mid?: string) {
  const m = (S.machines || []).find(x => x.id === (mid || 'm1'));
  const r = m && +(m.ratio || 0) > 0 ? +m.ratio! : 1;
  return r1(kg * r);
}

function prMetric(S: State, id: string, e: Entry): Metric | null {
  const d = exOf(S, id);
  const ds = doneSets(e).filter(s => s.tech !== 'poor' && s.rom !== 'partial');
  if (!ds.length) return null;
  if (d.t === 'assist') {
    const ok = ds.filter(s => (+(s.reps || 0)) >= 5 && s.assistKg != null && s.assistKg !== '');
    if (!ok.length) return null;
    return { key: id + '|' + (e.machineId || 'm1'), v: -Math.min(...ok.map(s => +s.assistKg!)), label: 'Least help for 5+ reps', text: v => `${fmtW(-v, S.settings.units)} help` };
  }
  if (d.t === 'weight' || d.t === 'weighted') {
    const v = Math.max(...ds.map(s => (+(s.kg || 0)) * (1 + (+(s.reps || 0)) / 30)));
    return v ? { key: id, v: r1(v), label: 'Estimated 1-rep max', text: v => fmtW(v, S.settings.units) } : null;
  }
  const v = Math.max(...ds.map(s => setVal(S, id, s)));
  if (!(v > 0)) return null;
  const t = isTimeEx(S, id);
  return { key: id + (d.opts ? '|' + (e.opt || 0) : ''), v, label: t ? 'Longest hold' : 'Most reps in a set', text: v => (t ? `${v} s` : repsText(v)) };
}

export interface Best { v: number; date: string; exId: string; m: Metric }

/** Best value per exercise, and every time a best was beaten. Computed from the raw logs. */
export function computePRs(S: State) {
  const best: Record<string, Best> = {};
  const events: { logId: string; exId: string; to: number; m: Metric }[] = [];
  for (const l of sortedLogs(S)) for (const e of l.entries) {
    if (e.skipped) continue;
    const m = prMetric(S, e.exId, e); if (!m) continue;
    const b = best[m.key];
    if (b && m.v > b.v) events.push({ logId: l.id, exId: e.exId, to: m.v, m });
    if (!b || m.v > b.v) best[m.key] = { v: m.v, date: l.date, exId: e.exId, m };
  }
  return { best, events };
}

// ---------- skill tree ----------
/** Body weight on a date: the latest weigh-in up to then, or the profile weight. Null when the person never gave one. */
export function bwAt(S: State, date: string): number | null {
  const past = S.bw.filter(b => b.date <= date).sort((a, b) => (a.date < b.date ? -1 : 1)).pop();
  return past?.kg || S.profile.weightKg || null;
}

function setMeets(S: State, e: Entry, s: SetLog, c: Record<string, number>, log: Log) {
  if (!s.done || s.tech === 'poor') return false;
  if (c.reps && (+(s.reps || 0)) < c.reps) return false;
  if (c.sec && (+(s.sec || 0)) < c.sec) return false;
  if (c.kg && (+(s.kg || 0)) < c.kg) return false;
  const bw = c.kgPct || c.assistPct != null ? bwAt(S, log.date) : null;
  if (c.kgPct && (!bw || (+(s.kg || 0)) / bw * 100 < c.kgPct)) return false;
  if (c.assistPct != null) {
    if (!bw) return false;
    if (s.assistKg == null || s.assistKg === '') return false;
    if (realAssist(S, +s.assistKg, e.machineId) / bw * 100 > c.assistPct) return false;
  }
  return true;
}

function firstMeet(S: State, exIds: string[], c: Record<string, number>, after: string | null): string | null {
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

/** One line saying what finishing a node takes. */
export function nodeTarget(lv: SkillLevel, u: Units = METRIC): string {
  if (lv.note) return lv.note;
  const c = lv.c;
  if (!c || !lv.ex) return 'Mark it done when you can do it';
  if (c.count) return `Practice it in ${c.count} ${c.count === 1 ? 'workout' : 'workouts'}`;
  const amount = c.sec ? `${c.sec} s hold` : (c.reps || 1) === 1 ? '1 clean rep' : `${c.reps} reps`;
  const sets = c.sets ? `${c.sets} sets of ` : '';
  const load = c.kg ? ` with ${fmtW(c.kg, u)} added` : c.kgPct ? ` with ${c.kgPct}% of body weight added` : c.assistPct != null ? ` with help under ${c.assistPct}% of body weight` : '';
  return `${sets}${amount}${load}${c.sets ? '' : ' in one set'}`;
}

export type NodeStatus = 'done' | 'skipped' | 'current' | 'paused' | 'locked';
/** `pct`: the target is a share of body weight. */
export interface Node { i: number; n: string; target: string; status: NodeStatus; date: string | null; manual: boolean; note?: string; exId: string | null; prereq: string | null; pct?: boolean }

const blankSkill = () => ({ manual: {}, resetAt: null, skipped: [] as number[], paused: false });

/** Every node of one skill path with its status. Skipped nodes never count as done. */
export function skillTree(S: State, k: string) {
  const def = skillDef(S, k);
  const st = S.skills[k] || blankSkill();
  const skipped = new Set(st.skipped || []);
  let cur: Node | null = null;
  const nodes: Node[] = (def?.levels || []).map((lv, i, all) => {
    const man = st.manual?.[i];
    const auto = lv.ex && lv.c ? firstMeet(S, lv.ex, lv.c, st.resetAt || null) : null;
    const date = man ? man.date : auto;
    let status: NodeStatus = date ? 'done' : skipped.has(i) ? 'skipped' : 'locked';
    const node: Node = { i, n: lv.n, target: nodeTarget(lv, S.settings?.units), status, date: date || null, manual: !!man, note: man?.note, exId: lv.ex?.[0] || null, prereq: i > 0 ? all[i - 1].n : null, pct: !!(lv.c?.kgPct || lv.c?.assistPct) };
    if (status === 'locked' && !cur) { status = st.paused ? 'paused' : 'current'; node.status = status; cur = node; }
    return node;
  });
  const done = nodes.filter(n => n.status === 'done').length;
  return { nodes, cur: cur as Node | null, done, total: nodes.length, paused: !!st.paused };
}

const skillOf = (S: State, k: string) => (S.skills[k] ||= blankSkill());

export function markDone(S: State, k: string, i: number, note: string) {
  const st = skillOf(S, k);
  st.manual[i] = { date: todayStr(), ...(note.trim() ? { note: note.trim().slice(0, 80) } : {}) };
  st.skipped = (st.skipped || []).filter(x => x !== i);
}
/** Jump to a node: every earlier node that is not done becomes skipped. */
export function skipTo(S: State, k: string, i: number) {
  const tree = skillTree(S, k), st = skillOf(S, k);
  const add = tree.nodes.filter(n => n.i < i && n.status !== 'done').map(n => n.i);
  st.skipped = [...new Set([...(st.skipped || []), ...add])].filter(x => x !== i);
}
export function resetNode(S: State, k: string, i: number) {
  const st = skillOf(S, k);
  delete st.manual[i];
  st.skipped = (st.skipped || []).filter(x => x !== i);
}
export function setPaused(S: State, k: string, paused: boolean) { skillOf(S, k).paused = paused; }

/** Chosen skill paths that still exist in the library. The first is the main goal. */
export function pathSkills(S: State): string[] {
  const order = (S.skillOrder || []).filter(k => skillDef(S, k));
  return order.length ? order : allSkillKeys(S).filter(k => S.skills[k]?.active);
}

/** Every step of the skill is done: from here on it is maintained, not learned. */
export const finished = (S: State, k: string) => { const t = skillTree(S, k); return t.total > 0 && t.done === t.total; };

/** An unfinished skill close to a finished one: the same kind of move, a little harder when there is one. */
export function nextSkill(S: State, k: string): string | null {
  const own = skillDef(S, k); if (!own?.cat) return null;
  const diff = own.diff ?? 5, chosen = new Set(S.skillOrder);
  const far = (x: string) => { const d = skillDef(S, x)!, up = (d.diff ?? 5) - diff; return (d.sub === own.sub ? 0 : 100) + (up >= 0 ? up : 20 - up); };
  const list = Object.keys(SKILLS).filter(x => x !== k && !isRetired(x) && !chosen.has(x) && SKILLS[x].cat === own.cat).sort((a, b) => far(a) - far(b));
  return list.find(x => !finished(S, x)) || null;
}

// ---------- building the plan from the chosen skills ----------
const inWeekOrder = (days: number[]) => [...new Set(days)].sort((a, b) => a - b);

function planSig(S: State) {
  return pathSkills(S).map(k => { const t = skillTree(S, k); return `${k}:${t.paused ? 'p' : t.cur ? t.cur.i : finished(S, k) ? 'm' : 'x'}`; }).join('|') + '@' + inWeekOrder(S.calDays).join('') + '~' + abilitySig(ability(S)) + '#3';
}

/** Moves a person either can do or can't do yet, and the path that teaches each one. */
const TAUGHT_BY: Record<string, string> = { strict_pullup: 'pullup', freestanding_hs: 'handstand', full_lsit: 'lsit', whspu: 'hspu', tuck_planche: 'planche', v_sit: 'vsit', elbow_lever: 'elbowlever' };

/**
 * Some paths open with a move that another path ends on: the muscle-up starts from a strict pull-up. While the person is
 * still working up to that move on its own chosen path, the day trains the next open step of that path instead of
 * asking for a move they can't do yet. Prefers a step no other day already has. `cant`: the starting check ruled the move
 * out, so its path is used even when the person did not choose it.
 */
function stepToward(S: State, own: string, ex: string, taken: Set<string>, cant: boolean): SkillLevel | null {
  const k = TAUGHT_BY[ex];
  if (!k || k === own || (!cant && !pathSkills(S).includes(k))) return null;
  const def = skillDef(S, k)!, t = skillTree(S, k);
  const at = def.levels.findIndex(l => l.ex?.includes(ex));
  if (t.paused || !t.cur || at < 0 || t.cur.i >= at) return null;
  const open = def.levels.slice(t.cur.i, at).filter((l, n) => l.ex?.length && t.nodes[t.cur!.i + n].status !== 'done');
  return open.find(l => !taken.has(l.ex![0])) || open[0] || null;
}

/**
 * Keeps the weekly plan in step with its sources (chosen skills, current nodes, chosen days).
 * The sample plan keeps its three sample workouts and only moves them to the chosen days.
 */
export function syncPlan(S: State) {
  const days = inWeekOrder(S.calDays);
  const sample = Object.keys(S.sessions).filter(k => !S.sessions[k].plan && !S.sessions[k].old && !S.sessions[k].mine).sort();
  let keys = sample;
  if (!sample.length) {
    const sig = planSig(S);
    keys = Object.keys(S.sessions).filter(k => S.sessions[k].plan).sort();
    if (S.planSig !== sig) keys = buildPlan(S, sig, days);
  }
  for (let d = 0; d < 7; d++) S.schedule[String(d)] = { cal: null };
  if (keys.length) days.forEach((d, i) => { S.schedule[String(d)].cal = keys[i % keys.length]; });
  // A day the person gave to one of their own workouts shows that workout.
  for (const d of Object.keys(S.myDays || {})) { if (S.sessions[S.myDays[d]]?.mine && S.schedule[d]) S.schedule[d].cal = S.myDays[d]; else delete S.myDays[d]; }
}

/** Rebuilds the planned sessions from the chosen skills. The person's own workouts are left alone. */
function buildPlan(S: State, sig: string, days: number[]): string[] {
  S.planSig = sig;
  for (const k of Object.keys(S.sessions)) if (!S.sessions[k].mine) delete S.sessions[k];
  const a = ability(S);
  let focus = pathSkills(S).map(id => {
    const def = skillDef(S, id)!, t = skillTree(S, id);
    if (t.paused) return null;
    const from = t.cur ? t.cur.i : def.levels.length - 1;
    const lv = def.levels.slice(from).find(l => l.ex?.length) || def.levels.slice(0, from).reverse().find(l => l.ex?.length);
    return lv ? { id, n: finished(S, id) ? `Maintain ${def.n}` : def.n, cat: def.cat as string | undefined, ex: lv.ex![0], c: lv.c || {}, step: lv.n, first: t.cur?.i === 0 } : null;
  }).filter(x => x !== null);
  const steps = new Set(focus.map(f => f.ex)), taken = new Set<string>();
  for (const f of focus) {
    // A path can open with a move the person said they can't do yet. Its easier steps come first.
    const cant = f.first && ruledOut(f.ex, a);
    const lv = stepToward(S, f.id, f.ex, steps, cant);
    if (lv) { f.ex = lv.ex![0]; f.c = lv.c || {}; f.step = lv.n; steps.add(f.ex); }
    // Two goals on the same exercise: the second one trains the same area another way.
    if (taken.has(f.ex) || (cant && !lv)) {
      const other = instead(f.ex, f.cat, a, new Set([...steps, ...taken]));
      f.ex = other || f.ex; f.c = {}; f.step = nameOf(S, f.ex);
    }
    taken.add(f.ex);
  }
  focus = focus.filter((f, i) => focus.findIndex(x => x.ex === f.ex) === i);
  if (!focus.length || !days.length) return [];
  for (const f of focus) if (!S.rx[f.ex]) {
    const time = isTimeEx(S, f.ex), hi = time ? f.c.sec || 30 : f.c.reps || 5;
    S.rx[f.ex] = { sets: Math.min(5, f.c.sets || 3), lo: time ? Math.max(5, Math.round(hi * 0.7)) : Math.max(1, Math.round(hi * 0.6)), hi, opt: 0 };
  }
  const gen = (S.planGen = (S.planGen || 0) + 1), week = fillDays(S, focus, days.length, a);
  const names = week.map(d => d.goals.map(g => g.n).join(' + '));
  return week.map((d, i) => {
    const key = `P${gen}d${i + 1}`, again = names.filter(n => n === names[i]).length > 1;
    S.sessions[key] = { n: names[i] + (again ? ` · Day ${i + 1}` : ''), focus: d.goals.map(g => g.step).join(' · '), items: d.items, plan: true, goals: d.goals.map(g => g.id) };
    return key;
  });
}

/** A chosen skill that did not fit in the week. More training days make room for it. */
export const leftOut = (S: State, k: string) => { const plan = Object.values(S.sessions).filter(s => s.goals); return plan.length > 0 && !plan.some(s => s.goals!.includes(k)) && !skillTree(S, k).paused; };

// ---------- the week ----------
export type DayStatus = 'done' | 'partial' | 'missed' | 'rest' | 'planned';
/** `gym`: sessions from the Weights tab. They are never planned, so they don't count toward the week's planned sessions, but a day with one is not a rest day or a missed day. */
export interface DayInfo { date: string; cal: string | null; cardioPlanned: boolean; logs: Log[]; runs: Cardio[]; gym: WeightLog[]; planned: number; completed: number; status: DayStatus }

export function dayInfo(S: State, date: string, today = todayStr()): DayInfo {
  const cal = planFor(S, date);
  const cardioPlanned = S.cardioDays.includes(dowOf(date)) && !(S.programStart && date < S.programStart);
  const logs = S.logs.filter(l => l.date === date && logSets(l) > 0);
  const runs = S.running.runs.filter(r => r.date === date);
  const gym = (S.weights || []).filter(l => l.date === date);
  const full = logs.some(l => !l.partial);
  const planned = (cal ? 1 : 0) + (cardioPlanned ? 1 : 0);
  const completed = (full ? 1 : 0) + (runs.length ? 1 : 0);
  const status: DayStatus = !planned ? (completed || logs.length || gym.length ? 'done' : 'rest')
    : (!cal || full) && (!cardioPlanned || runs.length) ? 'done'
    : completed || logs.length || gym.length ? 'partial'
    : date < today ? 'missed' : 'planned';
  return { date, cal, cardioPlanned, logs, runs, gym, planned, completed, status };
}

/** Sunday to Saturday of the week holding `today`, with sessions completed against planned. */
export function weekInfo(S: State, today = todayStr()) {
  const first = weekStart(today);
  const days = Array.from({ length: 7 }, (_, i) => dayInfo(S, addDays(first, i), today));
  return { days, planned: days.reduce((n, d) => n + d.planned, 0), completed: days.reduce((n, d) => n + d.completed, 0) };
}

// ---------- progression after a workout ----------
function qualifies(S: State, id: string, e: Entry, rx: Rx) {
  const ds = doneSets(e);
  // The plan gives added exercises two sets even when the target says three.
  if (ds.length < Math.min(rx.sets, Math.max(2, e.sets.length)) || entryPain(e) > 0) return false;
  if (ds.some(s => s.tech === 'poor' || (s.rir != null && +s.rir === 0))) return false;
  return ds.every(s => setVal(S, id, s) >= rx.hi);
}

/**
 * Raises a target only after two workouts in a row at the top of the range.
 * Applies the change and returns one plain sentence per exercise that moved or is about to.
 */
export function progress(S: State, log: Log): string[] {
  const notes: string[] = [];
  for (const e of log.entries) {
    const id = e.exId, d = exOf(S, id), rx = S.rx[id];
    if (!rx || e.booster || e.skipped || !d.adv || d.t !== 'reps' && d.t !== 'time') continue;
    if (!qualifies(S, id, e, rx)) continue;
    const prev = entriesFor(S, id).filter(x => x.log.id !== log.id && x.log.date <= log.date).pop();
    const u = d.t === 'time' ? ' s' : '';
    if (!prev || !qualifies(S, id, prev.entry, rx)) { notes.push(`${d.n}: top of the target reached. Repeat it next time to move up.`); continue; }
    if (rx.hi >= d.adv.val) { notes.push(`${d.n}: target mastered. Check the skill tree for the next step.`); continue; }
    const step = d.step || 1, lo = Math.min(rx.lo + step, d.adv.val), hi = Math.min(rx.hi + step, d.adv.val);
    S.rx[id] = { ...rx, lo, hi };
    notes.push(`${d.n}: target raised to ${lo}–${hi}${u} for next time.`);
  }
  return notes;
}
