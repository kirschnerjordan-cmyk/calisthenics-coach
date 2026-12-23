import { describe, expect, it } from 'vitest';
import { AREAS, ROUTINES, areaRoutine, areaRouteId, findStretch, minutesOf, routineOf, steps } from './stretch';
import { stretchDemo } from './demo';

describe('stretching by body area', () => {
  it('every area has stretches that exist and show a figure', () => {
    expect(new Set(AREAS.map(a => a.id)).size).toBe(AREAS.length);
    for (const a of AREAS) {
      expect(a.ids.length).toBeGreaterThanOrEqual(3);
      expect(new Set(a.ids).size).toBe(a.ids.length);
      for (const id of a.ids) { const s = findStretch(id); expect([a.id, id, !!s]).toEqual([a.id, id, true]); expect([id, !!stretchDemo(id, s!.n, s!.fig)]).toEqual([id, true]); }
    }
  });
  it('full, upper and lower body routines exist and show a figure', () => {
    for (const r of Object.values(ROUTINES)) for (const id of r.ids) { const s = findStretch(id); expect([r.n, id, !!s && !!stretchDemo(id, s.n, s.fig)]).toEqual([r.n, id, true]); }
  });
  it('one area gives all of its stretches, in order', () => {
    expect(areaRoutine(['glutes'])).toEqual({ n: 'Glutes stretch', ids: ['figure4', 'pigeon', 'bridge', 'kneeschest'] });
    expect(areaRoutine([])).toBeUndefined(); expect(areaRoutine(['nope'])).toBeUndefined();
  });
  it('several areas share the routine, never repeat a stretch and stay short', () => {
    const r = areaRoutine(['hams', 'glutes'])!; // listed in the app's order whatever order they were tapped in
    expect(r.n).toBe('Glutes and Hamstrings stretch');
    expect(r.ids.slice(0, 2)).toEqual(['figure4', 'lyingham']);
    expect(new Set(r.ids).size).toBe(r.ids.length);
    const all = areaRoutine(AREAS.map(a => a.id))!;
    expect(all.ids.length).toBe(8); expect(all.n).toBe('12 areas stretch'); expect(new Set(all.ids).size).toBe(8);
    for (const a of AREAS.slice(0, 8)) expect(all.ids).toContain(a.ids.find(id => all.ids.includes(id))); // the first eight each get one
  });
  it('runs from its route like any other routine', () => {
    const id = areaRouteId(['hips', 'glutes']);
    expect(id).toBe('for-hips-glutes');
    expect(routineOf(id)).toEqual(areaRoutine(['hips', 'glutes']));
    expect(steps(id).length).toBeGreaterThan(4); expect(minutesOf(id)).toBeGreaterThan(2);
    expect(routineOf('for-')).toBeUndefined(); expect(steps('for-bogus-<script>')).toEqual([]);
  });
});
