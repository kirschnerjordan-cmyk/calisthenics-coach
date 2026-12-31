import { WAIVERS, agreed, remember, type Waiver } from '../engine/waivers';
import { api, auth, type Result } from './auth';

// Saves and reads the confirmations (supabase/021). The database adds who agreed and when.
const table = '/rest/v1/confirmations';

/** Looks up what the account agreed to before, on any device. An answer also proves that the table is there, which switches progress photos on. */
export async function loadAgreed(): Promise<void> {
  const id = auth.get().id;
  if (!id) return;
  const r = await api<{ kind: Waiver; version: string }[]>(`${table}?select=kind,version`, { method: 'GET' });
  if (!r.ok || !Array.isArray(r.data)) { remember(id, {}, { checked: true }); return; }
  const now = r.data.filter(x => WAIVERS[x.kind]?.version === x.version);
  remember(id, Object.fromEntries(now.map(x => [x.kind, x.version])), { checked: true, photos: true });
}

/** Saves one answer. For a guest it is only kept in memory. */
export async function agree(kind: Waiver): Promise<Result> {
  const who = agreed.get().who, version = WAIVERS[kind].version;
  if (who) {
    const r = await api(`${table}?on_conflict=user_id,kind,version`, { prefer: 'resolution=ignore-duplicates,return=minimal', body: { kind, version } });
    if (!r.ok) return r;
  }
  remember(who, { [kind]: version });
  return { ok: true, data: null };
}
