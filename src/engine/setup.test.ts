import { describe, expect, it } from 'vitest';
import demos from '../data/demos.json';
import { EX, SKILLS, blankState, sampleState } from './library';
import { asked, applyBaseline, startingStep, BASELINE_NOTE } from './baseline';
import { markDone, skillTree, syncPlan } from './training';
import { buildSteps, levelsFrom } from './skillbuild';
import { STRETCHES } from './stretch';
import { best1k, cardioLine, distIn, distOut, kcal, paceText, paceValue, parsePace } from './stats';
import { fmtH, fmtW, fromFtIn, ftIn, wIn, wOut } from './units';
import { check } from './validate';
import { setWeight } from './edit';
import { normalize } from './store';
import type { Units } from './types';

const US: Units = { w: 'lb', h: 'ft', d: 'mi' };
const ids = (a: Record<string, number>) => asked(a).map(q => q.id);

describe('exercise visuals', () => {
  const stills = Object.keys(import.meta.glob('/public/fig/stills/*.webp'));
  const has = (id: string) => Object.hasOwn(demos.ex, id) && stills.includes(`/public/fig/stills/${id}.webp`);
  it('every exercise in every skill path and sample workout has a figure and a picture', () => {
    const used = new Set([...Object.values(SKILLS).flatMap(s => s.levels.flatMap(l => l.ex || [])), ...Object.values(sampleState().sessions).flatMap(s => s.items.map(i => i.exId))]);
    expect([...used].filter(id => !EX[id] || !has(id))).toEqual([]);
    expect(STRETCHES.filter(s => !has(`stretch_${s.id}`))).toEqual([]);
  });
  it('every path step is tied to an exercise', () => {
    expect(Object.values(SKILLS).flatMap(s => s.levels.filter(l => !l.ex?.length))).toEqual([]);
  });
});

describe('units', () => {
  it('converts both ways without drifting', () => {
    for (const lb of [99.5, 150, 193, 190.5]) expect(wOut(wIn(lb, US), US)).toBe(lb);
    expect(fmtW(86, US)).toBe('189.6 lb'); expect(ftIn(190.5)).toEqual({ ft: 6, inch: 3 }); expect(fromFtIn(6, 3)).toBe(190.5); expect(fmtH(175, US)).toBe('5′9″');
    expect(distOut('swim', distIn('swim', 800, US), US)).toBe(800); expect(distOut('run', distIn('run', 3.1, US), US)).toBe(3.1);
    expect(check('weightKg', wIn(50, US), US)).toBe('Body weight must be between 67 and 551 lb.');
  });
  it('reads and writes pace in every style', () => {
    const km: Units = { w: 'kg', h: 'cm', d: 'km' };
    expect(5 * parsePace('run', '5:30', km)!).toBe(1650);           // 5 km at 5:30 = 27:30
    expect(parsePace('run', '5', km)).toBe(300);                    // "5" means 5:00
    expect(20 * parsePace('bike', '24', km)!).toBe(3000);           // 20 km at 24 km/h = 50:00
    expect(paceValue('run', 1.609344, 480, US)).toBe('8:00'); expect(paceText('row', 2, 480)).toBe('2:00 /500 m');
    expect(paceText('bike', 16.09344, 3600, US)).toBe('10 mph');
  });
  it('finds the best mile', () => {
    const s = blankState(); s.running.runs = [{ id: 'a', date: '2026-12-01', km: 3.219, sec: 960, act: 'run' }];
    expect(best1k(s, 1.609344)!.sec).toBe(480);
  });
});

describe('body weight', () => {
  const old = (weightKg: unknown, bw: unknown[] = []) => normalize({ ...JSON.parse(JSON.stringify(blankState())), setupDone: true, profile: { name: 'Sam', weightKg }, bw }, false).profile.weightKg;
  it('is empty until someone gives it, and older accounts keep the one they gave', () => {
    expect(blankState().profile.weightKg).toBeNull(); expect(sampleState().profile.weightKg).toBeNull();
    expect(old(70)).toBeNull(); expect(old(undefined)).toBeNull(); expect(old('x')).toBeNull();
    expect(old(75)).toBe(75); expect(old(70, [{ date: '2026-12-01', kg: 70 }])).toBe(70); expect(old(null)).toBeNull();
  });
  it('decides targets that are a share of it, and only once it is known', () => {
    const s = blankState(), i = SKILLS.pullup.levels.findIndex(l => l.c?.assistPct), at = () => skillTree(s, 'pullup').nodes[i];
    s.logs.push({ id: 'a', date: '2026-12-01', kind: 'x', title: 'x', entries: [{ exId: 'assisted_pullup', sets: [1, 2, 3].map(() => ({ done: true, reps: 8, assistKg: 17 })) }] });
    expect(at().pct).toBe(true); expect(at().status).not.toBe('done');
    setWeight(s, '2026-12-05', 60); expect(at().status).not.toBe('done'); // 17 kg is 28% of 60 kg
    setWeight(s, '2026-12-05', 80); expect(at().status).toBe('done');
  });
});

