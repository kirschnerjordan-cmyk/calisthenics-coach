import { useEffect } from 'react';
import { createStore } from '../engine/tiny';
import { auth, rpc } from './auth';

/** The account id the server confirmed as admin. This only decides whether the tab shows; the server guards the numbers. */
const confirmed = createStore<string | null>(null);

/** True only once the server says the signed-in account is the admin. */
export function useIsAdmin(): boolean {
  const { id } = auth.use();
  const ok = confirmed.use();
  useEffect(() => {
    if (!id || confirmed.get() === id) return;
    void rpc<unknown>('admin_overview').then(r => { if (r.ok && r.data && auth.get().id === id) confirmed.set(id); });
  }, [id]);
  return !!id && ok === id;
}
