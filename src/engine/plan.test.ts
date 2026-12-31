import { describe, expect, it } from 'vitest';
import { EX, SKILLS, blankState, isRetired, sampleState } from './library';
import { applyBaseline, type Answers } from './baseline';
import { AREAS, LADDERS, areaOf, sessionSec } from './starter';
import { hasDemo } from './demo';
import { saveWorkout } from './myworkouts';
import { finished, leftOut, markDone, nextSkill, nodeTarget, rxText, syncPlan } from './training';
import type { State } from './types';

const PEOPLE: Record<string, { a: Answers; goals: string[] }> = {
  beginner: { a: { pull: 0, hang: 0, push: 0, squat: 0, plank: 0 }, goals: ['pullup'] },
  intermediate: { a: { pull: 3, push: 10, squat: 20, plank: 60, knee: 8, dip: 1, lsit: 0 }, goals: ['pullup', 'muscleup', 'handstand'] },
  advanced: { a: { pull: 15, push: 40, squat: 30, plank: 120, knee: 15, pistol: 2, dip: 20, hs: 30, lsit: 20, mu: 3, fl: 2, pl: 1 }, goals: ['planche', 'frontlever'] },
  skipped: { a: {}, goals: ['pullup', 'muscleup'] },
};
const WEEKS: Record<number, number[]> = { 1: [3], 3: [0, 2, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
const plan = (a: Answers, goals: string[], days: number[]) => {
  const S = blankState(); S.setupDone = true; S.skillOrder = goals; S.calDays = days; applyBaseline(S, a); syncPlan(S); return S;
};
const week = (S: State) => S.calDays.map(d => S.sessions[S.schedule[String(d)].cal!]);
const area = (id: string) => areaOf(id);

/** The rules every week has to meet. */
function good(S: State, who: string) {
  const w = week(S);
  for (const s of w) {
    expect(s.items.length, who).toBeGreaterThanOrEqual(3); expect(s.items.length, who).toBeLessThanOrEqual(4);
    expect(new Set(s.items.map(i => i.exId)).size, `${who} repeats a move in a day`).toBe(s.items.length);
    const min = Math.round(sessionSec(S, s) / 300) * 5;
    expect([10, 15], `${who}: ${min} min, ${s.items.map(i => i.exId)}`).toContain(min);
    for (const i of s.items) { expect(EX[i.exId], i.exId).toBeTruthy(); expect(hasDemo(i.exId), i.exId).toBe(true); expect(S.rx[i.exId], i.exId).toBeTruthy(); }
  }
  expect([...new Set(w.flatMap(s => s.items.map(i => area(i.exId))))].sort(), who).toEqual([...AREAS].sort());
  expect(new Set(w.map(s => s.items.map(i => i.exId).sort().join())).size, `${who} has two identical days`).toBe(w.length);
}
const all = (S: State) => new Set(week(S).flatMap(s => s.items.map(i => i.exId)));

describe('the starting plan', () => {
  for (const [who, p] of Object.entries(PEOPLE)) for (const n of [1, 3, 6, 7]) it(`${who}, ${n} days: 3 to 4 exercises, 10 to 15 minutes, every area, no two days alike`, () => {
    const S = plan(p.a, p.goals, WEEKS[n]); good(S, `${who} ${n}`);
  });
  it('holds for every skill as the only goal, whatever was answered', () => {
    for (const k of Object.keys(SKILLS)) if (!isRetired(k)) for (const [who, p] of Object.entries(PEOPLE)) for (const n of [1, 3, 7]) good(plan(p.a, [k], WEEKS[n]), `${k} ${who} ${n}`);
  }, 60_000);
  it('puts the goal first', () => {
    expect(week(plan(PEOPLE.beginner.a, ['pullup'], WEEKS[3])).map(s => s.items[0].exId)).toEqual(['dead_hang', 'dead_hang', 'dead_hang']);
    expect(week(plan(PEOPLE.advanced.a, ['planche', 'frontlever'], WEEKS[3])).map(s => area(s.items[0].exId))).toEqual(['push', 'pull', 'push']);
  });
  it('never adds a move someone said they can’t do', () => {
    const b = all(plan(PEOPLE.beginner.a, ['pullup'], WEEKS[6]));
    for (const id of ['pushup', 'strict_pullup', 'negative_pullup', 'bw_squat', 'plank', 'hanging_knee_raise', 'bar_dip']) expect(b.has(id), id).toBe(false);
    expect(b.has('incline_pushup') && b.has('knee_pushup')).toBe(true);
    // The same holds for goals that open with that move.
    for (const g of ['muscleup', 'pushupProg', 'hspu', 'oapullup', 'highpull']) for (const id of all(plan(PEOPLE.beginner.a, [g], WEEKS[3]))) expect(/^(strict_pullup|pushup|pike_pushup|pseudo_pushup)$/.test(id), `${g} ${id}`).toBe(false);
  });
  it('uses the easiest versions when the check was skipped', () => {
    const easy = new Set(AREAS.flatMap(x => LADDERS[x].filter(r => !r.open).map(r => r.id)));
    const S = plan({}, ['handstand'], WEEKS[6]);
    for (const s of week(S)) for (const i of s.items.slice(1)) expect(easy.has(i.exId), i.exId).toBe(true);
  });
  it('gives the second of two goals on the same exercise a different one', () => {
    const S = plan({ pull: 1, push: 1, squat: 10, plank: 30 }, ['pullup', 'muscleup'], [1, 4]);
    const [x, y] = week(S).map(s => s.items[0].exId);
    expect(x).toBe('strict_pullup'); expect(y).not.toBe(x); expect(area(y)).toBe('pull');
  });
  it('moves to harder versions once they are logged', () => {
    const S = plan(PEOPLE.beginner.a, ['pullup'], WEEKS[3]); expect(all(S).has('pushup')).toBe(false);
    S.logs.push({ id: 'l', date: '2030-01-06', title: 'x', kind: 'x', entries: [{ exId: 'knee_pushup', sets: [{ done: true, reps: 12 }] }] }); syncPlan(S);
    expect(all(S).has('pushup')).toBe(true); good(S, 'after knee push-ups');
  });
});

describe('finished skills', () => {
  const done = (k: string) => { const S = plan(PEOPLE.advanced.a, [k, 'frontlever'], WEEKS[3]); SKILLS[k].levels.forEach((_, i) => markDone(S, k, i, '')); syncPlan(S); return S; };
  it('are maintained in the plan, and an unfinished related skill is suggested', () => {
    const S = done('planche'); expect(finished(S, 'planche')).toBe(true); expect(finished(S, 'frontlever')).toBe(false);
    expect(week(S).map(s => s.n)).toEqual(['Maintain Planche · Day 1', 'Front lever', 'Maintain Planche · Day 3']); good(S, 'maintain');
    const n = nextSkill(S, 'planche')!; expect(SKILLS[n].cat).toBe('push'); expect(finished(S, n)).toBe(false); expect(S.skillOrder).not.toContain(n);
  });
  it('has a suggestion for every built-in skill', () => {
    const S = blankState(); for (const k of Object.keys(SKILLS)) if (!isRetired(k)) { const n = nextSkill(S, k); expect(n, k).toBeTruthy(); expect(SKILLS[n!].cat, k).toBe(SKILLS[k].cat); }
  });
  it('says which goals did not fit in the week', () => {
    const S = plan({}, ['pullup', 'frontlever', 'planche', 'handstand', 'lsit'], [3]); good(S, 'five goals, one day');
    expect(leftOut(S, 'pullup')).toBe(false); expect(['frontlever', 'planche', 'handstand', 'lsit'].filter(k => leftOut(S, k)).length).toBeGreaterThan(0);
  });
});

describe('accounts that already have a plan', () => {
  it('get the fuller plan once, and keep their own workouts, days, history and targets', () => {
    const S = plan(PEOPLE.beginner.a, ['pullup'], [1, 3, 5]);
    const mine = saveWorkout(S, null, 'Mine', [{ exId: 'pushup', sets: 4, target: 12 }], [3]); syncPlan(S);
    S.logs.push({ id: 'l', date: '2026-12-01', title: 'Pull-up', kind: 'P1d1', entries: [{ exId: 'dead_hang', sets: [{ done: true, sec: 8 }] }] });
    // What version 2 saved: one exercise a day.
    S.planSig = 'pullup:0@135#2';
    for (const k of Object.keys(S.sessions)) if (S.sessions[k].plan) S.sessions[k].items = [{ exId: 'dead_hang', rest: 45 }];
    const kept = JSON.stringify([S.sessions[mine], S.myDays, S.logs, S.rx.dead_hang]);
    syncPlan(S);
    expect(JSON.stringify([S.sessions[mine], S.myDays, S.logs, S.rx.dead_hang])).toBe(kept);
    expect(S.schedule['3'].cal).toBe(mine);
    for (const d of ['1', '5']) expect(S.sessions[S.schedule[d].cal!].items.length).toBeGreaterThanOrEqual(3);
    const now = JSON.stringify(S.sessions); syncPlan(S); expect(JSON.stringify(S.sessions)).toBe(now);
  });
  it('leaves the guest sample plan alone', () => {
    const S = sampleState(), was = JSON.stringify(S.sessions); syncPlan(S); expect(JSON.stringify(S.sessions)).toBe(was);
  });
});

describe('counts in words', () => {
  it('say one rep, not one reps', () => {
    const S = blankState();
    expect(rxText(S, 'pushup', { sets: 1, lo: 1, hi: 1 })).toBe('1 rep'); expect(rxText(S, 'pushup', { sets: 1, lo: 1, hi: 2 })).toBe('1–2 reps');
    const all = Object.values(SKILLS).flatMap(s => s.levels.map(l => nodeTarget(l))); expect(all.filter(x => /(?<![\d.])1 (reps|workouts|sets)\b/.test(x))).toEqual([]);
  });
});
