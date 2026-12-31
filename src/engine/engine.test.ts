import { levelOf, xpOf } from './xp';
import { normalize } from './store';
import { describe, expect, it } from 'vitest';
import { addDays, weekStart, todayStr } from './dates';
import { hms, parseHMS } from './units';
import { blankState, sampleState } from './library';
import { computePRs, dayInfo, markDone, progress, resetNode, setPaused, skillTree, skipTo, syncPlan, weekInfo } from './training';
import { best1k, bestsBySkill, longestRun, paceText, sessionsThisMonth, weeklyStreak } from './stats';
import { setWeight, deleteWeight } from './edit';
import { check, parseImport } from './validate';
import type { Log, State } from './types';

const T = '2026-12-17'; // a Thursday
const log = (date: string, exId: string, sets: object[], more: Partial<Log> = {}): Log => ({ id: Math.random().toString(36), date, kind: 'A', entries: [{ exId, sets: sets.map(s => ({ done: true, ...s })) }], ...more });
const sample = (logs: Log[] = []): State => { const s = sampleState(); s.logs = logs; s.programStart = null; syncPlan(s); return s; };

describe('dates and units', () => {
  it('uses the device\u2019s own calendar day and Sunday weeks', () => {
    expect(todayStr(new Date(2026, 11, 17, 23, 30))).toBe('2026-12-17');
    expect(todayStr(new Date(2026, 11, 18, 0, 30))).toBe('2026-12-18');
    expect(weekStart(T)).toBe('2026-12-13'); expect(weekStart('2026-12-20')).toBe('2026-12-20');
  });
  it('formats and parses times', () => {
    expect(hms(75)).toBe('1:15'); expect(hms(3725)).toBe('1:02:05');
    expect(parseHMS('1:05:00')).toBe(3900); expect(parseHMS('6:30')).toBe(390); expect(parseHMS('')).toBeNull(); expect(parseHMS('a:b')).toBeNull(); expect(parseHMS('6:75')).toBeNull();
  });
});

describe('skill tree', () => {
  it('ticks a node when a logged set meets its target', () => {
    expect(skillTree(sample([log(T, 'dead_hang', [{ sec: 31 }])]), 'pullup').nodes[0].status).toBe('done');
    expect(skillTree(sample([log(T, 'dead_hang', [{ sec: 20 }])]), 'pullup').nodes[0].status).toBe('current');
  });
  it('skip to a node marks earlier nodes skipped, and skipped never counts as done', () => {
    const s = sample();
    skipTo(s, 'pullup', 3);
    const t = skillTree(s, 'pullup');
    expect(t.nodes.slice(0, 3).map(n => n.status)).toEqual(['skipped', 'skipped', 'skipped']);
    expect(t.cur?.i).toBe(3); expect(t.done).toBe(0);
  });
  it('mark done, unskip and reset', () => {
    const s = sample();
    skipTo(s, 'pullup', 2); markDone(s, 'pullup', 2, '3 x 8');
    let t = skillTree(s, 'pullup');
    expect(t.nodes[2]).toMatchObject({ status: 'done', manual: true, note: '3 x 8' }); expect(t.done).toBe(1); expect(t.cur?.i).toBe(3);
    resetNode(s, 'pullup', 0); // unskip
    t = skillTree(s, 'pullup'); expect(t.nodes[0].status).toBe('current'); expect(t.nodes[1].status).toBe('skipped');
    resetNode(s, 'pullup', 2);
    expect(skillTree(s, 'pullup').nodes[2].status).toBe('locked');
  });
  it('a paused path shows its current node as paused', () => {
    const s = sample(); setPaused(s, 'pullup', true);
    expect(skillTree(s, 'pullup').cur?.status).toBe('paused');
  });
});

