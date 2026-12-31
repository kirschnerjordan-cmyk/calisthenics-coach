import { describe, expect, it } from 'vitest';
import { cleanState } from './clean';
import { normalize } from './store';
import { parseImport } from './validate';
import { computePRs, dayInfo, skillTree, weekInfo, pathSkills } from './training';
import { bestsBySkill, best1k, longestRun, sessionsThisMonth, weeklyStreak } from './stats';
import { allSkillKeys, sampleState } from './library';
import { todayStr } from './dates';
import type { State } from './types';
import { MAX_SAVE, cloudSize } from '../cloud/sync';
import limit from '../../supabase/020_lower_save_limit.sql?raw';

/** Everything the screens derive from the data. Throws if any of it would crash a screen. */
const useAll = (S: State) => {
  computePRs(S); weekInfo(S); dayInfo(S, todayStr()); pathSkills(S); allSkillKeys(S).forEach(k => skillTree(S, k));
  bestsBySkill(S); best1k(S); longestRun(S); sessionsThisMonth(S); weeklyStreak(S); JSON.stringify(S);
};
const JUNK: unknown[] = [null, undefined, 0, -1, NaN, Infinity, 1e308, '', 'x', '<img src=x onerror=alert(1)>', '__proto__', true, [], [null], [[]], {}, { a: null }, [{}], '9'.repeat(5000)];
let seed = 1; const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
const mutate = (x: any, depth = 0): any => {
  if (rnd(12) === 0) return JUNK[rnd(JUNK.length)];
  if (Array.isArray(x)) return x.map(v => mutate(v, depth + 1));
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, mutate(v, depth + 1)]));
  return x;
};

describe('damaged and hostile data', () => {
  const full = () => ({
    ...sampleState(), updatedAt: 5, setupDone: true,
    logs: [{ id: 'a', date: '2026-12-20', kind: 'A', title: 'T', durSec: 5, entries: [{ exId: 'dead_hang', sets: [{ done: true, sec: 30 }] }, { exId: 'mine', sets: [{ done: true, reps: 3 }] }] }],
    running: { goalKm: 5, goal1kSec: 300, runs: [{ id: 'r', date: '2026-12-20', km: 2, sec: 700, act: 'run' }] }, bw: [{ date: '2026-12-20', kg: 70 }],
    customSkills: [{ id: 'cs', n: 'Mine', levels: [{ n: 'one', ex: ['mine'], c: { reps: 2 } }] }], customExercises: [{ id: 'mine', n: 'Mine', t: 'reps', i: ['x'] }],
    skills: { pullup: { manual: { 0: { date: '2026-12-01' } }, resetAt: null, skipped: [1] } }, skillOrder: ['pullup', 'cs'],
  });
  it('survives 20,000 randomly corrupted saves', () => {
    for (let i = 0; i < 20000; i++) {
      if (i % 1000 === 0) seed = i * 7919 + 1;
      const bad = mutate(full()); if (!bad || typeof bad !== 'object') continue;
      for (const sample of [true, false]) { const before = seed; try { useAll(normalize(bad, sample)); } catch (e) { throw new Error(`seed ${before} run ${i}: ${(e as Error).stack?.split('\n').slice(0, 4).join(' | ')}`); } }
    }
  }, 60000);
  it('leaves a healthy save alone', () => {
    const s = full(), c = cleanState(structuredClone(s));
    expect(JSON.parse(JSON.stringify(c.logs))).toEqual(s.logs); expect(JSON.parse(JSON.stringify(c.running))).toEqual(s.running); expect(c.bw).toEqual(s.bw);
    expect(JSON.parse(JSON.stringify(c.customSkills))).toEqual(s.customSkills); expect(c.customExercises).toEqual(s.customExercises); expect(c.rx).toEqual(s.rx); expect(JSON.parse(JSON.stringify(c.sessions))).toEqual(s.sessions);
    expect(c.skills.pullup).toEqual(s.skills.pullup); expect(c.schedule).toEqual(s.schedule);
  });
  it('cannot change built-in objects through an import', () => {
    const r = parseImport('{"profile":{},"logs":[],"skills":{"__proto__":{"polluted":1}},"__proto__":{"polluted":1},"rx":{"constructor":{"sets":1,"lo":1,"hi":1}}}');
    if ('state' in r) useAll(normalize(r.state, false));
    expect(({} as any).polluted).toBeUndefined();
  });
  it('pulls back a save dated in the far future', () => {
    const t = normalize({ ...full(), updatedAt: 1e300 }, false).updatedAt;
    expect(() => new Date(t).toISOString()).not.toThrow(); expect(t).toBeLessThan(Date.now() + 2 * 86400000);
  });
  it('handles ten years of daily training quickly', () => {
    const logs = Array.from({ length: 3650 }, (_, i) => ({ id: 'l' + i, date: new Date(Date.UTC(2017, 0, 1 + i)).toISOString().slice(0, 10), kind: 'A', title: 'Session', durSec: 700, entries: ['dead_hang', 'strict_pullup', 'hollow_hold'].map(exId => ({ exId, sets: [1, 2, 3].map(n => ({ done: true, reps: n, sec: 20 + n })) })) }));
    const S = normalize({ ...full(), logs }, false), t = performance.now(); useAll(S); const ms = performance.now() - t;
    console.log(`ten years: ${Math.round(JSON.stringify(S).length / 1024)} KB, all screens computed in ${Math.round(ms)} ms`);
    expect(ms).toBeLessThan(3000);
    // It fits in the cloud with room to spare, and the app stops before the database does.
    const cap = +limit.match(/^\s*check .*<= (\d+)\);/m)![1];
    expect(cloudSize(S)).toBeLessThan(MAX_SAVE * .85); expect(MAX_SAVE).toBeLessThan(cap); expect(cap).toBeLessThan(3_000_000);
  });
  it('counts a save the way the database does', () => {
    const text = (v: any): string => Array.isArray(v) ? `[${v.map(text).join(', ')}]` : v && typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${text(x)}`).join(', ')}}` : JSON.stringify(v);
    const big = { a: Array.from({ length: 40_000 }, (_, i) => ({ n: `a, "b": é\\${i}`, k: [i, 'x:,'] })), z: null };
    expect(cloudSize(big)).toBe(new Blob([text(big)]).size);
  });
});
