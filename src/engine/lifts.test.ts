import { describe, expect, it } from 'vitest';
import demos from '../data/demos.json';
import libfigs from '../data/libfigs.json';
import { EX } from './library';
import { SPLITS } from './weights';
import { addMyLift, cleanMyLifts, findLift, GEAR, GROUPS, KINDS, liftHow, LIFTS, searchLifts } from './lifts';
import { hasDemo } from './demo';
import { cleanPlans, cleanRest, lastSets, restFor, savePlan } from './weights';
import type { State, WeightLog } from './types';

const stills = Object.keys(import.meta.glob('/public/fig/stills/*.webp'));
const maps = Object.keys(import.meta.glob('/public/fig/maps/*.webp'));
const thumbs = Object.keys(import.meta.glob('/public/fig/thumbs/*.webp'));

const LIB = libfigs as unknown as Record<string, { ph: { c: string; m: Record<string, number> }[]; x: string[]; map?: string }>;

describe('weights library', () => {
  it('is large, and a lift either has its own figure with every picture, or none at all', () => {
    expect(LIFTS.length).toBeGreaterThan(700);
    expect(LIFTS.filter(l => !l.fig).map(l => l.n)).toEqual([]);
    for (const l of LIFTS) {
      expect(GROUPS.some(g => g[0] === l.group) && GEAR.some(g => g[0] === l.gear) && KINDS.some(k => k[0] === l.kind), l.n).toBe(true);
      if (!l.fig) continue;
      expect(hasDemo(l.fig), l.n).toBe(true);
      expect(stills, l.n).toContain(`/public/fig/stills/${l.fig}.webp`);
      expect(thumbs, l.n).toContain(`/public/fig/thumbs/${l.fig}.webp`);
      expect(maps, l.n).toContain(`/public/fig/maps/${LIB[l.fig]?.map || l.fig}.webp`);
    }
  });
  it('has no two lifts with the same name', () => {
    const names = LIFTS.map(l => l.n.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
  });
  it('gives every gym figure written steps and mistakes', () => {
    for (const id of Object.keys(demos.ex).filter(k => k.startsWith('g_'))) {
      expect(EX[id]?.i?.length, id).toBeGreaterThan(2);
      expect(EX[id]?.x?.length, id).toBeGreaterThan(0);
      expect(LIFTS.some(l => l.fig === id), id).toBe(true);
    }
  });
  it('starts every split from lifts that have their own figure', () => {
    for (const s of SPLITS) for (const n of s.lifts) expect(findLift(n)?.fig, n).toBeTruthy();
  });
  it('finds lifts by name, other names, muscle and equipment', () => {
    expect(searchLifts('bench press')[0].n).toBe('Barbell bench press');
    expect(findLift('Barbell Squat')?.fig).toBe('g_squat');
    expect(findLift('  barbell   CURL ')?.fig).toBe('g_bb_curl');
    expect(searchLifts('', { group: 'legs', gear: 'machine' }).every(l => l.group === 'legs' && l.gear === 'machine')).toBe(true);
    expect(searchLifts('', { gear: 'medball' }).length).toBeGreaterThan(5);
    expect(searchLifts('', { kind: 'plyo' }).length).toBeGreaterThan(20);
    expect(searchLifts('press', { video: true }).every(l => l.fig)).toBe(true);
    expect(searchLifts('glutes kettlebell').length).toBeGreaterThan(0);
    expect(searchLifts('zzzz')).toEqual([]);
  });
  it('gives every library figure captions, known muscles, mistakes and written steps', async () => {
    for (const l of LIFTS.filter(x => !Object.hasOwn(demos.ex, x.fig))) {
      const d = LIB[l.fig];
      expect(d, l.n).toBeTruthy();
      expect(d.ph.every(p => p.c.length > 5 && Object.keys(p.m).length > 0 && Object.keys(p.m).every(m => Object.hasOwn(demos.mus, m))), l.n).toBe(true);
      expect(new Set(d.ph.flatMap(p => Object.keys(p.m))).size, l.n).toBeLessThan(5);
      const how = await liftHow(l);
      expect(how.steps.length, l.n).toBeGreaterThan(2);
      expect(how.mistakes.length, l.n).toBeGreaterThan(1);
    }
  });
  it('shows each lift its own figure: only names for the same movement share one', () => {
    expect(findLift('Machine Bench Press')?.fig).toBe('g_machine_bench_press');
    expect(findLift('Smith Machine Bench Press')?.fig).toBe('g_smith_machine_bench_press');
    expect(findLift('Ring Dips')?.fig).toBe('ring_dip');
    expect(hasDemo('g_atlas_stones')).toBe(true); expect(hasDemo('skin_the_cat')).toBe(true); expect(hasDemo('g_nothing')).toBe(false);
  });
  it('keeps a person’s own lifts apart from the library', () => {
    const s = { myLifts: [] } as unknown as State;
    expect(addMyLift(s, 'Viking press')).toBe(true);
    expect(addMyLift(s, 'viking  press')).toBe(false);
    expect(addMyLift(s, 'Deadlift')).toBe(false);
    expect(addMyLift(s, 'ab')).toBe(false);
    expect(s.myLifts).toEqual(['Viking press']);
    expect(cleanMyLifts(['Viking press', 5, 'x', 'Deadlift', 'Viking Press'])).toEqual(['Viking press']);
    expect(cleanMyLifts(null)).toEqual([]);
  });
  it('remembers last time, saved workouts and rest per lift', () => {
    const log = (id: string, date: string, kg: number): WeightLog => ({ id, date, title: 'x', entries: [{ id: id + 'e', name: 'Barbell curl', sets: [{ reps: 8, kg }] }] });
    const logs = [log('a', '2026-12-20', 20), log('b', '2026-12-24', 25)];
    expect(lastSets(logs, 'barbell CURL')).toEqual({ date: '2026-12-24', sets: [{ reps: 8, kg: 25 }] });
    expect(lastSets(logs, 'Barbell curl', 'b')?.date).toBe('2026-12-20');
    expect(lastSets(logs, 'Squat')).toBeNull();
    const s = { liftPlans: [], liftRest: { 'barbell curl': 60 } } as unknown as State;
    savePlan(s, { id: 'p', name: 'Arms', lifts: ['Barbell curl'] }); savePlan(s, { id: 'p', name: 'Arm day', lifts: ['Barbell curl', 'Hammer curl'] });
    expect(s.liftPlans).toEqual([{ id: 'p', name: 'Arm day', lifts: ['Barbell curl', 'Hammer curl'] }]);
    expect(cleanPlans([{ id: 'p', name: ' Arms ', lifts: ['A lift', 'A lift', 5] }, { id: 'q', name: '', lifts: ['x'] }, null])).toEqual([{ id: 'p', name: 'Arms', lifts: ['A lift'] }]);
    expect(restFor(s, 'Barbell Curl')).toBe(60); expect(restFor(s, 'Squat')).toBe(90);
    expect(cleanRest({ a: 30, b: -1, c: 'x', d: 9999 })).toEqual({ a: 30 });
  });
});
