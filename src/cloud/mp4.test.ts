import { expect, test } from 'vitest';
import { scrub } from './mp4';

const box = (name: string, ...body: number[][]) => {
  const inner = body.flat(), n = 8 + inner.length;
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255, ...[...name].map(c => c.charCodeAt(0)), ...inner];
};
const text = (s: string) => [...s].map(c => c.charCodeAt(0));
const str = (b: Uint8Array) => String.fromCharCode(...b);

test('blanks where a video was filmed and keeps the rest in place', () => {
  const file = new Uint8Array([...box('ftyp', text('isom')), ...box('mdat', text('pictures')),
    ...box('moov', box('udta', text('+32.08+034.78/')), box('trak', box('meta', text('iPhone'))), box('mvhd', text('time')))]);
  const size = file.length;
  expect(scrub(file)).toBe(true);
  const out = str(file);
  expect(file.length).toBe(size);
  for (const gone of ['+32.08', 'iPhone', 'udta', 'meta']) expect(out).not.toContain(gone);
  for (const kept of ['pictures', 'mvhd', 'time']) expect(out).toContain(kept);
});

test('refuses a file it cannot read', () => {
  expect(scrub(new Uint8Array([0, 0, 0, 99, 109, 111, 111, 118, 1, 2]))).toBe(false);
});
