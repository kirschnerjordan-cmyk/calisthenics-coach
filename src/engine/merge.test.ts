import { describe, expect, it } from 'vitest';
import { mergeStates } from './merge';
import { normalize } from './store';
import { blankState } from './library';
import { markDone, skipTo } from './training';
import { deleteWeight, saveCardio, setWeight } from './edit';
import { saveWorkout } from './myworkouts';
import type { State } from './types';

const D = '2026-12-20', D2 = '2026-12-21';
const start = (f: (s: State) => void = () => {}) => { const s = blankState(); s.setupDone = true; s.updatedAt = 100; f(s); return normalize(JSON.parse(JSON.stringify(s)), false); };
/** Joins the changes `l` and `r` made to the same start, `r` being the later save, the way sync does. */
const join = (b: State, l: (s: State) => void, r: (s: State) => void) => {
  const [L, R] = [l, r].map((f, i) => { const s = structuredClone(b); f(s); s.updatedAt = 200 + i; return normalize(JSON.parse(JSON.stringify(s)), false); });
  const out = normalize(mergeStates(b, L, R), false), back = normalize(mergeStates(b, R, L), false);
  const plain = (s: State) => JSON.stringify(Object.fromEntries(Object.entries(s).filter(([k]) => !['skillOrder', 'sessions', 'myLifts', 'customSkills'].includes(k)).map(([k, v]) => [k, Array.isArray(v) ? v.map(x => JSON.stringify(x)).sort() : v && typeof v === 'object' ? Object.entries(v).map(x => JSON.stringify(x)).sort() : v]).sort()));
  expect(plain(back)).toBe(plain(out)); // it must not matter which device does the joining
  return out;
};
const stretch = (sets = 1) => ({ date: D, id: 'neck', sec: 30, sets });

describe('joining two copies', () => {
  it('joins every list by id, and a deletion wins over an edit', () => {
    const item: Record<string, (id: string, n?: string) => any> = {
      weights: (id, n = id) => ({ id, date: D, title: n, entries: [{ id: 'e', name: 'Bench', sets: [{ reps: 5, kg: 50 }] }] }), customSkills: (id, n = id) => ({ id, n, levels: [{ n: 'one' }] }), customExercises: (id, n = id) => ({ id, n, t: 'reps' }),
      myStretches: (id, n = id) => ({ id: `my_${id}`, n, cue: '', sec: 30, sides: false }), myRoutines: (id, n = id) => ({ id: `r_${id}`, n, ids: ['neck'] }), liftPlans: (id, n = id) => ({ id, name: n, lifts: ['Bench'] }),
      logs: (id, n = id) => ({ id, date: D, title: n, entries: [] }),
    };
    for (const [k, make] of Object.entries(item)) {
      const b = start(s => { (s as any)[k] = [make('gone'), make('edited'), make('same')]; });
      const out = join(b, s => { (s as any)[k] = [make('edited'), make('same'), make('left')]; }, s => { (s as any)[k] = [make('gone', 'changed'), make('edited', 'changed'), make('same'), make('right')]; });
      const names = (out as any)[k].map((x: any) => x.n ?? x.name ?? x.title).sort(); expect(names, k).toEqual(['changed', 'left', 'right', 'same']);
    }
  });
  it('joins cardio, weigh-ins by date, own workouts and lifts', () => {
    const run = (id: string, date = D) => ({ id, date, km: 5, sec: 1500 });
    const b = start(s => { saveCardio(s, run('a')); setWeight(s, D, 80); s.myLifts = ['old lift']; });
    let mine = '', theirs = '';
    const out = join(b, s => { saveCardio(s, run('b', D2)); setWeight(s, D2, 79); s.myLifts = ['old lift', 'left lift']; mine = saveWorkout(s, null, 'Mine', [{ exId: 'pushup', sets: 3, target: 8 }], [1]); },
      s => { s.running.runs = [run('c')]; deleteWeight(s, D); setWeight(s, '2026-12-19', 81); s.myLifts = ['right lift']; theirs = saveWorkout(s, null, 'Theirs', [{ exId: 'plank', sets: 3, target: 30 }], [2]); });
    expect(out.running.runs.map(r => r.id)).toEqual(['b', 'c']); expect(out.bw).toEqual([{ date: '2026-12-19', kg: 81 }, { date: D2, kg: 79 }]); expect(out.profile.weightKg).toBe(79);
    expect(out.myLifts.sort()).toEqual(['left lift', 'right lift']); expect(Object.keys(out.sessions).filter(k => out.sessions[k].mine).sort()).toEqual([mine, theirs].sort()); expect(out.myDays).toEqual({ 1: mine, 2: theirs });
  });
  it('joins skills step by step', () => {
    const b = start(s => { s.skillOrder = ['pullup']; markDone(s, 'pullup', 0, ''); skipTo(s, 'pullup', 3); });
    const out = join(b, s => { markDone(s, 'pullup', 1, 'left'); markDone(s, 'lsit', 0, ''); }, s => { markDone(s, 'pullup', 3, 'right'); delete s.skills.pullup.manual[0]; s.skillOrder.push('planche'); });
    expect(Object.keys(out.skills.pullup.manual)).toEqual(['1', '3']); expect(out.skills.pullup.skipped).toEqual([2]); expect(out.skills.lsit.manual[0]).toBeTruthy(); expect(out.skillOrder).toEqual(['pullup', 'planche']);
  });
  it('counts stretches without an id, so real repeats stay and nothing is doubled', () => {
    const b = start(s => { s.stretch = [D]; s.stretchLog = [stretch(), stretch()]; });
    const out = join(b, s => { s.stretch.push(D2); s.stretchLog.push(stretch(), { ...stretch(), date: D2 }); }, s => { s.stretch.push(D2, '2026-12-22'); s.stretchLog.push(stretch()); });
    expect(out.stretch).toEqual([D, D2, '2026-12-22']); expect(out.stretchLog.filter(x => x.date === D)).toHaveLength(4); expect(out.stretchLog).toHaveLength(5);
    expect(join(b, s => { s.stretchLog = [stretch(2)]; }, () => {}).stretchLog).toEqual([stretch(2)].map(x => expect.objectContaining(x)));
    expect(join(b, () => {}, () => {}).stretchLog).toHaveLength(2);
  });
  it('for one setting changed on both the newest wins, and settings changed apart both stay', () => {
    const b = start(); const out = join(b, s => { s.settings.theme = 'light'; s.settings.volume = 10; s.settings.units.w = 'lb'; s.calDays = [1]; s.profile.name = 'Left'; }, s => { s.settings.theme = 'system'; s.settings.units.d = 'mi'; s.calDays = [2, 4]; s.profile.heightCm = 180; });
    expect(out.settings).toMatchObject({ theme: 'system', volume: 10, units: { w: 'lb', d: 'mi' } }); expect(out.calDays).toEqual([2, 4]); expect(out.profile).toMatchObject({ name: 'Left', heightCm: 180 });
  });
  it('rebuilds the plan for the joined goals', () => {
    const b = start(s => { s.skillOrder = ['pullup']; s.calDays = [1, 3]; });
    const out = join(b, s => { s.skillOrder = ['pullup', 'lsit']; }, s => { s.calDays = [2, 5]; });
    expect(out.schedule['2'].cal).toBeTruthy(); expect(out.schedule['1'].cal).toBeNull(); expect(Object.values(out.sessions).map(x => x.n).join()).toContain('L-sit');
    for (const d of Object.values(out.schedule)) if (d.cal) expect(out.sessions[d.cal]).toBeTruthy();
  });
});
