import { blankState, exOf, sampleState } from './library';
import { cleanState } from './clean';
import { cleanPlans, cleanRest, cleanWeights } from './weights';
import { cleanMyLifts } from './lifts';
import { seedNewSkills } from './baseline';
import { computePRs, doneSets, progress, setVal, syncPlan } from './training';
import { createStore, readJSON, writeJSON } from './tiny';
import { agreedKey, missing, openAgreed, riskOfWorkout, type Risk } from './waivers';
import { todayStr, uid } from './dates';
import { cleanUnits } from './units';
import type { Entry, Log, State } from './types';
import { toast } from '../ui/toast';
import { cleanVolume } from '../ui/sound';

// The single source of truth. Only accounts are saved. What a guest logs lives in memory and is gone on reload.
const LEGACY_KEY = 'calicoach-state-v1';
const PREFS_KEY = 'calicoach-prefs-v1';
const stateKey = (who: string) => `calicoach-user-${who}`;
const activeKey = (who: string) => `calicoach-active-${who}`;
/** The last copy this device and the cloud agreed on (see cloud/sync.ts). */
export const syncedKey = (who: string) => `calicoach-synced-${who}`;
/** Where an account's unfinished gym session is kept on this device. */
export const gymDraftKey = (who: string) => `calicoach-wdraft-${who}`;

/** Fills in anything missing, so saves from earlier versions load. Guests get the sample plan; accounts never do. */
export function normalize(raw: unknown, sample: boolean): State {
  const d = sample ? sampleState() : blankState();
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as Record<string, unknown>).logs)) { syncPlan(d); return d; }
  const r = cleanState(raw as Record<string, any>);
  const S: State = { ...d, ...r, v: 2 };
  S.updatedAt = +r.updatedAt || 0;
  // Saves from before 31 Dec 2026 hold 70 kg for people who never gave a weight. A weight someone entered came with a weigh-in, or is another number.
  const kg = +r.profile?.weightKg > 0 && (+r.profile.weightKg !== 70 || (Array.isArray(r.bw) && r.bw.length > 0)) ? +r.profile.weightKg : null;
  S.profile = { name: String(r.profile?.name || '').slice(0, 40), heightCm: +r.profile?.heightCm > 0 ? +r.profile.heightCm : null, weightKg: kg };
  const theme = r.settings?.theme;
  S.settings = { look: 2, theme: theme === 'light' || theme === 'dark' ? theme : theme === 'system' && r.settings?.look === 2 ? 'system' : 'dark', sound: r.settings?.sound !== false, volume: cleanVolume(r.settings?.volume), vibrate: r.settings?.vibrate !== false, units: cleanUnits(r.settings?.units) };
  S.running = { goalKm: r.running?.goalKm, goal1kSec: r.running?.goal1kSec, runs: (r.running?.runs || []).map((x: Record<string, unknown>) => { const { shape: _s, chunks: _c, ...rest } = x; return rest; }) };
  S.bw = Array.isArray(r.bw) ? r.bw : [];
  S.overrides = r.overrides || {};
  S.sessions = { ...(r.sessions || d.sessions) };
  if (!sample) for (const k of Object.keys(S.sessions)) if (!S.sessions[k].plan && !S.sessions[k].mine) delete S.sessions[k];
  S.myDays = r.myDays || {};
  S.schedule = { ...d.schedule, ...(r.schedule || {}) };
  S.calDays = Array.isArray(r.calDays) ? r.calDays : Object.keys(S.schedule).filter(k => S.schedule[k]?.cal).map(Number);
  if (!Array.isArray(r.calDays) && !S.calDays.length) S.calDays = d.calDays;
  S.cardioDays = Array.isArray(r.cardioDays) ? r.cardioDays : [];
  S.skills = r.skills || {};
  for (const k of Object.keys(S.skills)) S.skills[k] = { ...S.skills[k], manual: S.skills[k].manual || {}, resetAt: S.skills[k].resetAt || null };
  S.skillOrder = Array.isArray(r.skillOrder) ? r.skillOrder : d.skillOrder;
  S.stretch = Array.isArray(r.stretch) ? [...new Set<string>(r.stretch.filter((x: unknown) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)))].sort() : [];
  S.myStretches = r.myStretches || []; S.myRoutines = r.myRoutines || [];
  S.stretchKg = r.stretchKg || {}; S.stretchLog = r.stretchLog || [];
  S.weights = cleanWeights(r.weights); S.myLifts = cleanMyLifts(r.myLifts); S.liftPlans = cleanPlans(r.liftPlans); S.liftRest = cleanRest(r.liftRest);
  S.customSkills = r.customSkills || []; S.customExercises = r.customExercises || []; S.machines = r.machines || [];
  if (!sample) seedNewSkills(S);
  if (!sample && r.setupDone === undefined) S.setupDone = !!(r.plan || r.logs.length);
  syncPlan(S);
  return S;
}

