// Phones write where a video was filmed, and on what, into the file itself. This blanks those parts before the file leaves the device.
// MP4 and MOV are made of boxes: 4 bytes of length, 4 of name. The details sit in "udta", "meta" and "uuid" boxes.
// Each is renamed to "free" and zeroed, so nothing else in the file moves and it still plays.

const PRIVATE = new Set(['udta', 'meta', 'uuid']);
const PARENTS = new Set(['moov', 'trak', 'mdia']);

/** Blanks the private boxes in place. False when the bytes aren't a well-formed MP4 or MOV. */
export function scrub(bytes: Uint8Array, from = 0, to = bytes.length): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = from;
  while (at + 8 <= to) {
    let size = view.getUint32(at), head = 8;
    const name = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    if (size === 1) { if (at + 16 > to) return false; size = view.getUint32(at + 8) * 2 ** 32 + view.getUint32(at + 12); head = 16; }
    else if (size === 0) size = to - at;
    if (size < head || at + size > to) return false;
    if (PRIVATE.has(name)) { bytes.set([0x66, 0x72, 0x65, 0x65], at + 4); bytes.fill(0, at + head, at + size); }
    else if (PARENTS.has(name) && !scrub(bytes, at + head, at + size)) return false;
    at += size;
  }
  return true;
}

/** The video as it may be sent. Null when an MP4 or MOV can't be read, so nothing is sent unchecked. */
export async function cleanVideo(file: Blob): Promise<Blob | null> {
  if (file.type === 'video/webm') return file; // recorded by browsers, which don't write a location into it
  const bytes = new Uint8Array(await file.arrayBuffer());
  return scrub(bytes) ? new Blob([bytes], { type: file.type }) : null;
}
