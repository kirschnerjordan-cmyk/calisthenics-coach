import { api, auth } from './auth';
import { data, onLocalChange, replace } from '../engine/store';
import { createStore, readJSON, writeJSON } from '../engine/tiny';
import { toast } from '../ui/toast';
import type { State } from '../engine/types';

// Local first: every change is saved on the device at once, then pushed to the account's single row.
// Offline changes wait and go up on reconnect. When two devices changed things, the most recent edit wins and the user is told.

export type SyncState = 'local' | 'syncing' | 'saved' | 'offline' | 'error';
/** `ready` turns true once the first sync attempt for the signed-in account has finished. */
export const sync = createStore<{ state: SyncState; ready: boolean; fresh: boolean }>({ state: 'local', ready: false, fresh: false });

/** The largest save the cloud accepts: many years of training. The database has its own hard limit above this. */
export const MAX_SAVE = 2_000_000;
let warnedBig = false;

const baseKey = (id: string) => `calicoach-base-${id}`;
let busy = false, again = false, timer: ReturnType<typeof setTimeout> | undefined;

export async function syncNow(): Promise<void> {
  const id = auth.get().id;
  if (!id || data.get().who !== id) return;
  if (busy) { again = true; return; }
  const done = (state: SyncState, fresh = false) => { busy = false; sync.set(s => ({ state, ready: true, fresh: s.ready ? s.fresh : fresh })); if (again) { again = false; void syncNow(); } };
  busy = true;
  sync.set(s => ({ ...s, state: 'syncing' }));
  if (!navigator.onLine) return done('offline');

  const pull = await api<{ data: State }[]>(`/rest/v1/user_state?user_id=eq.${id}&select=data`, { method: 'GET' });
  if (auth.get().id !== id) { busy = false; return; }
  if (!pull.ok) return done(pull.offline ? 'offline' : 'error');
  const remote = pull.data[0]?.data || null;
  let local = data.get().S;
  const base = readJSON<number>(baseKey(id), 0);
  const dirty = local.updatedAt > 0 && local.updatedAt !== base;

  if (remote && (remote.updatedAt || 0) !== base) {
    // The cloud copy changed on another device since this one last synced.
    if (dirty) toast('This device and another one both had changes. The most recent edit was kept.');
    if (!dirty || (remote.updatedAt || 0) >= local.updatedAt) {
      replace(remote, true);
      writeJSON(baseKey(id), remote.updatedAt || 0);
      return done('saved');
    }
  }
  if (!dirty) return done('saved', !remote);
  if (new Blob([JSON.stringify(local)]).size > MAX_SAVE) {
    if (!warnedBig) toast('Your data is too large to sync. It is still saved on this device. Export a copy from Profile, then delete old entries.', { error: true });
    warnedBig = true;
    return done('error');
  }
  const push = await api('/rest/v1/user_state', { prefer: 'resolution=merge-duplicates', body: { user_id: id, data: local, updated_at: new Date(local.updatedAt).toISOString() } });
  // Someone else signed in while this was being sent: what it says now is not about their data.
  if (auth.get().id !== id) { if (push.ok) writeJSON(baseKey(id), local.updatedAt); return; }
  if (!push.ok) return done(push.offline ? 'offline' : 'error');
  writeJSON(baseKey(id), local.updatedAt);
  local = data.get().S;
  if (local.updatedAt !== readJSON<number>(baseKey(id), 0)) again = true;
  done('saved');
}

/** Pushes any waiting change right away. Used before signing out. */
export async function flushSync() { clearTimeout(timer); await syncNow(); }

/** Forgets the sync position for an account whose local copy was removed. */
export const forgetSync = (id: string) => writeJSON(baseKey(id), null);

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
  busy = false; again = false; clearTimeout(timer);
  sync.set({ state: signedIn ? 'syncing' : 'local', ready: !signedIn, fresh: false });
  if (signedIn) void syncNow();
}