/** Saves on this device and says so plainly when the browser is out of space. */
function save(who: string | null, s: State) {
  if (!who || writeJSON(stateKey(who), s)) return;
  // The last synced copy only helps with joining two devices, so it makes room for the real data first.
  writeJSON(syncedKey(who), null);
  if (!writeJSON(stateKey(who), s)) toast('This device is out of storage, so the last change may be lost when you close the app. Export your data from Profile, then free up space.', { error: true });
}

function loadState(who: string | null): State {
  if (!who) return normalize(null, true);
  let raw = readJSON<unknown>(stateKey(who), null);
  if (!raw) {
    // Data saved by the earlier version of the site moves to the first account that opens the app.
    raw = readJSON<unknown>(LEGACY_KEY, null);
    if (raw) { writeJSON(stateKey(who), raw); writeJSON('calicoach-legacy-backup', raw); writeJSON(LEGACY_KEY, null); }
  }
  return normalize(raw, false);
}

export interface Active {
  id: string; kind: string; title: string; date: string;
  startedAt: number; pausedAt: number | null; pausedMs: number;
  entries: Entry[]; rests: number[]; idx: number;
  /** Rest countdown. `left` is set while the timer is paused. */
  rest: { end: number; total: number; left: number | null } | null;
}

export const data = createStore<{ who: string | null; S: State; active: Active | null }>({ who: null, S: loadState(null), active: null });
export const useS = () => data.use().S;

/** Switches between guest data and an account's data. */
export function openStore(who: string | null) {
  waiting.set(null); held.set(null); openAgreed(who);
  data.set({ who, S: loadState(who), active: who ? readJSON<Active | null>(activeKey(who), null) : null });
}

const listeners: (() => void)[] = [];
/** Called after every local change (not after a cloud pull). */
export const onLocalChange = (f: () => void) => { listeners.push(f); };

/** Applies a change, saves it on this device right away and returns the state from before, for undo. */
/** For each saved state, the state that replaced it. Undo only works while nothing else has changed since. */
const after = new WeakMap<State, State>();
export function update(fn: (s: State) => void): State {
  const cur = data.get(), prev = cur.S;
  const s = structuredClone(prev);
  fn(s); s.updatedAt = Date.now(); syncPlan(s);
  save(cur.who, s);
  data.set({ ...cur, S: s });
  after.set(prev, s);
  listeners.forEach(f => f());
  return prev;
}
/** Undoes the change that followed `prev`. Refuses if something else changed in between, so no later work is lost. */
export function restore(prev: State): boolean {
  if (after.get(prev) !== data.get().S) { toast('That can’t be undone any more, because something else changed since.', { error: true }); return false; }
  update(s => { for (const k of Object.keys(s)) delete s[k]; Object.assign(s, structuredClone(prev)); });
  return true;
}
/** Replaces the state with a copy from the cloud or an import. `stamp` keeps the cloud's timestamp. */
export function replace(raw: unknown, stamp: boolean) {
  const cur = data.get();
  const s = normalize(raw, !cur.who);
  if (!stamp) s.updatedAt = Date.now();
  save(cur.who, s);
  data.set({ ...cur, S: s });
  if (!stamp) after.set(cur.S, s);
  if (!stamp) listeners.forEach(f => f());
}
/** Clears all data for the open guest or account. For an account the empty state also syncs to the cloud. */
export function resetAll(): State {
  setActive(null);
  return update(s => { for (const k of Object.keys(s)) delete s[k]; Object.assign(s, data.get().who ? blankState() : sampleState()); });
}
/** Removes an account's copy from this device (after the account is deleted). */
export function wipeAccount(id: string) {
  // The unfinished gym session and the copy kept from the earlier version of the site go too, so nothing of the account stays behind.
  for (const k of [stateKey(id), activeKey(id), gymDraftKey(id), syncedKey(id), agreedKey(id), 'calicoach-legacy-backup']) writeJSON(k, null);
}

