import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** One number for a whole mesh. The order of the muscle points and triangles does not change it; any other difference does. */
function print(A) {
  const mix = (l) => { let h = 2166136261; for (const x of l) { h = Math.imul(h ^ (x & 0xffff), 16777619); h = Math.imul(h ^ (h >>> 13), 1540483477); } return h >>> 0; };
  let cage = 0; for (const k of ['cv', 'ct', 'ci', 'cw', 'cao', 'cg', 'cend']) cage = mix([cage & 0xffff, cage >>> 16, ...[mix(Array.from(A[k]))].flatMap(h => [h & 0xffff, h >>> 16])]);
  const N = A.dg.length, point = new Uint32Array(N); let points = 0, faces = 0;
  for (let i = 0; i < N; i++) { const at = (k) => [A[k][i * 3], A[k][i * 3 + 1], A[k][i * 3 + 2]]; point[i] = mix([...at('dv'), ...at('di'), ...at('dw'), A.dg[i], A.dao[i]]); points = (points + point[i]) % 2 ** 48; }
  for (let i = 0; i < A.dt.length; i += 3) { const p = [point[A.dt[i]], point[A.dt[i + 1]], point[A.dt[i + 2]]], r = p.indexOf(Math.min(...p)); faces = (faces + mix([0, 1, 2].flatMap(k => { const h = p[(r + k) % 3]; return [h & 0xffff, h >>> 16]; }))) % 2 ** 48; }
  return `${N} ${A.dt.length / 3} ${cage} ${points} ${faces}`;
}

describe('the 3D body', () => {
  const file = readFileSync('public/fig/body.js', 'utf8');
  it('unpacks to exactly the body that was exported, before it was packed', async () => {
    await import(/* @vite-ignore */ `${process.cwd()}/tools/fig/bodycodec.js`);
    const { body, Dec } = globalThis.BodyCodec, B = JSON.parse(file.slice(file.indexOf('{'), file.lastIndexOf('}') + 1));
    const g = body(new Dec(Buffer.from(B.z, 'base64')), B, null); let r; do r = g.next(); while (!r.done);
    expect(print(r.value)).toBe('103611 183620 3697646930 222482395032442 112774007274315');
  }, 30_000);
  it('stays a small download', () => { expect(gzipSync(file).length).toBeLessThan(600_000); });
  it('is unpacked on the phone by the same code', () => { expect(readFileSync('public/fig/figure.js', 'utf8')).toContain(readFileSync('tools/fig/bodycodec.js', 'utf8').trim()); });
});
