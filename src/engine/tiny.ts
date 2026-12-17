import { useSyncExternalStore } from 'react';

/** A very small observable store. */
export function createStore<T>(init: T) {
  let v = init;
  const subs = new Set<() => void>();
  const get = () => v;
  const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
  return {
    get,
    set(next: T | ((prev: T) => T)) { v = typeof next === 'function' ? (next as (p: T) => T)(v) : next; subs.forEach(f => f()); },
    use: () => useSyncExternalStore(sub, get),
  };
}

export const readJSON = <T,>(key: string, fallback: T): T => {
  try { const s = localStorage.getItem(key); return s ? JSON.parse(s) as T : fallback; } catch { return fallback; }
};
export const writeJSON = (key: string, v: unknown) => {
  try { if (v == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; }
};
