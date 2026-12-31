import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { State } from '../engine/types';

// Two (or three) devices with their own storage, one account and one cloud row. Each device runs the real store and sync code.
interface Cloud { row: { data: any; updated_at: string } | null; beforePush?: () => void; loseAnswer?: boolean; pushes: number }
let cloud: Cloud;
const storage = () => {
  const m = new Map<string, string>();
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } };
};
const answer = async (path: string, init: { method?: string; body?: any } = {}) => {
  const copy = (x: unknown) => JSON.parse(JSON.stringify(x));
  if (init.method === 'GET') return { ok: true, data: cloud.row ? [copy(cloud.row)] : [] };
  cloud.pushes++;
  const hook = cloud.beforePush; cloud.beforePush = undefined; hook?.();
  const wants = /updated_at=eq\.([^&]+)/.exec(path)?.[1];
  const lands = init.method === 'PATCH' ? cloud.row?.updated_at === decodeURIComponent(wants!) : !cloud.row;
  if (lands) cloud.row = copy({ data: init.body.data, updated_at: init.body.updated_at });
  if (cloud.loseAnswer) { cloud.loseAnswer = false; return { ok: false, offline: true, error: '' }; }
  return { ok: true, data: lands ? [{ user_id: 'u' }] : [] };
};

async function device(disk = storage()) {
  const net = { onLine: true };
  const here = () => { vi.stubGlobal('localStorage', disk); vi.stubGlobal('navigator', net); };
  here(); vi.resetModules();
  vi.doMock('./auth', async () => { const { createStore } = await import('../engine/tiny'); return { api: answer, auth: createStore({ id: 'u' }) }; });
  const store = await import('../engine/store'), sync = await import('./sync'), toasts = (await import('../ui/toast')).toasts;
  store.openStore('u');
  return {
    disk, net, toasts, store,
    forget: () => { here(); store.wipeAccount('u'); sync.forgetSync('u'); },
    S: () => store.data.get().S,
    edit: (f: (s: State) => void) => { here(); vi.setSystemTime(Date.now() + 1000); store.update(f); },
    sync: async () => { here(); await sync.syncNow(); await vi.advanceTimersByTimeAsync(0); return sync.sync.get().state; },
  };
}
const log = (id: string, date = '2026-12-20') => ({ id, date, title: id, entries: [{ exId: 'pushup', sets: [{ done: true, reps: 8 }] }] });
const names = (s: State) => s.logs.map(l => l.id).sort();

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-28T10:00:00Z')); cloud = { row: null, pushes: 0 }; });

async function pair(first: (s: State) => void = () => {}) {
  const a = await device(); a.edit(s => { s.setupDone = true; first(s); }); expect(await a.sync()).toBe('saved');
  const b = await device(); expect(await b.sync()).toBe('saved');
  return [a, b] as const;
}

describe('two devices on one account', () => {
  it('keeps both workouts when one of them was offline, on both devices', async () => {
    const [a, b] = await pair();
    b.net.onLine = false; b.edit(s => { s.logs.push(log('from-b')); }); expect(await b.sync()).toBe('offline');
    a.edit(s => { s.logs.push(log('from-a')); }); await a.sync();
    b.net.onLine = true; expect(await b.sync()).toBe('saved'); await a.sync();
    for (const d of [a, b]) expect(names(d.S())).toEqual(['from-a', 'from-b']);
    expect(cloud.row!.data.logs).toHaveLength(2);
    const said = b.toasts.get().map(t => t.msg).join(' '); expect(said).toContain('put together'); expect(said).not.toContain('most recent');
  });
  it('a delete on one device and an edit on the other both hold', async () => {
    const [a, b] = await pair(s => { s.logs = [log('old'), log('keep')]; s.weights = [{ id: 'w', date: '2026-12-20', title: 'Push', entries: [{ id: 'e', name: 'Bench', sets: [{ reps: 5, kg: 50 }] }] }]; });
    a.edit(s => { s.logs = s.logs.filter(l => l.id !== 'old'); }); await a.sync();
    b.edit(s => { s.logs.find(l => l.id === 'old')!.title = 'renamed'; s.weights[0].title = 'Pull'; }); await b.sync(); await a.sync();
    for (const d of [a, b]) { expect(names(d.S())).toEqual(['keep']); expect(d.S().weights[0].title).toBe('Pull'); }
  });
  it('reads, joins and tries again when the row changes between reading and writing', async () => {
    const [a, b] = await pair();
    b.edit(s => { s.logs.push(log('from-b')); }); a.edit(s => { s.logs.push(log('from-a')); });
    const theirs = JSON.parse(JSON.stringify(b.S()));
    cloud.beforePush = () => { cloud.row = { data: theirs, updated_at: new Date(theirs.updatedAt).toISOString() }; };
    expect(await a.sync()).toBe('saved'); await b.sync();
    for (const d of [a, b]) expect(names(d.S())).toEqual(['from-a', 'from-b']);
  });
  it('two first saves of a new account do not overwrite each other', async () => {
    const a = await device(), b = await device();
    a.edit(s => { s.logs.push(log('from-a')); }); b.edit(s => { s.logs.push(log('from-b')); });
    const theirs = JSON.parse(JSON.stringify(b.S())); cloud.beforePush = () => { cloud.row = { data: theirs, updated_at: new Date(theirs.updatedAt).toISOString() }; };
    await a.sync(); expect(names(cloud.row!.data)).toEqual(['from-a', 'from-b']);
  });
  it('an upload whose answer was lost is not counted twice', async () => {
    const [a] = await pair();
    const once = (n: number) => ({ date: '2026-12-20', id: 'neck', sec: 30, sets: n });
    a.edit(s => { s.stretchLog.push(once(1)); }); cloud.loseAnswer = true; expect(await a.sync()).toBe('offline');
    const back = await device(a.disk); back.edit(s => { s.logs.push(log('later')); }); expect(await back.sync()).toBe('saved');
    expect(back.S().stretchLog).toHaveLength(1); expect(cloud.row!.data.stretchLog).toHaveLength(1);
  });
  it('a device from before this change, with no last synced copy, loses nothing', async () => {
    const [a, b] = await pair(s => { s.logs = [log('shared')]; });
    b.disk.removeItem('calicoach-synced-u'); const old = await device(b.disk);
    a.edit(s => { s.logs.push(log('from-a')); }); await a.sync(); old.edit(s => { s.logs.push(log('from-b')); }); await old.sync();
    expect(names(old.S())).toEqual(['from-a', 'from-b', 'shared']);
  });
  it('forgets the last synced copy, and makes room by dropping it when the device is full', async () => {
    const [a] = await pair(); const kept = () => [...a.disk.m.keys()].filter(k => /synced|sent|base/.test(k));
    expect(kept()).toContain('calicoach-synced-u');
    const set = a.disk.setItem; let full = true;
    a.disk.setItem = (k, v) => { if (full && k === 'calicoach-user-u' && a.disk.m.has('calicoach-synced-u')) throw new Error('full'); set(k, v); };
    a.edit(s => { s.logs.push(log('x')); }); expect(a.toasts.get()).toEqual([]); expect(a.disk.m.get('calicoach-user-u')).toContain('"x"'); expect(kept()).not.toContain('calicoach-synced-u');
    full = false; await a.sync(); expect(kept()).toContain('calicoach-synced-u');
    a.forget(); expect(kept()).toEqual([]);
  });
});
