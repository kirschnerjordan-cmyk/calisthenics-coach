import { beforeEach, describe, expect, it, vi } from 'vitest';
import heavy from '../data/heavy.json';
import sql from '../../supabase/021_confirmations.sql?raw';
import { EX, SKILLS, blankState } from './library';
import { LIFTS } from './lifts';
import { stretchDemo } from './demo';
import { MORE_STRETCHES, STRETCHES, WAKERS } from './stretch';
import { SPLITS } from './weights';
import { HEAVY, WAIVERS, agreed, ask, asking, hasAgreed, missing, openAgreed, remember, riskOfEx, riskOfLift, riskOfMove, riskOfSkill, riskOfWorkout } from './waivers';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } });
beforeEach(() => { kept.clear(); openAgreed(null); asking.set(null); });

describe('which moves ask first', () => {
  it('names only lifts that are in the library, once each', () => {
    const names = Object.values(heavy).flat();
    expect(names.filter(n => !LIFTS.some(l => l.n === n))).toEqual([]); expect(HEAVY.size).toBe(names.length);
    // A figure is never shared by a heavy lift and one that is not.
    const figs = new Set(LIFTS.filter(l => HEAVY.has(l.n)).map(l => l.fig)); expect(LIFTS.filter(l => !HEAVY.has(l.n) && figs.has(l.fig)).map(l => l.n)).toEqual([]);
  });
  it('covers every barbell squat, bench press, deadlift, overhead press, clean, snatch and jerk', () => {
    const left = LIFTS.filter(l => l.gear === 'barbell' && !HEAVY.has(l.n) && /squat|bench press|deadlift|overhead press|military|push press|clean|snatch|jerk/i.test(l.n)).map(l => l.n);
    expect(left).toEqual(['Weighted Sissy Squat']); // a plate held to the chest
    for (const n of ['Barbell back squat', 'bench press', 'Deadlift', 'Overhead press', 'Power clean', 'Snatch', 'Split Jerk', 'My heavy squat', 'comp bench']) expect(riskOfLift(n), n).toEqual(['heavy']);
    for (const n of ['Lat pulldown', 'Goblet squat', 'Dumbbell bench press', 'Leg press', 'viking press', 'bench dip', 'my dumbbell bench', 'Bodyweight Squat']) expect(riskOfLift(n), n).toEqual([]);
    expect(SPLITS.filter(s => s.lifts.some(l => riskOfLift(l).length)).map(s => s.name)).toEqual(['Chest & Back', 'Shoulders & Arms', 'Push', 'Legs']);
  });
  it('covers every skill in Flips & tricks and no other built-in one', () => {
    const S = blankState();
    for (const [k, s] of Object.entries(SKILLS)) expect([k, riskOfSkill(S, k)]).toEqual([k, s.cat === 'tricks' ? ['tricks'] : []]);
    for (const id of ['backflip', 'frontflip', 'back_handspring', 'giant_swing', 'cartwheel', 'fwd_roll']) expect(riskOfEx(id), id).toEqual(['tricks']);
    for (const id of ['pushup', 'stretch_squat', 'tuck_jump', 'plank']) expect(riskOfEx(id), id).toEqual([]);
    expect(Object.keys(EX).filter(id => riskOfEx(id).includes('heavy'))).toContain('g_squat');
    S.customSkills = [{ id: 'c1', n: 'Double backflip', levels: [{ n: 'one' }] }, { id: 'c2', n: 'My deadlift', levels: [{ n: 'one' }] }, { id: 'c3', n: 'Handstand walk', levels: [{ n: 'one' }] }];
    expect(['c1', 'c2', 'c3'].map(k => riskOfSkill(S, k))).toEqual([['tricks'], ['heavy'], []]);
    expect(riskOfMove('Barbell deadlift')).toEqual(['heavy']); for (const n of ['Deep squat hold', 'Squats', 'Side bend stretch']) expect(riskOfMove(n), n).toEqual([]);
    for (const s of [...STRETCHES, ...MORE_STRETCHES, ...WAKERS]) expect([s.n, riskOfMove(s.n, stretchDemo(s.id, s.n)?.id)]).toEqual([s.n, []]); expect(riskOfMove('Seated hamstring stretch', 'stretch_seatfold')).toEqual([]);
  });
  it('looks at a workout’s exercises, its skill and the goals it was planned for', () => {
    const S = blankState();
    S.sessions = { A: { n: 'A', items: [], goals: ['backflip'] }, B: { n: 'B', items: [], goals: ['pullup'] } };
    expect(riskOfWorkout(S, 'A', ['plank'])).toEqual(['tricks']); expect(riskOfWorkout(S, 'B', ['pushup'])).toEqual([]);
    expect(riskOfWorkout(S, 'skill:frontflip', ['plank'])).toEqual(['tricks']); expect(riskOfWorkout(S, 'M1', ['backflip', 'g_squat'])).toEqual(['tricks', 'heavy']);
  });
});

describe('answers', () => {
  it('asks once, does the thing only after a yes, and asks again when the wording changes', () => {
    let done = 0; ask([], () => done++); expect(done).toBe(1);
    ask(['heavy'], () => done++); expect(done).toBe(1); expect(asking.get()?.kinds).toEqual(['heavy']);
    remember(null, { heavy: WAIVERS.heavy.version }); ask(['heavy'], () => done++); expect(done).toBe(2);
    expect(missing(['tricks', 'heavy'])).toEqual(['tricks']);
    remember(null, { heavy: 'older' }); expect(hasAgreed('heavy')).toBe(false);
  });
  it('writes nothing down for a guest, keeps an account’s answer on the device, and never mixes people', () => {
    remember(null, { tricks: '1' }); expect(kept.size).toBe(0);
    openAgreed('a'); expect(hasAgreed('tricks')).toBe(false); remember('a', { tricks: '1' }); openAgreed('b'); expect(hasAgreed('tricks')).toBe(false); remember('a', { heavy: '1' }); expect(hasAgreed('heavy')).toBe(false);
    openAgreed('a'); expect(hasAgreed('tricks')).toBe(true); expect(agreed.get().photos).toBe(false);
    expect([...kept.values()].join()).not.toMatch(/age|birth|\d{4}/);
  });
  it('has the same versions as the database, and the exact wording that goes with them', () => {
    for (const [k, w] of Object.entries(WAIVERS)) expect(sql).toContain(`when '${k}' then '${w.version}'`);
    // Changed a text? Raise its version in waivers.ts and in private.confirmation_version, then update this.
    expect(Object.entries(WAIVERS).map(([k, w]) => [k, w.version, w.text, w.box])).toEqual([
      ['tricks', '1', 'Flips and tricks can cause serious injury, including head, neck and spine injury, paralysis or death. Learn them with a qualified coach, on proper mats, with a spotter. FlexIQ cannot see you or check your form.', 'I understand these risks and choose to do this at my own risk. I am 18 or older, or my parent or guardian has read this and agrees for me.'],
      ['heavy', '1', 'Heavy lifting can cause serious injury or death. Use safety bars or a spotter, check your equipment, and start light. FlexIQ cannot see you or check your form.', 'I understand these risks and choose to do this at my own risk. I am 18 or older, or my parent or guardian has read this and agrees for me.'],
      ['photos18', '1', 'Progress photos are for adults only.', 'I am 18 or older, and these photos are only of me. I will not upload nude or sexual photos.'],
    ]);
  });
});
