import { describe, expect, it } from 'vitest';
import { addDays, sundayOf, todayStr } from './dates';
import { hms, parseHMS, kmTo, toKm, MI_KM } from './units';
import { processTrack, runPart, runRecords, type Pt } from './run';
import { defaultState, EX } from './library';
import { evaluate, goalWords, plateauScan, skillCurrent, weekGoals, computePRs } from './training';
import { normalize } from './store';
import type { Log, State } from './types';

const T = todayStr();
const log = (date: string, exId: string, sets: object[], id = Math.random().toString(36)): Log => ({ id, date, kind: 'A', entries: [{ exId, sets: sets.map(s => ({ done: true, tech: 'good', ...s })) }] });
const st = (logs: Log[] = []): State => { const s = defaultState(); s.logs = logs; return s; };

describe('units', () => {
  it('formats and parses times', () => {
    expect(hms(75)).toBe('1:15'); expect(hms(3725)).toBe('1:02:05');
    expect(parseHMS('1:05:00')).toBe(3900); expect(parseHMS('6:30')).toBe(390); expect(parseHMS('')).toBeNull(); expect(parseHMS('a:b')).toBeNull();
  });
  it('converts miles both ways', () => { expect(kmTo(MI_KM, 'mi')).toBeCloseTo(1); expect(toKm(2, 'mi')).toBeCloseTo(3.218688); });
});

// a straight line north at a steady pace: 1 point per second, ~3.3 m/s
const line = (n: number, t0 = 0, la0 = 40, seg = 0): Pt[] => Array.from({ length: n }, (_, i) => ({ la: la0 + (i * 3.3) / 111195, lo: -73, t: t0 + i * 1000, seg }));

describe('GPS processing', () => {
  it('measures distance, time and km splits', () => {
    const tr = processTrack(line(701));
    expect(tr.km).toBeCloseTo(2.31, 1); expect(tr.sec).toBe(700); expect(tr.splitsKm.filter(s => !s.partial).length).toBe(2);
    expect(tr.splitsKm[0].sec).toBeCloseTo(303, -1); expect(tr.bests['1 km']).toBeGreaterThan(290);
  });
  it('adds no distance or time across a pause', () => {
    const a = line(301), last = a[a.length - 1];
    const b = line(301, last.t + 600000, last.la + 0.01); // resumed 10 minutes later, 1.1 km away
    const tr = processTrack([...a, ...b], [{ a: last.t + 500, b: last.t + 599000 }]);
    expect(tr.km).toBeCloseTo(1.98, 1); expect(tr.sec).toBe(600); expect(tr.pausedS).toBeGreaterThan(590);
  });
  it('drops GPS jumps faster than 30 km/h', () => {
    const p = line(200); p[100] = { ...p[100], la: p[100].la + 0.01 };
    const tr = processTrack(p); expect(tr.km).toBeLessThan(0.7); expect(tr.flags.join()).toMatch(/jump/);
  });
});

describe('manual runs with a walking part', () => {
  it('records use only the running part', () => {
    const r = { id: 'x', date: T, km: 1.5, sec: 660, src: 'manual' as const, mw: { runKm: 1, runSec: 300, walkKm: 0.5, walkSec: 360 } };
    expect(runPart(r)).toEqual({ km: 1, sec: 300 }); expect(runRecords([r])['1 km'].t).toBe(300);
  });
  it('a run flagged for review never sets a record', () => {
    expect(runRecords([{ id: 'y', date: T, km: 1, sec: 200, src: 'gps', bests: { '1 km': 200 }, needsReview: true }])['1 km']).toBeUndefined();
  });
});

describe('training rules', () => {
  it('ticks a skill level when a logged set meets it', () => {
    const s = st([log(T, 'dead_hang', [{ sec: 31 }])]);
    expect(skillCurrent(s, 'pullup').levels[0].done).toBe(true);
    expect(skillCurrent(st([log(T, 'dead_hang', [{ sec: 20 }])]), 'pullup').levels[0].done).toBe(false);
  });
  it('a poor-technique set never counts', () => { expect(skillCurrent(st([log(T, 'dead_hang', [{ sec: 40, tech: 'poor' }])]), 'pullup').levels[0].done).toBe(false); });
  it('progresses only after two workouts in a row at the top of the range', () => {
    const s = st(); const rx = s.rx.scap_pullup; const top = Array.from({ length: rx.sets }, () => ({ reps: rx.hi }));
    const l1 = log(addDays(T, -3), 'scap_pullup', top, 'a'); s.logs.push(l1);
    expect(evaluate(s, l1).proposals).toHaveLength(0);
    const l2 = log(T, 'scap_pullup', top, 'b'); s.logs.push(l2);
    const p = evaluate(s, l2).proposals; expect(p).toHaveLength(1); expect(p[0].kind).toBe('raise'); expect(p[0].to.lo).toBe(Math.min(rx.lo + (EX.scap_pullup.step || 1), EX.scap_pullup.adv!.val));
  });
  it('holds the target when pain is logged', () => {
    const s = st(); const l = log(T, 'scap_pullup', [{ reps: 20 }, { reps: 20 }, { reps: 20 }]); l.entries[0].pain = [{ level: 3 }]; s.logs.push(l);
    expect(evaluate(s, l).proposals).toHaveLength(0);
  });
  it('records: a new best is an event, partial range is ignored', () => {
    const s = st([log(addDays(T, -5), 'pushup', [{ reps: 10 }]), log(T, 'pushup', [{ reps: 12 }]), log(T, 'pushup', [{ reps: 30, rom: 'partial' }])]);
    const pr = computePRs(s); expect(pr.events).toHaveLength(1); expect(pr.events[0].to).toBe(12);
  });
});

describe('weekly goals and plateaus', () => {
  it('reports percentages, worded without amounts', () => {
    expect(goalWords(200)).toBe('doubled the goal'); expect(goalWords(130)).toBe('beat the goal by 30%'); expect(goalWords(60)).toBe('60% of the goal');
    const s = st(); const g = weekGoals(s, sundayOf(T)); expect(g.list.every(x => x.pct === 0)).toBe(true);
  });
  it('flags no gain over three weeks and passes an improving exercise', () => {
    const s = st([-40, -33, -10, -3].map((d, i) => log(addDays(T, d), 'dead_hang', [{ sec: [30, 32, 31, 30][i] }]))
      .concat([-40, -33, -10, -3].map((d, i) => log(addDays(T, d), 'pushup', [{ reps: [10, 11, 13, 14][i] }]))));
    const p = plateauScan(s, T); expect(p.plateau.map(x => x.id)).toEqual(['dead_hang']); expect(p.up.map(x => x.id)).toEqual(['pushup']);
  });
});

describe('importing a save from the Claude version', () => {
  it('keeps workouts, fills missing fields and drops stored route shapes', () => {
    const raw = { logs: [log(T, 'pushup', [{ reps: 10 }])], running: { runs: [{ id: 'r', date: T, km: 3, sec: 900, src: 'gps', shape: [[1, 2]] }] }, machines: [{ id: 'm1', name: 'M', ratio: 0 }] };
    const n = normalize(raw);
    expect(n.logs).toHaveLength(1); expect(n.sessions.A).toBeTruthy(); expect((n.running.runs[0] as any).shape).toBeUndefined(); expect(n.machines[0].ratio).toBe(1);
  });
});
