import { describe, expect, it } from 'vitest';
import demos from '../data/demos.json';
import { EX, SKILLS, blankState } from './library';
import { demoFor, demoName, hasDemo, stepDemo, stretchDemo } from './demo';
import { CARDIO } from './stats';
import { CARDIO_HOW } from './cardioHow';
import libfigs from '../data/libfigs.json';
import { LIFTS } from './lifts';
import { MORE_STRETCHES, STRETCHES, WAKERS } from './stretch';
import moves1 from '../../public/fig/moves.js?raw';
import moves2 from '../../public/fig/moves2.js?raw';
import { buildSteps } from './skillbuild';

const glob = (o: Record<string, unknown>) => new Set(Object.keys(o).map(f => f.split('/').pop()!.replace('.webp', '')));
const stills = glob(import.meta.glob('/public/fig/stills/*.webp')), thumbs = glob(import.meta.glob('/public/fig/thumbs/*.webp')), maps = glob(import.meta.glob('/public/fig/maps/*.webp'));
const moves = moves1 + moves2;
const RECIPES = ['Chin-up', 'L-sit pull-up', 'Typewriter pull-up', 'Front lever pull-up', 'Front lever raise', 'Skin the cat', 'Toes to bar', 'Windshield wipers', 'Ring muscle-up', 'Ring dip', 'Straight bar dip', 'Iron cross', 'Victorian', 'Superman push-up', 'Shrimp squat', 'Dragon squat', 'Sissy squat', 'V-up', 'Standing ab wheel', 'Plank', 'Hollow body', 'Bodyweight squat', 'Split squat', 'Headstand', 'Wall walk', 'Front split'];

