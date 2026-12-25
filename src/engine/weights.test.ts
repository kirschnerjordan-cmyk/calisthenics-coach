import { describe, expect, it } from 'vitest';
import { cleanWeights, liftHistory, liftsLogged, saveWeightLog, deleteWeightLog, setCount, topKg, volumeOf } from './weights';
import type { State, WeightLog } from './types';

const log = (id: string, date: string, sets: [number | null, number | null][], name = 'Bench press'): WeightLog => ({
  id, date, title: 'Push', entries: [{ id: id + 'e', name, sets: sets.map(([reps, kg]) => ({ reps, kg })) }],
});

describe('weights engine', () => {
  it('keeps well-formed logs and drops damaged ones', () => {
    const raw = [
      log('a', '2026-12-20', [[8, 60], [6, 65]]),
      { id: 'bad', date: 'not a date', entries: [] },
      { id: 'b', date: '2026-12-21', entries: [{ id: 'x', name: '', sets: [{ reps: 5, kg: 10 }] }] },
      { id: 'c', date: '2026-12-22', title: 'Legs', entries: [{ id: 'y', name: 'Squat', sets: [{ reps: -3, kg: 2000 }, { reps: 5, kg: 100 }] }] },
    ];
    const out = cleanWeights(raw);
    expect(out.map(l => l.id)).toEqual(['a', 'c']);
    expect(out[1].entries[0].sets).toEqual([{ reps: 5, kg: 100 }]);
    expect(cleanWeights(null)).toEqual([]);
  });

  it('computes volume, set count and top load', () => {
    const l = log('a', '2026-12-20', [[8, 60], [6, 65], [null, null]]);
    expect(volumeOf(l)).toBe(8 * 60 + 6 * 65);
    expect(setCount(l)).toBe(3);
    expect(topKg(l, 'bench press')).toBe(65);
    expect(topKg(l, 'squat')).toBeNull();
  });

  it('saves, replaces by id and deletes', () => {
    const s = { weights: [] } as unknown as State;
    saveWeightLog(s, log('a', '2026-12-20', [[8, 60]]));
    saveWeightLog(s, log('a', '2026-12-20', [[8, 70]]));
    expect(s.weights).toHaveLength(1);
    expect(topKg(s.weights[0], 'Bench press')).toBe(70);
    deleteWeightLog(s, 'a');
    expect(s.weights).toHaveLength(0);
  });

  it('builds a history of the heaviest load per session, oldest first', () => {
    const logs = [log('b', '2026-12-27', [[5, 80]]), log('a', '2026-12-20', [[8, 60]]), log('c', '2026-12-24', [[6, 70]], 'Squat')];
    expect(liftHistory(logs, 'Bench press')).toEqual([{ date: '2026-12-20', kg: 60 }, { date: '2026-12-27', kg: 80 }]);
    expect(liftsLogged(logs)[0]).toBe('Bench press');
  });
});