describe('calories', () => {
  it('matches hand-worked estimates', () => {
    expect(kcal({ act: 'run', km: 10, sec: 3600 }, 70)).toBe(737);   // 166.7 m/min x 0.2 + 3.5 = 36.8 ml/kg/min = 10.5 MET
    expect(kcal({ act: 'walk', km: 5, sec: 3600 }, 70)).toBe(237);
    expect(kcal({ act: 'bike', km: 20, sec: 3600 }, 70)).toBe(560);
    expect(kcal({ act: 'other', km: 0, sec: 1800, effort: 'hard' }, 80)).toBe(340);
    expect(kcal({ act: 'run', km: 0, sec: 600 }, 70)).toBeNull();
  });
  it('leaves out what a session does not have', () => {
    const s = blankState(), rope = { id: 'x', date: '2026-12-01', km: 0, sec: 1200, act: 'rope' as const };
    expect(cardioLine(s, rope)).toBe('20:00'); // no body weight, so no calories
    setWeight(s, '2026-12-05', 70); expect(cardioLine(s, rope)).toBe('20:00 · ~245 kcal');
  });
});

describe('starting check', () => {
  it('asks a beginner little and never about skills far out of reach', () => {
    expect(ids({})).toEqual(['pull', 'push', 'squat', 'plank']);
    expect(ids({ pull: 0, push: 1, plank: 0 })).toEqual(['pull', 'hang', 'push', 'squat', 'plank']);
    expect(ids({ pull: 3, push: 10, plank: 30 })).not.toContain('mu');
    expect(ids({ pull: 10, push: 40, plank: 120, dip: 10 })).toEqual(['pull', 'push', 'squat', 'plank', 'knee', 'dip', 'hs', 'lsit', 'mu', 'fl', 'pl']);
  });
  it('places each path from the answers', () => {
    const at = (k: string, a: Record<string, number>) => startingStep(SKILLS[k].levels, a);
    expect(at('pullup', { pull: 0, hang: 30 })).toBe(1); expect(at('pullup', { pull: 0, hang: 10 })).toBe(0);
    expect(at('pullup', { pull: 3 })).toBe(7);            // next: 5 in a row
    expect(at('muscleup', { pull: 5 })).toBe(2); expect(at('muscleup', { pull: 0 })).toBe(0);
    expect(at('frontlever', { pull: 8, fl: 1 })).toBe(5); expect(at('handstand', { hs: 10 })).toBe(6);
    expect(at('pistol', { squat: 30, pistol: 1 })).toBe(1); expect(at('pistol', { squat: 30 })).toBe(0); expect(at('lsit', { knee: 15 })).toBe(2);
    expect(at('planche', { push: 25 })).toBe(0);          // push-ups alone don't prove planche work
  });
  it('can be redone lower, keeps steps ticked by hand and ignores hidden answers', () => {
    const s = blankState(); s.skillOrder = ['pullup'];
    applyBaseline(s, { pull: 10, push: 10, plank: 30, mu: 3 });
    expect(skillTree(s, 'pullup').cur!.i).toBe(10); expect(skillTree(s, 'muscleup').cur!.i).toBe(3); // no dips given, so muscle-ups were never asked
    markDone(s, 'pullup', 10, 'did it');
    applyBaseline(s, { pull: 1 });
    const t = skillTree(s, 'pullup'); expect(t.cur!.i).toBe(6); expect(t.nodes[10].note).toBe('did it'); expect(t.nodes[0].note).toBe(BASELINE_NOTE);
    syncPlan(s); expect(s.sessions[s.schedule['0'].cal!].items[0].exId).toBe('strict_pullup'); expect(s.rx.strict_pullup.hi).toBe(2);
  });
});

describe('steps for a new skill', () => {
  const from = (n: string) => buildSteps(n);
  it('finds the skill behind different spellings', () => {
    for (const n of ['dragon flag', 'Dragon Flags', 'dragon fly', 'DRAGON-FLAG', 'full dragon flag']) expect(from(n)).toMatchObject({ from: 'path', id: 'dragonflag' });
    expect(from('hspu')).toMatchObject({ from: 'path', id: 'hspu' }); expect(from('pullups')).toMatchObject({ from: 'path', id: 'pullup' });
    expect(from('L sit pull ups')).toMatchObject({ from: 'path', id: 'lsitpull' }); expect(from('body rows')).toMatchObject({ from: 'path', id: 'aussierow' }); expect(from('sit ups')).toMatchObject({ from: 'path', id: 'situp' });
    expect(from('tuck planche')).toMatchObject({ from: 'path', id: 'tuckplanche' }); expect(from('chest to bar pull up')).toMatchObject({ from: 'known' });
  });
  it('ends every known skill on the skill itself, easiest first, with valid steps', () => {
    const b = from('planche lean'); if (b.from !== 'known') throw new Error(); expect(b.levels.at(-1)!.ex).toEqual(['planche_lean']);
    for (const n of ['Chin-up', 'Skin the cat', 'Shrimp squat', 'Ring muscle-up', 'V-up', 'Front lever raise', 'Iron cross']) {
      const x = from(n); if (x.from !== 'path') throw new Error(n);
      expect(x.levels.length).toBeGreaterThan(3); expect(x.levels.every(l => l.n.length <= 60)).toBe(true);
      expect(x.levels.flatMap(l => l.ex || []).filter(e => !Object.hasOwn(demos.ex, e))).toEqual([]);
    }
  });
  it('builds from the type of move when it is new, and asks when the name says nothing', () => {
    expect(from('Zorro pull-up')).toMatchObject({ from: 'type', kind: 'pull' }); expect(from('Zorblax')).toEqual({ from: 'ask' });
    expect(buildSteps('Zorblax', 'core')).toMatchObject({ from: 'type', kind: 'core', n: 'Zorblax' });
  });
  it('keeps exercises on steps that were not reworded', () => {
    const b = from('Chin-up'); if (b.from !== 'path') throw new Error();
    const out = levelsFrom(['Something new', b.levels[0].n], b.levels); expect(out[0].ex).toBeUndefined(); expect(out[1].ex).toEqual(['dead_hang']);
  });
});