describe('exercise figures', () => {
  it('every figure has a still, a thumbnail, a muscle picture and only main muscles', () => {
    for (const [id, e] of Object.entries(demos.ex)) {
      expect([id, stills.has(id), thumbs.has(id), maps.has(id)]).toEqual([id, true, true, true]);
      const m = new Set(e.ph.flatMap(p => Object.keys(p.m)));
      expect(m.size, id).toBeGreaterThan(0); expect(m.size, id).toBeLessThanOrEqual(4);
      expect([...m].filter(k => !Object.hasOwn(demos.mus, k)), id).toEqual([]);
    }
    expect(Object.keys(demos.ex.bar_dip.ph[1].m).concat(Object.keys(demos.ex.bar_dip.ph[0].m)).filter((k, i, a) => a.indexOf(k) === i).sort()).toEqual(['chest', 'fdelt', 'lowtraps', 'triceps']);
  });
  it('gives every step of a known new skill its own figure', () => {
    for (const n of RECIPES) {
      const b = buildSteps(n); if (b.from === 'ask') throw new Error(n);
      for (const l of b.levels) { if (l.ex?.length && !hasDemo(l.ex[0])) continue; const d = demoFor(l.n, l.ex?.[0], b.n); expect(hasDemo(d.id), l.n).toBe(true); expect([n, l.n, d.id, d.exact]).toEqual([n, l.n, d.id, true]); }
    }
  });
  it('knows when a figure is only a near match, and never shows it for a step', () => {
    expect(demoFor('First clean zorro pull-up', null, 'Zorro pull-up')).toEqual({ id: 'strict_pullup', exact: false });
    expect(demoFor('Wide push ups: 10', null, 'Wide push-up')).toEqual({ id: 'wide_pushup', exact: true });
    expect(demoFor('Hold it for 10 s', null, 'Zorblax', 'legs')).toEqual({ id: 'bw_squat', exact: false });
    expect(demoFor('Zorblax', null, 'Zorblax', 'pull').id).toBe('strict_pullup'); expect(hasDemo(demoFor('', null, '').id)).toBe(true);
    expect(demoFor('Easier version of dragon squat', null, 'Dragon squat')).toEqual({ id: 'x_dragon_squat', exact: false });
    const S = blankState(); S.customSkills = [{ id: 'c', n: 'Zorro pull-up', levels: [{ n: 'Dead hang: 20 s' }, { n: 'First clean zorro pull-up' }] }];
    expect(stepDemo(S, 'c', 0)).toEqual({ id: 'dead_hang', exact: true }); expect(stepDemo(S, 'c', 1)).toBeNull();
  });
  it('gives your own stretches a figure only when the name is exactly a move', () => {
    expect(stretchDemo('neck', 'Neck circles')).toEqual({ id: 'stretch_neck', exact: true }); expect(stretchDemo('my_1', 'Seated hamstring stretch')?.id).toBe('stretch_seatfold'); expect(stretchDemo('my_1', 'Grandma hamstring thing')).toBeNull();
    expect(stretchDemo('my_2', 'Sleeper stretch')).toBeNull(); expect(stretchDemo('my_3', 'Band pull apart')).toBeNull();
    // a real routine from a physio, typed by hand, some saved with an empty picture before the figures existed
    const mine: [string, string][] = [['Straight leg raises', 'x_slr'], ['Supine Sciatic Nerve Slider', 'x_nerve_slider'], ['Supine bridge', 'x_glute_bridge'], ['Bird dog', 'x_bird_dog'], ['Single leg RDL - 3 way', 'x_sl_rdl_3way'], ['Goblet squat', 'x_goblet_squat'], ['Single leg RDL', 'x_sl_rdl'], ['Clamshells', 'x_clamshell'], ['Dead bug', 'x_dead_bug'], ['Calf raises', 'x_calf_raise'], ['Side leg raises', 'x_side_leg_raise'], ['Wall sit', 'x_wall_sit'], ['Plank', 'plank']];
    for (const [n, id] of mine) { expect(stretchDemo('my_x', n)?.id, n).toBe(id); expect(stretchDemo('my_x', n, '')?.id, n).toBe(id); }
    for (const [n, id] of [['Crunch', 'crunch'], ['Step up', 'step_up'], ['Sit-ups', 'situp'], ['Jump squats', 'jump_squat'], ['Burpee', 'burpee'], ['Box jumps', 'box_jump'], ['Ring rows', 'ring_row']]) expect(stretchDemo('my_x', n)?.id, n).toBe(id);
    for (const n of ['Hip thrust', 'Side bridge', 'Banded row']) expect(stretchDemo('my_x', n), n).toBeNull();
    expect(stretchDemo('my_4', 'Anything', 'stretch_neck')?.id).toBe('stretch_neck'); expect(demoName('stretch_neck')).toBeTruthy();
  });
  it('has a moving figure for every built-in exercise, with none left waiting', () => {
    expect(Object.keys(EX).filter(id => !hasDemo(id))).toEqual([]);
  });
  it('the sign-in page tells the truth: everything built in moves, with a muscle picture', () => {
    const lib = libfigs as Record<string, { map?: string; ph: { m: object }[] }>, own = demos.ex as unknown as typeof lib;
    const figs = [...Object.keys(EX), ...LIFTS.map(l => l.fig), ...[...STRETCHES, ...MORE_STRETCHES, ...WAKERS].map(s => stretchDemo(s.id, s.n)?.id || `none for ${s.n}`), ...Object.values(CARDIO_HOW).map(h => h!.fig)];
    for (const id of figs) {
      const d = own[id] || lib[id];
      expect([id, !!d, moves.includes(`"${id}":{`), maps.has(d?.map || id), d?.ph.some(p => Object.keys(p.m).length > 0)]).toEqual([id, true, true, true, true]);
    }
  });
  it('shows a moving figure, steps and mistakes for every cardio activity that is one movement', () => {
    for (const a of CARDIO) {
      const how = CARDIO_HOW[a.id];
      if (a.id === 'hiit' || a.id === 'other') { expect(how).toBeUndefined(); continue; }
      expect(hasDemo(how!.fig), a.n).toBe(true); expect(how!.i.length, a.n).toBeGreaterThan(2); expect(how!.x.length, a.n).toBeGreaterThan(1);
    }
  });
  it('keeps the exercise of every built-in step', () => {
    const S = blankState();
    for (const [k, s] of Object.entries(SKILLS)) s.levels.forEach((l, i) => expect(stepDemo(S, k, i)).toEqual(hasDemo(l.ex![0]) ? { id: l.ex![0], exact: true } : null));
  });
});
