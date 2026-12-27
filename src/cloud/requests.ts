import { api, rpc } from './auth';
import type { Kind } from '../engine/skillbuild';

/** A YouTube link in its short form, or null when the text is not a link to one YouTube video. */
export function youtubeLink(text: string): string | null {
  let u: URL;
  try { u = new URL(text.trim()); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  const id = host === 'youtu.be' ? u.pathname.slice(1)
    : host === 'youtube.com' ? (u.pathname === '/watch' ? u.searchParams.get('v') : /^\/(?:shorts|embed|live)\/([^/]+)/.exec(u.pathname)?.[1])
    : null;
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://youtu.be/${id}` : null;
}

const MAX_IMAGE = 190_000; // characters; the server refuses anything over 200,000 bytes
/**
 * Turns a picked picture into a small JPEG held as text. Redrawing it also drops what the file carried besides the
 * picture, such as where and when it was taken. Null when the file is not a picture the browser can read.
 */
export async function shrink(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/') || file.size > 20_000_000) return null;
  try {
    const bmp = await createImageBitmap(file);
    for (const [side, quality] of [[720, 0.72], [560, 0.6], [420, 0.5]] as const) {
      const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
      const url = c.toDataURL('image/jpeg', quality);
      if (url.startsWith('data:image/jpeg;base64,') && url.length <= MAX_IMAGE) return url;
    }
  } catch { /* not a picture */ }
  return null;
}

/** What a person can show us of a move the app has no picture for. Both parts are optional. */
export interface Reference { link: string; image: string | null }
export const NO_REFERENCE: Reference = { link: '', image: null };

/** Queues a move to be built. The link and screenshot are optional. Needs an account. */
export const sendMoveRequest = (name: string, kind: Kind | 'weights' | null, ref: Reference) =>
  api<null>('/rest/v1/move_requests', { body: { name: name.trim().slice(0, 60), kind, link: ref.link.trim() ? youtubeLink(ref.link) : null, image: ref.image }, prefer: 'return=minimal' });

/** A move someone asked for, as the admin sees it. Nothing here says who sent it. */
export interface MoveRequest { id: string; name: string; kind: string | null; link: string | null; image: string | null; created_at: string }

/** How many requests the admin page loads at once. Each can carry a picture, so a long queue is never fetched whole. */
export const REQUEST_PAGE = 20;
/** The requests waiting longest, one page of them. Fails for anyone but the admin. */
export const listMoveRequests = () => rpc<MoveRequest[]>(`admin_list_move_requests?order=created_at.asc&limit=${REQUEST_PAGE}`);
/** How many are waiting in all. */
export const countMoveRequests = () => rpc<number | null>('admin_move_requests');

/** Marks one request built or declined. Declined requests leave the list. */
export const decideMoveRequest = (id: string, status: 'built' | 'declined') =>
  api<null>('/rest/v1/rpc/admin_set_move_request', { body: { request_id: id, new_status: status } });