describe('plan', () => {
  it('guests keep the sample plan on Wed, Sat and Sun', () => {
    const s = sample();
    expect([s.schedule['3'].cal, s.schedule['6'].cal, s.schedule['0'].cal]).toEqual(['B', 'C', 'A']); // the week starts on Sunday
    s.calDays = [1, 4]; syncPlan(s);
    expect([s.schedule['1'].cal, s.schedule['4'].cal, s.schedule['3'].cal]).toEqual(['A', 'B', null]);
  });
  it('accounts get a plan built from their chosen skills, never the sample plan', () => {
    const s = blankState(); syncPlan(s);
    expect(Object.keys(s.sessions)).toHaveLength(0);
    s.skillOrder = ['pullup', 'lsit']; s.calDays = [3, 6, 0]; syncPlan(s);
    const keys = Object.keys(s.sessions);
    expect(keys).toHaveLength(3); expect(keys.every(k => s.sessions[k].plan)).toBe(true);
    expect(s.sessions[s.schedule['0'].cal!].items[0].exId).toBe('dead_hang');
    skipTo(s, 'pullup', 2); syncPlan(s);
    expect(s.sessions[s.schedule['0'].cal!].items[0].exId).toBe('assisted_pullup');
  });
  it('trains toward a move the person cannot do yet instead of asking for it', () => {
    // Muscle-up opens with "a strict pull-up". Someone still on scapular pull-ups gets the next pull-up step on that day.
    const s = blankState(); s.skillOrder = ['pullup', 'muscleup']; s.calDays = [2, 5];
    markDone(s, 'pullup', 0, ''); syncPlan(s);
    const ex = () => [s.schedule['2'].cal!, s.schedule['5'].cal!].map(k => s.sessions[k].items[0].exId);
    expect(ex()).toEqual(['scap_pullup', 'assisted_pullup']);
    expect(s.sessions[s.schedule['5'].cal!]).toMatchObject({ n: 'Muscle-up', focus: 'Assisted pull-ups, decreasing assistance' });
    // Once the first strict pull-up is there both goals ask for the same move, so the second day trains pulling another way.
    for (let i = 1; i <= 5; i++) markDone(s, 'pullup', i, ''); syncPlan(s);
    expect(ex()).toEqual(['strict_pullup', 'aussie_row']);
    // Without the pull-up path chosen there is nothing to say the person can't do one.
    const solo = blankState(); solo.skillOrder = ['muscleup']; solo.calDays = [2]; syncPlan(solo);
    expect(solo.sessions[solo.schedule['2'].cal!].items[0].exId).toBe('strict_pullup');
    // Moves that can be scaled, like a hollow hold, stay where each path has them.
    const both = blankState(); both.skillOrder = ['frontlever', 'handstand']; both.calDays = [2, 5]; markDone(both, 'handstand', 0, ''); syncPlan(both);
    expect(both.sessions[both.schedule['5'].cal!].items[0].exId).toBe('hollow_hold');
  });
});

describe('week', () => {
  it('reports done, partial, missed, rest and planned days', () => {
    const s = sample([log('2026-12-16', 'scap_pullup', [{ reps: 8 }]), log('2026-12-13', 'hollow_hold', [{ sec: 20 }], { partial: true })]);
    s.cardioDays = [2]; // Tuesday
    expect(dayInfo(s, '2026-12-16', T).status).toBe('done');    // Wed, logged
    expect(dayInfo(s, '2026-12-13', T).status).toBe('partial'); // Sun, ended early
    expect(dayInfo(s, '2026-12-15', T).status).toBe('missed');  // Tue cardio, nothing logged
    expect(dayInfo(s, '2026-12-14', T).status).toBe('rest');
    expect(dayInfo(s, '2026-12-19', T).status).toBe('planned'); // Sat
    const w = weekInfo(s, T);
    expect(w.days[0].date).toBe('2026-12-13'); expect(w.planned).toBe(4); expect(w.completed).toBe(1);
    s.programStart = T; // nothing before the first day of use counts as missed
    expect(dayInfo(s, '2026-12-15', T).status).toBe('rest');
  });
  it('a gym session is never a rest day or a missed day, and leaves the planned count alone', () => {
    const s = sample([]);
    s.cardioDays = [2]; // Tuesday
    const gym = (date: string) => ({ id: date, date, title: 'Push day', entries: [{ id: 'e', name: 'Bench press', sets: [{ reps: 8, kg: 60 }] }] });
    s.weights = [gym('2026-12-14'), gym('2026-12-15')];
    expect(dayInfo(s, '2026-12-14', T).status).toBe('done');    // Mon, nothing planned, gym logged
    expect(dayInfo(s, '2026-12-14', T).gym).toHaveLength(1);
    expect(dayInfo(s, '2026-12-15', T).status).toBe('partial'); // Tue, cardio planned, gym logged instead
    const w = weekInfo(s, T);
    expect(w.planned).toBe(4); expect(w.completed).toBe(0);
  });
});

