import { useEffect } from 'react';
import { prefs } from '../engine/store';
import { readJSON, writeJSON } from '../engine/tiny';
import { todayStr } from '../engine/dates';
import { auth, publicRpc } from './auth';

// Counts guest devices. All that is sent is a random id made up by this browser. Nothing typed into the app goes with it.
const KEY = 'goalrep-device';
interface Device { id: string; day?: string }

/** Browsers can ask not to be counted, with Global Privacy Control or Do Not Track. */
const askedNotTo = () => (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true || navigator.doNotTrack === '1';

/** At most one visit a day is sent. Turning the count off removes the row on the server, retrying until it gets through. */
export function useGuestCount() {
  const { status } = auth.use();
  const { guest, terms, noCount } = prefs.use();
  useEffect(() => {
    if (status !== 'out') return;
    const d = readJSON<Device | null>(KEY, null);
    if (noCount || askedNotTo()) {
      if (d) void publicRpc('guest_forget', { device: d.id }).then(r => { if (r.ok) writeJSON(KEY, null); });
      return;
    }
    if (!guest || !terms || d?.day === todayStr() || !crypto.randomUUID) return;
    const id = d?.id || crypto.randomUUID();
    writeJSON(KEY, { id });
    // If the browser won't keep the id, sending it would count the same device again on every visit.
    if (readJSON<Device | null>(KEY, null)?.id !== id) return;
    void publicRpc('guest_ping', { device: id }).then(r => { if (r.ok) writeJSON(KEY, { id, day: todayStr() }); });
  }, [status, guest, terms, noCount]);
}
