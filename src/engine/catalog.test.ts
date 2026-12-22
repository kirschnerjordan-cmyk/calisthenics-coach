import { describe, expect, it } from 'vitest';
import { loadCatalog } from './catalog';
import { stretchDemo } from './demo';
import { MORE_STRETCHES, STRETCHES } from './stretch';

describe('exercise list', () => {
  it('accepts real names and gives each built-in stretch its figure', async () => {
    const find = await loadCatalog();
    for (const s of [...STRETCHES, ...MORE_STRETCHES]) {
      expect([s.n, find(s.n, true).found?.fig]).toEqual([s.n, `stretch_${s.id}`]);
      expect(stretchDemo(s.id, s.n)).toEqual({ id: `stretch_${s.id}`, exact: true });
    }
    expect(find('quad stretch', true).found?.fig).toBe('stretch_quad');
    expect(find("Child's Pose", true).found?.fig).toBe('stretch_child');
    expect(find('Sleeper stretch', true).found).toMatchObject({ n: 'Sleeper stretch', fig: null });
    expect(find('Superman', true).found?.fig).toBeNull(); // never a push-up figure for a stretch
  });
  it('offers choices for a near miss and nothing for a made-up name', async () => {
    const find = await loadCatalog();
    const typo = find('buterfly strech', true);
    expect(typo.found).toBeNull(); expect(typo.options.map(o => o.n)).toContain('Butterfly stretch');
    expect(find('hamstrin', true).options.length).toBeGreaterThan(0);
    expect(find('Zorblax wobble', true)).toEqual({ found: null, options: [] });
    expect(find('Zorblax', false)).toEqual({ found: null, options: [] });
  });
});