describe('progress totals match the raw logs (hand-calculated)', () => {
  const s = sample([
    log('2026-12-02', 'pushup', [{ reps: 10 }, { reps: 9 }]),
    log('2026-12-09', 'pushup', [{ reps: 12 }]),
    log('2026-12-16', 'dead_hang', [{ sec: 35 }]),
    log('2026-11-25', 'pushup', [{ reps: 8 }]),
    log('2026-12-10', 'pushup', [{ done: false, reps: 30 }]), // no finished set, so not a session
  ]);
  s.running.runs = [
    { id: 'a', date: '2026-12-05', km: 0.6, sec: 300, act: 'run' },
    { id: 'b', date: '2026-12-12', km: 1.2, sec: 504, act: 'run' },
    { id: 'c', date: '2026-12-13', km: 5, sec: 900, act: 'bike' },
    { id: 'd', date: '2026-11-28', km: 1, sec: 450, act: 'run' },
  ];
  it('example 1: sessions this month = 3 calisthenics + 3 cardio = 6', () => {
    expect(sessionsThisMonth(s, T)).toEqual({ strength: 3, weights: 0, cardio: 3, total: 6 });
  });
  it('example 2: weekly streak = 4 (weeks of Nov 22, Nov 29, Dec 6, Dec 13)', () => {
    expect(weeklyStreak(s, T)).toBe(4);
    expect(weeklyStreak(sample([log(addDays(T, -30), 'pushup', [{ reps: 5 }])]), T)).toBe(0);
  });
  it('example 3: personal bests = 12 push-ups (Dec 9) and a 35 s dead hang (Dec 16)', () => {
    const best = Object.values(computePRs(s).best);
    expect(best.find(b => b.exId === 'pushup')).toMatchObject({ v: 12, date: '2026-12-09' });
    expect(best.find(b => b.exId === 'dead_hang')).toMatchObject({ v: 35, date: '2026-12-16' });
    const groups = bestsBySkill(s);
    expect(groups.find(g => g.skill === 'pullup')!.rows.map(r => r.exId)).toEqual(['dead_hang']);
    expect(groups.find(g => g.skill === 'pushupProg')!.rows[0].v).toBe(12);
  });
  it('cardio: longest run 1.2 km, best 1 km 7:00 (504 s / 1.2 km), paces computed', () => {
    expect(longestRun(s)).toBe(1.2);
    expect(best1k(s)).toEqual({ sec: 420, date: '2026-12-12' });
    expect(paceText('run', 1.2, 504)).toBe('7:00 /km');
    expect(paceText('bike', 5, 900)).toBe('20 km/h');
    expect(paceText('swim', 0.5, 600)).toBe('2:00 /100 m');
    expect(paceText('walk', 0, 600)).toBe('—');
  });
});

describe('progression', () => {
  it('raises a target only after two workouts in a row at the top of the range', () => {
    const s = sample(); const rx = { ...s.rx.scap_pullup }; const top = Array.from({ length: rx.sets }, () => ({ reps: rx.hi }));
    const l1 = log(addDays(T, -3), 'scap_pullup', top); s.logs.push(l1);
    expect(progress(s, l1)[0]).toMatch(/Repeat it next time/); expect(s.rx.scap_pullup.hi).toBe(rx.hi);
    const l2 = log(T, 'scap_pullup', top); s.logs.push(l2);
    expect(progress(s, l2)[0]).toMatch(/target raised/); expect(s.rx.scap_pullup.hi).toBeGreaterThan(rx.hi);
  });
});

