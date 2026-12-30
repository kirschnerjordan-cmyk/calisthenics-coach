import { API, KEY, auth, getToken, type Result } from './auth';
import { cleanVideo } from './mp4';

// Progress photos and short videos live in two private storage buckets, one folder per account. The database lets an account reach only its own folder.
// Nothing about a photo is kept anywhere else: its path says what it belongs to and when it was taken.

/** The most pictures one account can keep. The database enforces the same number. */
export const MAX_PHOTOS = 60;
const MAX_BYTES = 400_000;
/** Videos are far bigger than photos and storage is limited, so they are short and few. The database enforces both. */
export const MAX_VIDEOS = 6;
export const MAX_VIDEO_BYTES = 10 * 1024 * 1024;
const VIDEO_TYPES: Record<string, string> = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };
const BUCKETS = ['photos', 'videos'] as const;
export const isVideo = (path: string) => /\.(mp4|mov|webm)$/.test(path);
const bucketOf = (path: string) => (isVideo(path) ? 'videos' : 'photos');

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

async function names(bucket: string, prefix: string): Promise<Result<{ name: string; id: string | null }[]>> {
  const r = await storage(`/list/${bucket}`, { method: 'POST', type: 'application/json', body: JSON.stringify({ prefix, limit: 100, offset: 0, sortBy: { column: 'name', order: 'asc' } }) });
  if (!r.ok) return r;
  try { return { ok: true, data: await r.data.json() }; } catch { return { ok: false, offline: false, error: 'Something went wrong with your photos. Try again.' }; }
}

/** One group's photos and videos, oldest first. */
export async function listPhotos(group: string): Promise<Result<Photo[]>> {
  const id = auth.get().id;
  const out: Photo[] = [];
  for (const bucket of BUCKETS) {
    const r = await names(bucket, `${id}/${group}`);
    if (!r.ok) return r;
    out.push(...r.data.filter(f => f.id && /^\d{4}-\d\d-\d\d-/.test(f.name)).map(f => ({ path: `${id}/${group}/${f.name}`, date: f.name.slice(0, 10) })));
  }
  return { ok: true, data: out.sort((a, b) => (a.path < b.path ? -1 : 1)) };
}

const cache = new Map<string, string>();

/** The picture or video itself, as an address that only works inside this page. It is fetched with the account's own key, so there is no link anyone else could open. */
export async function loadPhoto(path: string): Promise<string | null> {
  const hit = cache.get(path);
  if (hit) return hit;
  const r = await storage(`/authenticated/${bucketOf(path)}/${path}`, { method: 'GET' });
  if (!r.ok) return null;
  const blob = await r.data.blob();
  const url = isVideo(path) ? URL.createObjectURL(blob)
    : await new Promise<string>((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result as string); f.onerror = () => no(f.error); f.readAsDataURL(blob); });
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

const fail = (error: string): Result => ({ ok: false, offline: false, error });

/** Adds one photo or short video, whichever the file is. */
export async function addPhoto(group: string, date: string, file: File): Promise<Result> {
  const id = auth.get().id;
  const video = file.type.startsWith('video/');
  const ext = video ? VIDEO_TYPES[file.type] : 'jpg';
  if (!ext) return fail('That video format isn’t supported. Choose an MP4 or MOV.');
  if (video && file.size > MAX_VIDEO_BYTES) return fail('That video is over 10 MB. Trim it to a few seconds and try again.');
  const small = video ? await cleanVideo(file) : await shrink(file);
  if (!small) return fail(video ? 'That video couldn’t be read. Try another one.' : 'That file couldn’t be read as a picture. Choose a JPG or PNG.');
  const all = await allPaths();
  const max = video ? MAX_VIDEOS : MAX_PHOTOS;
  if (all.ok && all.data.filter(p => isVideo(p) === video).length >= max) return fail(`You have ${max} ${video ? 'videos' : 'photos'}, the most one account can keep. Delete one to add another.`);
  const tail = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const r = await storage(`/${video ? 'videos' : 'photos'}/${id}/${group}/${date}-${tail}.${ext}`, { method: 'POST', type: video ? file.type : 'image/jpeg', body: small });
  if (r.ok) return { ok: true, data: null };
  return video && !r.offline ? fail('The video couldn’t be saved. Video storage may be full for now. Photos still work.') : r;
}

async function remove(paths: string[]): Promise<Result> {
  for (const bucket of BUCKETS) {
    const mine = paths.filter(p => bucketOf(p) === bucket);
    if (!mine.length) continue;
    const r = await storage(`/${bucket}`, { method: 'DELETE', type: 'application/json', body: JSON.stringify({ prefixes: mine }) });
    if (!r.ok) return r;
    mine.forEach(p => cache.delete(p));
  }
  return { ok: true, data: null };
}
export const deletePhoto = (path: string) => remove([path]);

async function allPaths(): Promise<Result<string[]>> {
  const id = auth.get().id!;
  const out: string[] = [];
  for (const bucket of BUCKETS) {
    const top = await names(bucket, id);
    if (!top.ok) return top;
    for (const folder of top.data.filter(f => !f.id)) {
      const r = await names(bucket, `${id}/${folder.name}`);
      if (!r.ok) return r;
      out.push(...r.data.filter(f => f.id).map(f => `${id}/${folder.name}/${f.name}`));
    }
  }
  return { ok: true, data: out };
}
/** Removes every photo and video this account has. Used by "Clear all data" and before the account is deleted. */
export async function deleteAllPhotos(): Promise<Result> {
  const r = await allPaths();
  if (!r.ok) return r;
  return r.data.length ? remove(r.data) : { ok: true, data: null };
}
