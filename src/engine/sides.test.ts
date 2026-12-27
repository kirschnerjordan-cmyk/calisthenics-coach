import { describe, expect, it } from 'vitest';
import { eachOf, sidesOf } from './sides';
import { EX } from './library';

describe('one-sided moves', () => {
  it('names the leg, arm or side, left first', () => {
    expect(sidesOf('pistol_squat')).toBe('Left leg, then right leg');
    expect(sidesOf('one_arm_pushup')).toBe('Left arm, then right arm');
    expect(sidesOf('side_plank')).toBe('Left side, then right side');
    expect(sidesOf('pushup')).toBe('');
  });
  it('covers every built-in move whose name or steps say one side at a time', () => {
    const missed = Object.values(EX).filter(e => !e.id.startsWith('g_') && /switch (legs|sides|arms) (after|when)|then switch (legs|sides|arms)|both legs\.$/i.test((e.i || []).join(' ')) && !eachOf(e.id)).map(e => e.id);
    expect(missed).toEqual([]);
  });
});
