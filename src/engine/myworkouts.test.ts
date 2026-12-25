import { describe, expect, it } from 'vitest';
import { CATS, EX, SKILLS, blankState, sampleState } from './library';
import { normalize } from './store';
import { dayInfo, planFor, syncPlan } from './training';
import { addToWorkout, catOfExercise, daysOf, deleteWorkout, exercisesByCat, findExercises, myWorkouts, picksOf, saveWorkout } from './myworkouts';
import { hasDemo } from './demo';

const withPlan = () => { const S = blankState(); S.setupDone = true; S.skillOrder = ['pullup', 'lsit']; S.calDays = [1, 3, 5]; syncPlan(S); return S; };
const dateOn = (dow: number) => { const d = new Date(2030, 0, 6 + dow); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

describe('plyometrics and rings', () => {
  it('are their own sections, and the ring and jump skills that were filed elsewhere moved there', () => {
    const cat = (k: string) => SKILLS[k].cat;
    expect(CATS.map(c => c.id)).toEqual(expect.arrayContaining(['plyo', 'rings']));
    for (const k of ['jumpsquat', 'tuckjump', 'jump360', 'clappush', 'superman', 'highpull', 'clappull', 'boxjump', 'burpee', 'skater']) expect(cat(k), k).toBe('plyo');
    for (const k of ['ringsupport', 'ringdip', 'ironcross', 'ringmuscleup', 'victorian', 'ringrow', 'ringlsit', 'ringfrontlever']) expect(cat(k), k).toBe('rings');
    const n = (c: string) => Object.values(SKILLS).filter(s => s.cat === c).length;
    expect(n('plyo')).toBeGreaterThanOrEqual(24); expect(n('rings')).toBeGreaterThanOrEqual(17);
    for (const s of Object.values(SKILLS)) if (s.cat !== 'rings' && s.cat !== 'plyo') expect(/\bring/i.test(s.n), s.n).toBe(false);
  });
  it('every ring move is shown on rings, with a figure', () => {
    for (const s of Object.values(SKILLS).filter(x => x.cat === 'rings' || x.cat === 'plyo')) { const last = s.levels[s.levels.length - 1].ex![0]; expect(hasDemo(last), s.n).toBe(true); expect(EX[last].x?.length, s.n).toBeGreaterThan(0); }
  });
});

describe('build your own workout', () => {
  it('lists every exercise under a section and finds them by name', () => {
    const by = exercisesByCat();
    for (const c of CATS) expect(by[c.id].length, c.id).toBeGreaterThan(5);
    expect(by.push).toContain('pushup'); expect(by.pull).toContain('strict_pullup'); expect(by.plyo).toContain('box_jump'); expect(by.rings).toContain('ring_row');
    expect(catOfExercise('ring_dip')).toBe('rings');
    expect(Object.values(by).flat().filter(id => !hasDemo(id)).sort()).toEqual(['oael_assisted', 'skin_the_cat']); // the two moves still waiting for their own video
    expect(findExercises('push up')[0]).toBe('pushup'); expect(findExercises('strict pull')[0]).toBe('strict_pullup'); expect(findExercises('pushups')[0]).toBe('pushup'); expect(findExercises('pull')).toContain('strict_pullup'); expect(findExercises('zzz')).toEqual([]); expect(findExercises(' ')).toEqual([]);
  });
  it('saves a workout from any exercises and leaves the plan as the default', () => {
    const S = withPlan(), plan = Object.keys(S.sessions), before = JSON.stringify(S.schedule);
    const k = saveWorkout(S, null, 'Day 1', [{ exId: 'pushup', sets: 4, target: 12 }, { exId: 'strict_pullup', sets: 3, target: 6 }, { exId: 'plank', sets: 2, target: 45 }, { exId: 'pushup', sets: 9, target: 9 }], []);
    syncPlan(S);
    expect(myWorkouts(S)).toEqual([k]); expect(S.sessions[k].items.map(i => [i.exId, i.sets])).toEqual([['pushup', 4], ['strict_pullup', 3], ['plank', 2]]);
    expect(Object.keys(S.sessions).filter(x => x !== k)).toEqual(plan); expect(JSON.stringify(S.schedule)).toBe(before);
    expect(picksOf(S, k)[0]).toEqual({ exId: 'pushup', sets: 4, target: 12 }); expect(S.rx.plank.hi).toBe(45);
  });
  it('shows on the days it is given, survives the plan being rebuilt, and gives the days back when deleted', () => {
    const S = withPlan(), planned = planFor(S, dateOn(1));
    const k = saveWorkout(S, null, '', [{ exId: 'box_jump', sets: 3, target: 5 }], [1, 2]);
    syncPlan(S);
    expect(S.sessions[k].n).toBe('My workout'); expect(daysOf(S, k)).toEqual([1, 2]);
    expect(planFor(S, dateOn(1))).toBe(k); expect(planFor(S, dateOn(2))).toBe(k); expect(planFor(S, dateOn(3))).not.toBe(k); expect(dayInfo(S, dateOn(2), dateOn(0)).planned).toBe(1);
    S.skillOrder = ['pullup', 'lsit', 'handstand']; S.calDays = [1, 4]; syncPlan(S);
    expect(S.sessions[k]?.mine).toBe(true); expect(planFor(S, dateOn(1))).toBe(k); expect(S.sessions[planFor(S, dateOn(4))!].plan).toBe(true);
    const again = normalize(JSON.parse(JSON.stringify(S)), false);
    expect(again.sessions[k].items[0].exId).toBe('box_jump'); expect(again.myDays).toEqual({ 1: k, 2: k });
    saveWorkout(S, k, 'Legs', picksOf(S, k), [2]); syncPlan(S);
    expect(S.sessions[k].n).toBe('Legs'); expect(daysOf(S, k)).toEqual([2]); expect(S.sessions[planFor(S, dateOn(1))!].plan).toBe(true);
    deleteWorkout(S, k); syncPlan(S);
    expect(myWorkouts(S)).toEqual([]); expect(S.myDays).toEqual({}); expect(planFor(S, dateOn(2))).toBeNull(); expect(planned).toBeTruthy();
  });
  it('adds one exercise to a saved workout once, and guests keep their sample plan', () => {
    const S = sampleState(); syncPlan(S); const sample = Object.keys(S.sessions).length;
    const k = saveWorkout(S, null, 'Mine', [{ exId: 'pushup', sets: 3, target: 10 }], []);
    expect(addToWorkout(S, k, 'ring_row')).toBe(true); expect(addToWorkout(S, k, 'ring_row')).toBe(false); syncPlan(S);
    expect(S.sessions[k].items.map(i => i.exId)).toEqual(['pushup', 'ring_row']); expect(Object.keys(S.sessions).length).toBe(sample + 1);
    expect(Object.values(S.schedule).filter(d => d.cal && d.cal !== k).length).toBe(3);
    const bad = normalize({ ...JSON.parse(JSON.stringify(blankState())), setupDone: true, sessions: { Mx: { n: 'x', mine: true, items: [{ exId: 'pushup', sets: 1e9 }, { exId: 'constructor' }] } }, myDays: { 9: 'Mx', 2: 'gone', 3: 'Mx' } }, false);
    expect(bad.sessions.Mx.items).toEqual([{ exId: 'pushup', sets: 20, rest: undefined }]); expect(bad.myDays).toEqual({ 3: 'Mx' });
  });
});