describe('body weight, validation and import', () => {
  it('profile weight follows the latest weigh-in', () => {
    const s = sample(); setWeight(s, '2026-12-01', 72); setWeight(s, '2026-12-10', 71.5); setWeight(s, '2026-12-05', 73);
    expect(s.profile.weightKg).toBe(71.5); expect(s.bw.map(b => b.date)).toEqual(['2026-12-01', '2026-12-05', '2026-12-10']);
    deleteWeight(s, '2026-12-10'); expect(s.profile.weightKg).toBe(73);
  });
  it('keeps numbers in sensible ranges', () => {
    expect(check('reps', 501)).toMatch(/between 1 and 500/); expect(check('reps', 12)).toBeNull();
    // A set that was done has at least 1 rep or 1 second, and reps are whole.
    for (const v of [0, -1]) { expect(check('reps', v)).toMatch(/between 1 and 500/); expect(check('sec', v)).toMatch(/between 1 and 3600 s/); }
    expect(check('reps', 3.7)).toBe('Reps must be a whole number.'); expect(check('reps', 1)).toBeNull(); expect(check('sec', 1)).toBeNull();
  });
  it('still loads older saves and imports that hold a 0 or a decimal', () => {
    const sets = [{ done: true, reps: 0 }, { done: true, reps: 3.7 }, { done: true, reps: 8 }];
    const raw = JSON.parse(JSON.stringify({ ...blankState(), setupDone: true, logs: [{ id: 'a', date: '2026-12-01', title: 'x', kind: 'x', entries: [{ exId: 'pushup', sets }] }], weights: [{ id: 'w', date: '2026-12-01', title: 'x', entries: [{ id: 'e', name: 'Barbell bench press', sets: [{ reps: 0, kg: 60 }, { reps: 8, kg: 62.5 }] }] }] }));
    const res = parseImport(JSON.stringify({ data: raw })); expect('error' in res).toBe(false);
    for (const x of [raw, (res as { state: unknown }).state]) { const s = normalize(x, false); expect(s.logs[0].entries[0].sets).toEqual(sets); expect(s.weights![0].entries[0].sets.length).toBe(2); }
    expect(check('weightKg', 20)).toMatch(/between 30 and 250/); expect(check('km', 101)).toMatch(/between/); expect(check('km', null)).toMatch(/Enter a number/);
  });
  it('accepts its own export and rejects damaged files', () => {
    const s = sample([log(T, 'pushup', [{ reps: 5 }])]);
    expect('state' in parseImport(JSON.stringify({ app: 'calisthenics-coach', v: 2, data: s }))).toBe(true);
    expect('state' in parseImport(JSON.stringify(s))).toBe(true);
    expect(parseImport('not json')).toHaveProperty('error');
    expect(parseImport('{"hello":1}')).toHaveProperty('error');
    expect(parseImport(JSON.stringify({ ...s, logs: [{ id: 'x', date: '2026-13-40', entries: [] }] }))).toHaveProperty('error');
    expect(parseImport(JSON.stringify({ ...s, bw: [{ date: T, kg: 900 }] }))).toHaveProperty('error');
  });
});

import { steps, stretchStreak, minutesOf } from './stretch';
import { addDays as add, todayStr as today } from './dates';
import { normalize as norm } from './store';
describe('stretching', () => {
  it('splits two-sided stretches into left and right steps', () => {
    const s = steps('lower');
    expect(s.filter(x => x.s.id === 'hipflex').map(x => x.side)).toEqual(['Left side', 'Right side']);
    expect(minutesOf('upper')).toBeLessThan(minutesOf('full'));
  });
  it('counts a streak back from today or yesterday', () => {
    const S = norm({ logs: [], profile: {}, stretch: [add(today(), -1), add(today(), -2), add(today(), -4)] }, false);
    expect(stretchStreak(S)).toBe(2);
    S.stretch.push(today());
    expect(stretchStreak(S)).toBe(3);
  });
  it('drops bad stretch dates from saved data', () => {
    expect(norm({ logs: [], profile: {}, stretch: ['2026-01-01', 5, 'nope'] }, false).stretch).toEqual(['2026-01-01']);
  });
});

describe('the look and the level', () => {
  it('turns old saves black and keeps a later choice', () => {
    const save = (settings: object) => normalize({ ...sampleState(), settings }, true).settings.theme;
    expect(save({ theme: 'system' })).toBe('dark');
    expect(save({ theme: 'light' })).toBe('light');
    expect(save({ theme: 'system', look: 2 })).toBe('system');
    expect(save({})).toBe('dark');
  });
  it('starts at level 1 and rises with XP', () => {
    expect(levelOf(0)).toMatchObject({ level: 1, toNext: 500 });
    expect(levelOf(500)).toMatchObject({ level: 2, into: 0, toNext: 1500 });
    expect(xpOf(sampleState())).toBeGreaterThanOrEqual(0);
  });
});
