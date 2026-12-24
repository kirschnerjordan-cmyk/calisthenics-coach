import { CATS, allSkillKeys, skillDef, skillsByDifficulty } from './library';
import { words } from './skillbuild';
import type { State } from './types';

// The search box on the Skills tab.

const flat = (s: string) => words(s).join('');
/** True when the words differ by one letter: added, missing or changed. */
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let j = 0; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}

/** Skills that match what was typed, best match first and easier ones before harder ones. */
export function findSkills(S: State, typed: string): string[] {
  if (!typed.trim()) return [];
  const q = words(typed), whole = q.join('');
  if (!whole) return [];
  const order = skillsByDifficulty(S), score = new Map<string, number>();
  for (const k of allSkillKeys(S)) {
    const s = skillDef(S, k)!, names = [s.n, ...(s.also || [])];
    let v = 0;
    for (const n of names) {
      const f = flat(n), w = words(n);
      if (f === whole) v = Math.max(v, 5);
      else if (f.startsWith(whole)) v = Math.max(v, 4);
      else if (f.includes(whole)) v = Math.max(v, 3);
      else if (q.every(x => w.some(y => y.startsWith(x)))) v = Math.max(v, 3);
      else if (whole.length >= 5 && (near(f, whole) || q.every(x => w.some(y => y === x || (x.length >= 5 && near(x, y)))))) v = Math.max(v, 2);
    }
    const c = CATS.find(x => x.id === s.cat);
    if (!v && whole.length >= 3 && c && [c.n, s.sub || ''].some(n => words(n).some(w => w.startsWith(whole)))) v = 1;
    if (v) score.set(k, v);
  }
  return order.filter(k => score.has(k)).sort((a, b) => score.get(b)! - score.get(a)!);
}
