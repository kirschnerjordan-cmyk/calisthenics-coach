import { describe, expect, it } from 'vitest';
import { CATS, EX, LEVELS, SKILLS, allSkillKeys, blankState, isRetired, levelName } from './library';
import { applyBaseline, seedNewSkills } from './baseline';
import { findSkills } from './find';
import { normalize } from './store';

const every = Object.entries(SKILLS);
/** The skills the library lists. The retired Flexibility skills are defined but never listed. */
const all = every.filter(([k]) => !isRetired(k));

describe('skill library', () => {
  it('is big, and every skill is filed under a real category, type and level', () => {
    expect(all.length).toBeGreaterThan(140);
    for (const [k, s] of all) {
      const c = CATS.find(x => x.id === s.cat);
      expect(c, k).toBeTruthy(); expect(c!.subs, k).toContain(s.sub); expect(LEVELS).toContain(levelName(s.diff));
    }
    for (const c of CATS) for (const sub of c.subs) expect(all.filter(([, s]) => s.cat === c.id && s.sub === sub).length, `${c.id}/${sub}`).toBeGreaterThan(1);
    expect(new Set(all.map(([, s]) => s.n.toLowerCase())).size).toBe(all.length);
  });
  it('keeps the removed Flexibility skills out of every list and search, except for someone who already chose one', () => {
    const S = blankState(), gone = every.filter(([k]) => isRetired(k)).map(([k]) => k);
    expect(gone.length).toBe(9); expect(CATS.some(c => (c.id as string) === 'flex')).toBe(false);
    for (const k of gone) expect(allSkillKeys(S)).not.toContain(k);
    expect(findSkills(S, 'front split')).toEqual([]); expect(findSkills(S, 'flexibility')).toEqual([]);
    S.skillOrder = ['frontsplit']; expect(allSkillKeys(S)).toContain('frontsplit'); expect(allSkillKeys(S)).not.toContain('pancake');
    applyBaseline(S, { pull: 5, push: 25, squat: 30, plank: 60 }); seedNewSkills(S); expect(S.skills.pancake).toBeUndefined();
  });
  it('every skill has a path of clear steps with a written how-to for each exercise', () => {
    for (const [k, s] of every) {
      expect(s.levels.length, k).toBeGreaterThanOrEqual(3);
      expect(new Set(s.levels.map(l => l.n)).size, k).toBe(s.levels.length);
      for (const l of s.levels) for (const e of l.ex!) expect(EX[e]?.i?.length, `${k}: ${e}`).toBeGreaterThan(0);
      // The same move never gets easier further along a path.
      const best: Record<string, number> = {};
      for (const l of s.levels) { if (k === 'oahs' || l.c?.sets || l.c?.kg || l.c?.kgPct || l.c?.count) continue; const v = l.c?.sec || l.c?.reps || 0, e = l.ex![0]; if (!v) continue; expect(v, `${k}: ${l.n}`).toBeGreaterThanOrEqual(best[e] || 0); best[e] = v; }
    }
  });
  it('finds skills by name, other names, type of move and small typos', () => {
    const S = blankState(), ids = (q: string) => findSkills(S, q);
    expect(ids('dragon')[0]).toBe('dragonflag'); expect(ids('inverted row')[0]).toBe('aussierow'); expect(ids('PULL UP')[0]).toBe('pullup'); expect(ids('pushup')).toContain('diamondpush');
    expect(ids('hanstand')).toContain('handstand'); expect(ids('rings')).toContain('ironcross'); expect(ids('back flip')[0]).toBe('backflip'); expect(ids('360')).toContain('pull360'); expect(ids('zzzz')).toEqual([]); expect(ids('')).toEqual([]);
  });
  it('ticks the first steps of new skills for someone who already took the starting check, and leaves their own paths alone', () => {
    const S = blankState(); applyBaseline(S, { pull: 5, push: 25, squat: 30, plank: 60 });
    delete S.skills.chinup; delete S.skills.pullup; S.skills.pullup = { manual: {}, resetAt: null };
    seedNewSkills(S);
    expect(Object.keys(S.skills.chinup.manual).length).toBeGreaterThan(0); expect(S.skills.pullup.manual).toEqual({});
    const again = normalize(JSON.parse(JSON.stringify(S)), false); expect(again.skills).toEqual(S.skills);
    expect(JSON.stringify(S).length).toBeLessThan(60_000); // the whole library stays small in a save
  });
  it('never ticks a flip as landed on its own from logged reps before it was tried with help', () => {
    const flips = all.filter(([, s]) => s.sub === 'Flips' && s.n !== '360 jump');
    expect(flips.length).toBeGreaterThan(8);
    for (const [k, s] of flips) {
      const i = s.levels.findIndex(l => /spotter/.test(l.n)), j = s.levels.findIndex(l => /flat ground/.test(l.n));
      expect(i, k).toBeGreaterThan(0); expect(j, k).toBeGreaterThan(i);
      for (const l of s.levels.slice(i, j + 1)) expect(l.c, `${k}: ${l.n}`).toBeUndefined();
    }
  });
});
