import { hasAgreed } from '../engine/waivers';
import { API, KEY, auth, getToken, type Result } from './auth';

// Progress photos live in a private storage bucket, one folder per account. The database lets an account reach only its own folder.
// Nothing about a photo is kept anywhere else: its path says what it belongs to and when it was taken.

/** The most pictures one account can keep. The database enforces the same number. */
export const MAX_PHOTOS = 60;
const MAX_BYTES = 400_000;

export interface Photo { path: string; date: string }

async function storage(path: string, init: { method: string; body?: BodyInit; type?: string }): Promise<Result<Response>> {
  if (!navigator.onLine) return { ok: false, offline: true, error: 'You’re offline. Photos need a connection.' };
  const token = await getToken();
  if (!token) return { ok: false, offline: false, error: 'Sign in again to see your photos.' };
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 30000);
  try {
    const res = await fetch(`${API}/storage/v1/object${path}`, {
      method: init.method, body: init.body, signal: stop.signal,
      headers: { apikey: KEY, Authorization: `Bearer ${token}`, ...(init.type ? { 'Content-Type': init.type } : {}) },
    });
    if (res.ok) return { ok: true, data: res };
    return { ok: false, offline: false, error: 'Something went wrong with your photos. Try again.' };
  } catch {
    return { ok: false, offline: true, error: 'Can’t reach the server. Check your connection, then try again.' };
  } finally {
    clearTimeout(timer);
  }
}

async function names(prefix: string): Promise<Result<{ name: string; id: string | null }[]>> {
  const r = await storage('/list/photos', { method: 'POST', type: 'application/json', body: JSON.stringify({ prefix, limit: 100, offset: 0, sortBy: { column: 'name', order: 'asc' } }) });
  if (!r.ok) return r;
  try { return { ok: true, data: await r.data.json() }; } catch { return { ok: false, offline: false, error: 'Something went wrong with your photos. Try again.' }; }
}

/** One group's pictures, oldest first. */
export async function listPhotos(group: string): Promise<Result<Photo[]>> {
  const id = auth.get().id;
  const r = await names(`${id}/${group}`);
  if (!r.ok) return r;
  return { ok: true, data: r.data.filter(f => f.id && /^\d{4}-\d\d-\d\d-/.test(f.name)).map(f => ({ path: `${id}/${group}/${f.name}`, date: f.name.slice(0, 10) })).sort((a, b) => (a.path < b.path ? -1 : 1)) };
}

const cache = new Map<string, string>();

/** The picture itself, as a data address. It is fetched with the account's own key, so there is no link anyone else could open. */
export async function loadPhoto(path: string): Promise<string | null> {
  const hit = cache.get(path);
  if (hit) return hit;
  const r = await storage(`/authenticated/photos/${path}`, { method: 'GET' });
  if (!r.ok) return null;
  const blob = await r.data.blob();
  const url = await new Promise<string>((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result as string); f.onerror = () => no(f.error); f.readAsDataURL(blob); });
  cache.set(path, url);
  return url;
}

/** Makes a picture small before it leaves the device. Drawing it again also drops the location and camera details stored in the file. */
export async function shrink(file: Blob): Promise<Blob | null> {
  let img: ImageBitmap;
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { return null; }
  for (const [side, q] of [[1280, .82], [1100, .75], [900, .7], [700, .65]]) {
    const k = Math.min(1, side / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    const x = c.getContext('2d')!;
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/jpeg', q));
    if (out && out.size <= MAX_BYTES) return out;
  }
  return null;
}

export async function addPhoto(group: string, date: string, file: File): Promise<Result> {
  // The database refuses it too (supabase/021).
  if (!hasAgreed('photos18')) return { ok: false, offline: false, error: 'Progress photos are for adults only.' };
  const id = auth.get().id;
  const small = await shrink(file);
  if (!small) return { ok: false, offline: false, error: 'That file couldn’t be read as a picture. Choose a JPG or PNG.' };
  const all = await countPhotos();
  if (all.ok && all.data >= MAX_PHOTOS) return { ok: false, offline: false, error: `You have ${MAX_PHOTOS} photos, the most one account can keep. Delete one to add another.` };
  const tail = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const r = await storage(`/photos/${id}/${group}/${date}-${tail}.jpg`, { method: 'POST', type: 'image/jpeg', body: small });
  return r.ok ? { ok: true, data: null } : r;
}

async function remove(paths: string[]): Promise<Result> {
  const r = await storage('/photos', { method: 'DELETE', type: 'application/json', body: JSON.stringify({ prefixes: paths }) });
  if (!r.ok) return r;
  paths.forEach(p => cache.delete(p));
  return { ok: true, data: null };
}
export const deletePhoto = (path: string) => remove([path]);

async function allPaths(): Promise<Result<string[]>> {
  const id = auth.get().id!;
  const top = await names(id);
  if (!top.ok) return top;
  const out: string[] = [];
  for (const folder of top.data.filter(f => !f.id)) {
    const r = await names(`${id}/${folder.name}`);
    if (!r.ok) return r;
    out.push(...r.data.filter(f => f.id).map(f => `${id}/${folder.name}/${f.name}`));
  }
  return { ok: true, data: out };
}
async function countPhotos(): Promise<Result<number>> {
  const r = await allPaths();
  return r.ok ? { ok: true, data: r.data.length } : r;
}
/** Removes every picture this account has. Used by "Clear all data" and before the account is deleted. */
export async function deleteAllPhotos(): Promise<Result> {
  const r = await allPaths();
  if (!r.ok) return r;
  return r.data.length ? remove(r.data) : { ok: true, data: null };
}
