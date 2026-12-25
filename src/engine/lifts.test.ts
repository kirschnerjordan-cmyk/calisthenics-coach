import { describe, expect, it } from 'vitest';
import demos from '../data/demos.json';
import { EX } from './library';
import { SPLITS } from './weights';
import { addMyLift, cleanMyLifts, findLift, GEAR, GROUPS, LIFTS, searchLifts } from './lifts';
import type { State } from './types';

const stills = Object.keys(import.meta.glob('/public/fig/stills/*.webp'));
const maps = Object.keys(import.meta.glob('/public/fig/maps/*.webp'));
const thumbs = Object.keys(import.meta.glob('/public/fig/thumbs/*.webp'));

describe('weights library', () => {
  it('is large, and every lift has a figure with its still, thumbnail and muscle picture', () => {
    expect(LIFTS.length).toBeGreaterThan(500);
    for (const l of LIFTS) {
      expect(Object.hasOwn(demos.ex, l.fig), l.n).toBe(true);
      expect(stills, l.n).toContain(`/public/fig/stills/${l.fig}.webp`);
      expect(thumbs, l.n).toContain(`/public/fig/thumbs/${l.fig}.webp`);
      expect(maps, l.n).toContain(`/public/fig/maps/${l.fig}.webp`);
      expect(GROUPS.some(g => g[0] === l.group) && GEAR.some(g => g[0] === l.gear), l.n).toBe(true);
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
      expect(LIFTS.some(l => l.fig === id && l.exact), id).toBe(true);
    }
  });
  it('starts every split from lifts that have their own figure', () => {
    for (const s of SPLITS) for (const n of s.lifts) expect(findLift(n)?.exact, n).toBe(true);
  });
  it('finds lifts by name, other names, muscle and equipment', () => {
    expect(searchLifts('bench press', null, null)[0].n).toBe('Barbell bench press');
    expect(findLift('Barbell Squat')?.fig).toBe('g_squat');
    expect(findLift('  barbell   CURL ')?.fig).toBe('g_bb_curl');
    expect(searchLifts('', 'legs', 'machine').every(l => l.group === 'legs' && l.gear === 'machine')).toBe(true);
    expect(searchLifts('glutes kettlebell', null, null).length).toBeGreaterThan(0);
    expect(searchLifts('zzzz', null, null)).toEqual([]);
    expect(findLift('Machine Bench Press')).toMatchObject({ fig: 'g_bench_press', exact: false });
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
});
