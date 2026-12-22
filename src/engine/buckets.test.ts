import { describe, expect, it } from 'vitest';
import { buckets, niceMax, runningTotal, sumInto } from './buckets';
const T = '2026-12-22'; // a Tuesday
describe('admin chart buckets', () => {
  it('ends on today, this Sunday-first week and this month', () => {
    expect(buckets('30d', T).at(-1)!.from).toBe(T); expect(buckets('30d', T)[0].from).toBe('2026-11-23');
    expect(buckets('12w', T).at(-1)!.from).toBe('2026-12-20'); expect(buckets('12m', T).map(b => b.from)).toEqual(expect.arrayContaining(['2026-01-01', '2026-12-01']));
  });
  it('sums days, drops older ones and keeps a day that is ahead of this clock', () => {
    const v = sumInto(buckets('12w', T), { '2026-12-19': 2, '2026-12-20': 1, '2026-12-23': 4, '2025-01-01': 9 });
    expect(v.slice(-2)).toEqual([2, 5]); expect(v.reduce((a, b) => a + b)).toBe(7);
  });
  it('works totals back from today', () => { expect(runningTotal([0, 2, 0, 3], 10)).toEqual([5, 7, 7, 10]); });
  it('picks whole-number axes', () => { expect([0, 1, 3, 5, 9, 13, 47, 130, 999].map(niceMax)).toEqual([2, 2, 4, 6, 10, 20, 60, 200, 1000]); });
});
