import { createStore, readJSON, writeJSON } from '../engine/tiny';

// Accounts on Supabase, called over plain HTTPS. The publishable key is safe to ship:
// the database is protected by row-level security, and every account's sign-ins are logged on the server.
export const API = 'https://bucbkcqgsazuvujamvga.supabase.co';
export const KEY = 'sb_publishable_NkVIKi-ITHr3LbM61byd1w_idOFBYas';
const SESSION_KEY = 'calicoach-session-v1';

/** Version of the Terms and Privacy Policy that a new account agrees to, shown as their date: the day they go live. Change it together with the text in Legal.tsx. */
export const LEGAL_VERSION = '2027-01-02';

interface Tokens { access_token: string; refresh_token: string; expires_at: number; email: string | null; recovery?: boolean }
export interface Auth { status: 'boot' | 'out' | 'in'; id: string | null; email: string | null; recovery: boolean; notice: string }

const userId = (t: Tokens | null): string | null => {
  try { return t ? JSON.parse(atob(t.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || null : null; } catch { return null; }
};
const tokens = () => readJSON<Tokens | null>(SESSION_KEY, null);
export const auth = createStore<Auth>({ status: 'boot', id: null, email: null, recovery: false, notice: '' });

export type Result<T = unknown> = { ok: true; data: T } | { ok: false; error: string; offline: boolean };

/** Turns any server or network failure into a short, friendly sentence. Raw error text never reaches the screen. */
function friendly(status: number, body: Record<string, unknown>): string {
  const raw = `${body.error_code || ''} ${body.code || ''} ${body.msg || ''} ${body.message || ''} ${body.error_description || ''}`.toLowerCase();
  if (/not authorized|email_address_not_authorized|error sending/.test(raw)) return 'We couldn’t send a confirmation email to that address. Nothing was created. Try again later, or carry on as a guest.';
  if (/invalid login|invalid_credentials/.test(raw)) return 'That email and password don’t match.';
  if (/database error|unexpected_failure/.test(raw)) return 'We couldn’t create your account just now. Try again in a moment, or carry on as a guest.';
  if (/already registered|user_already_exists/.test(raw)) return 'That email already has an account. Sign in instead.';
  if (/weak_password|at least/.test(raw)) return 'Choose a longer password (at least 8 characters).';
  if (/same_password/.test(raw)) return 'Choose a password you haven’t used here before.';
  if (status === 429 || /rate limit/.test(raw)) return 'Too many tries. Wait a minute, then try again.';
  if (/not confirmed/.test(raw)) return 'Confirm your email first. Check your inbox for the link.';
  return 'Something went wrong on our side. Try again.';
}

const TIMEOUT_MS = 15000;

async function call<T>(path: string, init: { method?: string; body?: unknown; token?: string | null; prefer?: string } = {}): Promise<Result<T>> {
  if (!navigator.onLine) return { ok: false, offline: true, error: 'You’re offline. Check your connection, then try again.' };
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API + path, {
      signal: stop.signal,
      method: init.method || 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json', ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}), ...(init.prefer ? { Prefer: init.prefer } : {}) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    const text = await res.text();
    let body: unknown = null;
    try { body = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
    if (res.ok) return { ok: true, data: body as T };
    return { ok: false, offline: false, error: friendly(res.status, (body && typeof body === 'object' ? body : {}) as Record<string, unknown>) };
  } catch {
    return { ok: false, offline: true, error: stop.signal.aborted ? 'The connection is too slow right now. Try again in a moment.' : 'Can’t reach the server. Check your connection, then try again.' };
  } finally {
    clearTimeout(timer);
  }
}

function store(t: { access_token: string; refresh_token: string; expires_at?: number; expires_in?: number; user?: { email?: string } }, recovery = !!tokens()?.recovery) {
  const tok: Tokens = { access_token: t.access_token, refresh_token: t.refresh_token, expires_at: t.expires_at || Math.floor(Date.now() / 1000) + (t.expires_in || 3600), email: t.user?.email || tokens()?.email || null, recovery };
  writeJSON(SESSION_KEY, tok);
  auth.set({ status: 'in', id: userId(tok), email: tok.email, recovery, notice: '' });
}
function clear(notice = '') {
  writeJSON(SESSION_KEY, null);
  auth.set({ status: 'out', id: null, email: null, recovery: false, notice });
}

let refreshing: Promise<string | null> | null = null;
/** A valid access token, refreshed when it is about to expire. Null when signed out or offline. */
export function getToken(): Promise<string | null> {
  const t = tokens();
  if (!t) return Promise.resolve(null);
  if (t.expires_at - 60 > Date.now() / 1000) return Promise.resolve(t.access_token);
  refreshing ||= call<Parameters<typeof store>[0]>('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: t.refresh_token } }).then(r => {
    refreshing = null;
    if (r.ok) { store(r.data); return r.data.access_token; }
    if (!r.offline) clear('You were signed out. Sign in again to keep syncing.');
    return null;
  });
  return refreshing;
}

/** Runs once at startup: picks up a password-reset link, then restores the saved session. */
export function bootAuth() {
  const hash = new URLSearchParams(location.hash.replace(/^#\/?/, ''));
  if (hash.get('access_token') && hash.get('refresh_token')) {
    history.replaceState(null, '', location.pathname + location.search);
    // Only a password-reset link may open a session, and only as far as the "new password" screen, which names the account.
    // Anything else could be a link crafted to sign someone into a stranger's account, so it never signs in by itself.
    if (hash.get('type') === 'recovery') {
      writeJSON(SESSION_KEY, null);
      store({ access_token: hash.get('access_token')!, refresh_token: hash.get('refresh_token')!, expires_in: +(hash.get('expires_in') || 3600) }, true);
      void api<{ email?: string }>('/auth/v1/user', { method: 'GET' }).then(r => {
        if (r.ok && r.data.email) { writeJSON(SESSION_KEY, { ...tokens(), email: r.data.email }); auth.set({ ...auth.get(), email: r.data.email }); }
        else clear(r.ok || !r.offline ? 'That link has expired or was already used. Ask for a new one.' : 'We couldn’t check that link. Connect to the internet and open it again.');
      });
      return;
    }
    if (!tokens()) { clear('Your email is confirmed. Sign in to get started.'); return; }
  }
  if (hash.get('error_code')) {
    history.replaceState(null, '', location.pathname + location.search);
    clear('That link has expired or was already used. Ask for a new one.');
    return;
  }
  const t = tokens();
  if (!t || !userId(t)) { clear(); return; }
  auth.set({ status: 'in', id: userId(t), email: t.email, recovery: !!t.recovery, notice: '' });
}

/** A signed-in request to the auth or data API. */
export async function api<T>(path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<Result<T>> {
  const token = await getToken();
  if (!token) return { ok: false, offline: !!tokens(), error: tokens() ? 'Can’t reach the server. Check your connection, then try again.' : 'Sign in again to continue.' };
  return call<T>(path, { ...init, token });
}
export const rpc = <T,>(name: string) => api<T>(`/rest/v1/rpc/${name}`, { body: {} });

/** For the few calls that work without an account. */
export const publicRpc = (name: string, body: unknown) => call<null>(`/rest/v1/rpc/${name}`, { body });

const here = () => encodeURIComponent(location.origin + location.pathname);
const COMMON = /^(password|passw0rd|qwerty|letmein|welcome|iloveyou|admin|abc|goalrep|flexiq|12345678|11111111)[\d!.@#]*$/i;
/** Catches the passwords attackers try first. Returns a message, or null when the password is acceptable. */
export function weakPassword(pw: string, email: string): string | null {
  if (pw.length < 8) return 'Passwords have at least 8 characters.';
  const local = email.split('@')[0].toLowerCase();
  if (COMMON.test(pw) || new Set(pw).size < 4 || (local.length > 3 && pw.toLowerCase().includes(local))) return 'That password is too easy to guess. Try a few unrelated words.';
  return null;
}

export async function signIn(email: string, password: string): Promise<Result> {
  const r = await call<Parameters<typeof store>[0]>('/auth/v1/token?grant_type=password', { body: { email, password } });
  if (r.ok) store(r.data);
  return r;
}
export async function signUp(email: string, password: string): Promise<Result<{ confirm: boolean }>> {
  const r = await call<Partial<Parameters<typeof store>[0]>>('/auth/v1/signup?redirect_to=' + here(), { body: { email, password, data: { legal_version: LEGAL_VERSION, agreed_terms: true, agreed_health_data: true, agreed_at: new Date().toISOString() } } });
  if (!r.ok) return r;
  if (r.data.access_token && r.data.refresh_token) { store(r.data as Parameters<typeof store>[0]); return { ok: true, data: { confirm: false } }; }
  const again = await signIn(email, password);
  if (again.ok) return { ok: true, data: { confirm: false } };
  if (/confirm/i.test(again.error)) return { ok: true, data: { confirm: true } };
  return { ok: false, offline: again.offline, error: again.offline ? again.error : 'That email already has an account. Sign in instead.' };
}
export async function signOut() {
  const t = tokens();
  clear();
  if (t) await call('/auth/v1/logout', { token: t.access_token, body: {} });
}
export const sendReset = (email: string) =>
  call('/auth/v1/recover?redirect_to=' + here(), { body: { email } });
export async function setPassword(password: string): Promise<Result> {
  const r = await api('/auth/v1/user', { method: 'PUT', body: { password } });
  if (r.ok) { writeJSON(SESSION_KEY, { ...tokens(), recovery: false }); auth.set({ ...auth.get(), recovery: false }); }
  return r;
}
/** Deletes the account and every row that belongs to it, then signs out. */
export async function deleteAccount(): Promise<Result> {
  const r = await rpc('delete_account');
  if (r.ok) clear();
  return r;
}