// ---------- preferences kept on this device only ----------
/** terms: the version of the Terms this guest agreed to. noCount: they turned the device count off. */
export const prefs = createStore<{ guest?: boolean; terms?: string; noCount?: boolean }>(readJSON(PREFS_KEY, {}));
export function setPrefs(change: ReturnType<typeof prefs.get>) { const p = { ...prefs.get(), ...change }; writeJSON(PREFS_KEY, p); prefs.set(p); }
export const setGuest = (guest: boolean) => setPrefs({ guest });

// ---------- the workout in progress ----------
function setActive(a: Active | null) {
  const cur = data.get();
  if (cur.who) writeJSON(activeKey(cur.who), a);
  data.set({ ...cur, active: a });
}
export function patchActive(fn: (a: Active) => void) {
  const a = data.get().active; if (!a) return;
  const n = structuredClone(a); fn(n); setActive(n);
}
const freshSets = (n: number) => Array.from({ length: n }, () => ({ done: false }));

/** A session someone asked to start while another one still has done sets. It waits here until they choose which to keep. */
export const waiting = createStore<{ title: string; start: () => void } | null>(null);

/** A workout with flips or heavy lifts in it that waits for the person to agree. Nothing has started yet. */
export const held = createStore<{ kinds: Risk[]; start: () => void } | null>(null);
/** What must be agreed to before the workout in progress can be shown. */
export const riskOfActive = (S: State, a: Active): Risk[] => riskOfWorkout(S, a.kind, a.entries.map(e => e.exId));

function begin(kind: string, title: string, date: string, items: { exId: string; rest?: number; sets?: number; booster?: boolean }[]) {
  const { S, active } = data.get();
  if (active?.entries.some(e => doneSets(e).length)) { waiting.set({ title, start: () => { waiting.set(null); setActive(null); begin(kind, title, date, items); } }); return; }
  const kinds = riskOfWorkout(S, kind, items.map(i => i.exId));
  if (missing(kinds).length) { held.set({ kinds, start: () => { held.set(null); begin(kind, title, date, items); } }); return; }
  held.set(null);
  const entries: Entry[] = items.map(it => ({ exId: it.exId, booster: it.booster, sets: freshSets(it.sets || S.rx[it.exId]?.sets || 2) }));
  setActive({ id: uid(), kind, title, date, startedAt: Date.now(), pausedAt: null, pausedMs: 0, entries, rests: items.map(it => it.rest ?? 60), idx: 0, rest: null });
}
/** Starts the planned session `key` for a date. */
export function startWorkout(key: string, date = todayStr()) {
  const ses = data.get().S.sessions[key];
  if (ses) begin(key, ses.n, date, ses.items);
}
/** Starts a one-exercise session to log a single tree node. */
export function startNode(skill: string, exId: string) {
  const { S } = data.get();
  begin(`skill:${skill}`, exOf(S, exId).n, todayStr(), [{ exId, sets: S.rx[exId]?.sets || 3 }]);
}
export const elapsedSec = (a: Active, now = Date.now()) => Math.max(0, Math.round(((a.pausedAt ?? now) - a.startedAt - a.pausedMs) / 1000));

export interface Summary { durSec: number; sets: number; reps: number; holdSec: number; pbs: { name: string; text: string }[]; notes: string[]; partial: boolean }

/** Ends the workout in progress. Saves a log when at least one set was done and returns its summary. */
export function finishWorkout(partial: boolean): Summary | null {
  const a = data.get().active; if (!a) return null;
  const entries = a.entries.filter(e => doneSets(e).length).map(e => ({ ...e, sets: doneSets(e) }));
  setActive(null);
  if (!entries.length) return null;
  const log: Log = { id: a.id, date: a.date, kind: a.kind, title: a.title, entries, durSec: elapsedSec(a), partial: partial || undefined };
  let notes: string[] = [];
  update(s => { s.logs.push(log); notes = progress(s, log); });
  const S = data.get().S;
  const pbs = computePRs(S).events.filter(e => e.logId === log.id).map(e => ({ name: exOf(S, e.exId).n, text: e.m.text(e.to) }));
  const all = entries.flatMap(e => e.sets.map(s => ({ t: exOf(S, e.exId).t, v: setVal(S, e.exId, s) })));
  return {
    durSec: log.durSec!, sets: all.length, partial, pbs, notes,
    reps: all.filter(x => x.t !== 'time').reduce((n, x) => n + x.v, 0),
    holdSec: all.filter(x => x.t === 'time').reduce((n, x) => n + x.v, 0),
  };
}
export const discardWorkout = () => setActive(null);
