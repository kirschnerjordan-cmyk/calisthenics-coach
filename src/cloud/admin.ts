import { useEffect } from 'react';
import { createStore } from '../engine/tiny';
import { auth, rpc } from './auth';

/** The account id the server confirmed as admin. This only decides whether the tab shows; the server guards the numbers. */
const confirmed = createStore<string | null>(null);
/** The account the server has already said no for, so it is asked once and not again on every screen. */
let refused: string | null = null;

/** True only once the server says the signed-in account is the admin. */
export function useIsAdmin(): boolean {
  const { id } = auth.use();
  const ok = confirmed.use();
  useEffect(() => {
    if (!id || confirmed.get() === id || refused === id) return;
    void rpc<unknown>('admin_overview').then(r => { if (!r.ok || auth.get().id !== id) return; if (r.data) confirmed.set(id); else refused = id; });
  }, [id]);
  return !!id && ok === id;
}
