import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js';
import { useStore, onLocalChange, normalize } from '../engine/store';
import { create } from 'zustand';

// Accounts and sync. One row per user in `user_state`, protected by row-level security
// so each person can only read and write their own row. Until the Supabase project is
// set up (VITE_SUPABASE_URL and VITE_SUPABASE_KEY at build time), the app works on the device only.

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_KEY as string | undefined;
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;

type Status = 'off' | 'signed-out' | 'syncing' | 'synced' | 'error';
export const useCloud = create<{ status: Status; email: string | null; msg: string }>(() => ({ status: supabase ? 'signed-out' : 'off', email: null, msg: '' }));

let session: Session | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

async function pull() {
  if (!supabase || !session) return;
  useCloud.setState({ status: 'syncing' });
  const { data, error } = await supabase.from('user_state').select('data, updated_at').eq('user_id', session.user.id).maybeSingle();
  if (error) { useCloud.setState({ status: 'error', msg: error.message }); return; }
  const local = useStore.getState().S;
  const remote = data?.data ? normalize(data.data) : null;
  // Newest save wins, the same rule the original app uses.
  if (remote && (remote.updatedAt || 0) > (local.updatedAt || 0)) useStore.getState().replace(remote);
  else await push();
  useCloud.setState({ status: 'synced' });
}

async function push() {
  if (!supabase || !session) return;
  const s = useStore.getState().S;
  const { error } = await supabase.from('user_state').upsert({ user_id: session.user.id, data: s, updated_at: new Date().toISOString() });
  useCloud.setState(error ? { status: 'error', msg: error.message } : { status: 'synced' });
}

export function initCloud() {
  if (!supabase) return;
  supabase.auth.getSession().then(({ data }) => { session = data.session; useCloud.setState({ email: session?.user.email ?? null, status: session ? 'syncing' : 'signed-out' }); if (session) pull(); });
  supabase.auth.onAuthStateChange((_e, s) => { session = s; useCloud.setState({ email: s?.user.email ?? null, status: s ? 'syncing' : 'signed-out' }); if (s) pull(); });
  onLocalChange(() => { if (!session) return; if (timer) clearTimeout(timer); useCloud.setState({ status: 'syncing' }); timer = setTimeout(push, 1500); });
}

export async function signInWithEmail(email: string) {
  if (!supabase) return { error: 'Accounts are not switched on yet.' };
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
  return { error: error?.message };
}
export async function signOut() { await supabase?.auth.signOut(); }
