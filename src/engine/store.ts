import { create } from 'zustand';
import { defaultState } from './library';
import type { Entry, State } from './types';
import { todayStr, uid } from './dates';

const KEY = 'calicoach-state-v1';
const ACTIVE_KEY = 'calicoach-active-v1';
const PREF_KEY = 'calicoach-prefs-v1';

/** Fill in anything missing, so saves from older versions and from the Claude app load. */
export function normalize(raw: any): State {
  const d = defaultState();
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.logs)) return d;
  const st: any = { ...raw };
  for (const k of Object.keys(d)) if (st[k] === undefined) st[k] = (d as any)[k];
  st.profile = { ...d.profile, ...(st.profile || {}) };
  st.running = { runs: [], unit: 'km', ...(st.running || {}) };
  st.running.runs = (st.running.runs || []).map((r: any) => { const { shape, chunks, ...rest } = r; return rest; }); // no route shapes are kept here
  st.skills = st.skills || {};
  st.customSkills = st.customSkills || []; st.customExercises = st.customExercises || [];
  st.machines = (st.machines || []).map((m: any) => ({ ...m, ratio: +m.ratio > 0 ? +m.ratio : 1 }));
  return st as State;
}

function load(): State {
  try { const s = localStorage.getItem(KEY); if (s) return normalize(JSON.parse(s)); } catch { /* fall through */ }
  return defaultState();
}

export interface ActiveWorkout { id: string; key: string; title: string; date: string; startedAt: number; entries: Entry[]; idx: number }

export interface Prefs { runView?: 'km' | 'mi' | null; onboarded?: boolean }

interface Store {
  S: State;
  active: ActiveWorkout | null;
  prefs: Prefs;
  update: (fn: (s: State) => void) => void;
  replace: (s: State) => void;
  setActive: (a: ActiveWorkout | null) => void;
  patchActive: (fn: (a: ActiveWorkout) => void) => void;
  setPrefs: (p: Partial<Prefs>) => void;
}

const listeners: ((s: State) => void)[] = [];
export const onLocalChange = (f: (s: State) => void) => { listeners.push(f); };

export const useStore = create<Store>((set, get) => ({
  S: load(),
  active: (() => { try { return JSON.parse(localStorage.getItem(ACTIVE_KEY) || 'null'); } catch { return null; } })(),
  prefs: (() => { try { return JSON.parse(localStorage.getItem(PREF_KEY) || '{}'); } catch { return {}; } })(),
  update: fn => {
    const s = structuredClone(get().S); fn(s); s.updatedAt = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full */ }
    set({ S: s }); listeners.forEach(f => f(s));
  },
  replace: s => { const n = normalize(s); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* */ } set({ S: n }); },
  setActive: a => { try { a ? localStorage.setItem(ACTIVE_KEY, JSON.stringify(a)) : localStorage.removeItem(ACTIVE_KEY); } catch { /* */ } set({ active: a }); },
  patchActive: fn => { const a = get().active; if (!a) return; const n = structuredClone(a); fn(n); get().setActive(n); },
  setPrefs: p => { const n = { ...get().prefs, ...p }; try { localStorage.setItem(PREF_KEY, JSON.stringify(n)); } catch { /* */ } set({ prefs: n }); },
}));

export function startWorkout(key: string, date = todayStr()) {
  const { S, setActive } = useStore.getState();
  const ses = S.sessions[key]; if (!ses) return;
  const entries: Entry[] = ses.items.map(it => {
    const rx = S.rx[it.exId]; const n = it.sets || rx?.sets || 2;
    return { exId: it.exId, booster: it.booster, sets: Array.from({ length: n }, () => ({ done: false, tech: 'good' })) };
  });
  setActive({ id: uid(), key, title: ses.n, date, startedAt: Date.now(), entries, idx: 0 });
}
