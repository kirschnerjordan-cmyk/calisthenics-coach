import { api, auth } from './auth';
import { data, normalize, onLocalChange, replace, syncedKey } from '../engine/store';
import { mergeStates } from '../engine/merge';
import { createStore, readJSON, writeJSON } from '../engine/tiny';
import { uid } from '../engine/dates';
import { toast } from '../ui/toast';
import type { State } from '../engine/types';

// Local first: every change is saved on the device at once, then pushed to the account's single row.
// Offline changes wait and go up on reconnect. The device keeps the last copy it shared with the cloud, so when two
// devices both changed things the changes are joined (engine/merge.ts). An upload only lands on the row that was read.

export type SyncState = 'local' | 'syncing' | 'saved' | 'offline' | 'error';
/** `ready` turns true once the first sync attempt for the signed-in account has finished. */
export const sync = createStore<{ state: SyncState; ready: boolean; fresh: boolean }>({ state: 'local', ready: false, fresh: false });

/** The largest save the app sends: more than ten years of training every day. The database has its own hard limit just above this (supabase/020, 2.5 MB). */
export const MAX_SAVE = 2_400_000;
/** Bytes of a save as the database counts them. It writes a space after every comma and colon. */
export function cloudSize(x: unknown): number {
  const text = JSON.stringify(x), bytes = new Blob([text]).size;
  // At most half of a save is separators, so small ones need no exact count.
  return bytes * 1.5 < MAX_SAVE ? bytes : bytes + (text.replace(/"(?:[^"\\]|\\.)*"/g, '').match(/[,:]/g)?.length || 0);
}
let warnedBig = false;

/** The time stamp of the last synced copy. */
const baseKey = (id: string) => `calicoach-base-${id}`;
/** The mark of an upload whose answer has not come back yet. */
const sentKey = (id: string) => `calicoach-sent-${id}`;
let busy = false, again = false, timer: ReturnType<typeof setTimeout> | undefined;
/** Goes up when the open account changes, so a sync that was still waiting for an answer stops there. */
let run = 0;

/** The last synced copy. It is read from the device once: another tab may move the stored one on without this tab having its changes. */
let base: { id: string; at: number; S: State | null } | null = null;
function readBase(id: string) {
  if (base?.id === id) return base;
  const at = readJSON<number>(baseKey(id), 0), kept = readJSON<{ at: number; S: unknown } | null>(syncedKey(id), null);
  return (base = { id, at, S: kept && kept.at === at ? normalize(kept.S, false) : null });
}
function setBase(id: string, at: number, S: State) {
  base = { id, at, S };
  writeJSON(sentKey(id), null);
  // Without room for the copy the next join can't tell a deletion from an addition, so it keeps both. Nothing is lost.
  if (!writeJSON(syncedKey(id), { at, S })) writeJSON(syncedKey(id), null);
  writeJSON(baseKey(id), at);
}

interface Row { data: State; updated_at: string }
const table = '/rest/v1/user_state';
const MAX_TRIES = 6;

export async function syncNow(): Promise<void> {
  const id = auth.get().id;
  if (!id || data.get().who !== id) return;
  if (busy) { again = true; return; }
  const mine = run, gone = () => mine !== run || auth.get().id !== id || data.get().who !== id;
  const done = (state: SyncState, fresh = false) => { busy = false; sync.set(s => ({ state, ready: true, fresh: s.ready ? s.fresh : fresh })); if (again) { again = false; void syncNow(); } };
  busy = true;
  sync.set(s => ({ ...s, state: 'syncing' }));
  if (!navigator.onLine) return done('offline');

  let told = false;
  for (let tries = 0; tries < MAX_TRIES; tries++) {
    const pull = await api<Row[]>(`${table}?user_id=eq.${id}&select=data,updated_at`, { method: 'GET' });
    if (gone()) { if (mine === run) busy = false; return; }
    if (!pull.ok) return done(pull.offline ? 'offline' : 'error');
    const row = pull.data[0], remote = row?.data || null, at = remote?.updatedAt || 0;

    // An upload whose answer got lost did arrive: what is in the cloud is this device's own copy.
    const sent = readJSON<{ rev: string; at: number } | null>(sentKey(id), null);
    if (remote && sent && remote.rev === sent.rev && at === sent.at) setBase(id, at, normalize(remote, false));

    const last = readBase(id), local = data.get().S, dirty = local.updatedAt > 0 && local.updatedAt !== last.at;
    if (remote && at !== last.at) {
      // The cloud copy changed on another device since this one last synced.
      const theirs = normalize(remote, false);
      if (!dirty) { replace(remote, true); setBase(id, at, data.get().S); return done('saved'); }
      replace(mergeStates(last.S, local, theirs), true);
      setBase(id, at, theirs);
      if (!told) toast('This device and another one both had changes. They were put together.');
      told = true;
    } else if (!dirty) return done('saved', !remote);

    const next = data.get().S;
    if (cloudSize(next) > MAX_SAVE) {
      if (!warnedBig) toast('Your data is too large to sync. It is still saved on this device. Export a copy from Profile, then delete old entries.', { error: true });
      warnedBig = true;
      return done('error');
    }
    const rev = uid() + uid(), body = { data: { ...next, rev }, updated_at: new Date(next.updatedAt).toISOString() };
    writeJSON(sentKey(id), { rev, at: next.updatedAt });
    // The row is only written when it is still the one that was read. Otherwise nothing comes back, and it is read again.
    const push = row
      ? await api<{ user_id: string }[]>(`${table}?user_id=eq.${id}&updated_at=eq.${encodeURIComponent(row.updated_at)}&select=user_id`, { method: 'PATCH', prefer: 'return=representation', body })
      : await api<{ user_id: string }[]>(`${table}?on_conflict=user_id&select=user_id`, { prefer: 'resolution=ignore-duplicates,return=representation', body: { user_id: id, ...body } });
    if (gone()) { if (mine === run) busy = false; return; }
    if (!push.ok) return done(push.offline ? 'offline' : 'error');
    if (push.data?.length) {
      setBase(id, next.updatedAt, next);
      if (data.get().S.updatedAt !== next.updatedAt) again = true;
      return done('saved');
    }
    writeJSON(sentKey(id), null);
  }
  done('error'); // other devices kept writing; the next retry carries on from here
}

/** Pushes any waiting change right away. Used before signing out. */
export async function flushSync() { clearTimeout(timer); await syncNow(); }

/** Forgets the sync position for an account whose local copy was removed. */
export function forgetSync(id: string) {
  for (const k of [baseKey(id), sentKey(id), syncedKey(id)]) writeJSON(k, null);
  if (base?.id === id) base = null;
}

export function initSync() {
  onLocalChange(() => {
    if (!auth.get().id) return;
    sync.set(s => ({ ...s, state: navigator.onLine ? 'syncing' : 'offline' }));
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), 1200);
  });
  const retry = () => { if (auth.get().id && document.visibilityState === 'visible') void syncNow(); };
  window.addEventListener('online', retry);
  window.addEventListener('offline', () => { if (auth.get().id) sync.set(s => ({ ...s, state: 'offline' })); });
  document.addEventListener('visibilitychange', retry);
  setInterval(() => { const st = sync.get().state; if (st === 'offline' || st === 'error') retry(); }, 30000);
}

/** Call when the open account changes (sign in, sign out). */
export function resetSync(signedIn: boolean) {
  run++; base = null; busy = false; again = false; clearTimeout(timer);
  sync.set({ state: signedIn ? 'syncing' : 'local', ready: !signedIn, fresh: false });
  if (signedIn) void syncNow();
}
