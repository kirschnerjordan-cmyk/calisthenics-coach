import { useRef, useState, type ChangeEvent } from 'react';
import { data, gymDraftKey, replace, resetAll, prefs, restore, setGuest, setPrefs, update, useS, wipeAccount } from '../engine/store';
import { pathSkills } from '../engine/training';
import { parseImport } from '../engine/validate';
import { downloadState } from '../engine/export';
import { LegalLinks } from './Legal';
import { createStore, readJSON } from '../engine/tiny';
import { fmtShort } from '../engine/dates';
import { auth, deleteAccount, signOut } from '../cloud/auth';
import { deleteAllPhotos } from '../cloud/photos';
import { flushSync, forgetSync, sync } from '../cloud/sync';
import { toast } from '../ui/toast';
import { Btn, Field, Header, Icon, Seg, Sheet, Toggle, dayList, go } from '../ui/kit';
import { AbilityForm, AboutForm, GoalsForm, ScheduleForm, goalName, runningOn } from './forms';
import { fmtH, fmtW } from '../engine/units';
import type { Settings, Units } from '../engine/types';
import { cleanVolume, setDoneSound } from '../ui/sound';
import { clearGymDraft } from './Weights';

interface InstallEvent extends Event { prompt: () => Promise<void> }
/** The browser's install offer, kept until the person asks for it. */
export const installOffer = createStore<InstallEvent | null>(null);


function Row({ title, value, onClick }: { title: string; value: string; onClick: () => void }) {
  return <li><button type="button" onClick={onClick}><span className="grow"><b>{title}</b><span className="small muted">{value}</span></span><Icon n="chev" /></button></li>;
}

function DeleteAccount({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async () => {
    const id = auth.get().id!;
    setBusy(true);
    // The pictures go first: once the account is gone, nothing could reach them.
    const gone = await deleteAllPhotos();
    if (!gone.ok) { setErr(gone.error); setBusy(false); return; }
    const r = await deleteAccount();
    if (r.ok) { wipeAccount(id); forgetSync(id); toast('Your account and its data were deleted.'); }
    else { setErr(r.error); setBusy(false); }
  };
  return (
    <Sheet open onClose={onClose} title="Delete your account?">
      <p className="muted">This removes your account and everything saved with it, on this device and in the cloud. It can’t be undone.</p>
      <Field label="Type DELETE to confirm" error={err}>{(id, d) => <input id={id} aria-describedby={d} className="inp" autoCapitalize="characters" autoComplete="off" value={text} onChange={e => setText(e.target.value)} />}</Field>
      <div className="actions col">
        <Btn kind="danger" block disabled={text.trim() !== 'DELETE' || busy} onClick={() => void run()}>{busy ? 'Deleting…' : err ? 'Try again' : 'Delete my account'}</Btn>
        <Btn kind="ghost" block onClick={onClose}>Keep my account</Btn>
      </div>
    </Sheet>
  );
}

/** iPhones and iPads mute a web page's sounds while the ring/silent switch is on silent, whatever the volume says. */
const APPLE_TOUCH = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

export default function Profile() {
  const S = useS();
  const { email, id } = auth.use();
  const { noCount } = prefs.use();
  const offer = installOffer.use();
  const [sheet, setSheet] = useState<'about' | 'level' | 'goals' | 'schedule' | 'clear' | 'delete' | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const close = () => setSheet(null);
  const set = (patch: Partial<Settings>) => update(s => { Object.assign(s.settings, patch); });
  const paths = pathSkills(S), u = S.settings.units;
  const setUnit = (patch: Partial<Units>) => set({ units: { ...u, ...patch } });

  const exportData = () => downloadState(S);
  /** Signs out and, once everything is safely in the cloud, removes this account's copy so the next person on the device can't see it. */
  const leave = async () => {
    await flushSync();
    // A workout in progress, or a gym session with sets already ticked or typed, is not in the cloud yet, so it counts as unsaved.
    const gym = readJSON<{ rows?: { sets?: { done?: boolean; reps?: string; kg?: string }[] }[] } | null>(gymDraftKey(id!), null);
    const gymOpen = Array.isArray(gym?.rows) && gym.rows.some(r => Array.isArray(r?.sets) && r.sets.some(x => x?.done || x?.reps || x?.kg));
    const safe = sync.get().state === 'saved' && !data.get().active && !gymOpen;
    await signOut();
    if (safe) { wipeAccount(id!); forgetSync(id!); }
    else toast('Signed out. Some of your data was not in the cloud yet, so a copy stays on this device until you sign in again.');
  };
  const importData = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    if (f.size > 5_000_000) { toast('That file is too large to be an export from this app.', { error: true }); return; }
    const res = parseImport(await f.text());
    if ('error' in res) { toast(res.error, { error: true }); return; }
    const prev = data.get().S;
    replace({ ...res.state, setupDone: true }, false);
    toast('Data imported.', { undo: () => restore(prev) });
  };

  return (
    <main className="screen">
      <Header title="Profile" sub="Your details, goals and settings." />
      <section className="card">
        <div className="row between wrap">
          <span className="grow"><b>{email || 'Guest'}</b><span className="small muted">{id ? 'Your data follows you to any device you sign in on.' : 'Nothing is saved as a guest. Data only saves once you create an account.'}</span></span>
          {id ? <Btn small onClick={() => void leave()}>Sign out</Btn> : <Btn small kind="pri" onClick={() => setGuest(false)}>Sign in</Btn>}
        </div>
      </section>

      <ul className="list">
        <Row title="About you" value={`${S.profile.name || 'No name yet'} · ${S.profile.weightKg ? fmtW(S.profile.weightKg, u) : 'Weight: Not set'}${S.profile.heightCm ? ` · ${fmtH(S.profile.heightCm, u)}` : ''}`} onClick={() => setSheet('about')} />
        <Row title="Where you are now" value={S.baseline ? `Checked ${fmtShort(S.baseline.date)}. Update it any time.` : 'Answer a few questions to set your starting steps'} onClick={() => setSheet('level')} />
        <Row title="Goals" value={`${paths.length ? paths.map(k => goalName(S, k)).join(', ') : 'No skills chosen yet'} · Running ${runningOn(S) ? 'on' : 'off'}`} onClick={() => setSheet('goals')} />
        <Row title="Schedule" value={`Bodyweight: ${dayList(S.calDays, 'none')} · Cardio: ${dayList(S.cardioDays, 'none')}`} onClick={() => setSheet('schedule')} />
      </ul>

      <section className="card">
        <h2>Settings</h2>
        <div className="row between line wrap"><span>Weight</span><Seg label="Weight unit" value={u.w} onChange={w => setUnit({ w })} options={[['kg', 'kg'], ['lb', 'lb']]} /></div>
        <div className="row between line wrap"><span>Height</span><Seg label="Height unit" value={u.h} onChange={h => setUnit({ h })} options={[['cm', 'cm'], ['ft', 'ft + in']]} /></div>
        <div className="row between line wrap"><span>Distance</span><Seg label="Distance unit" value={u.d} onChange={d => setUnit({ d })} options={[['km', 'km'], ['mi', 'miles']]} /></div>
        <div className="row between line wrap"><span>Theme</span><Seg label="Theme" value={S.settings.theme} onChange={theme => set({ theme })} options={[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]} /></div>
        <Toggle label="Sound" on={S.settings.sound} onChange={sound => set({ sound })} />
        {S.settings.sound && <div className="row between line volume">
          <label htmlFor="volume">Volume</label>
          {/* Every move of the slider plays the set-done ring at the new level, so the change can be heard. */}
          <input id="volume" type="range" min={0} max={100} step={5} value={cleanVolume(S.settings.volume)} aria-valuetext={`${cleanVolume(S.settings.volume)} percent`}
            onChange={e => { const volume = cleanVolume(+e.target.value); set({ volume }); setDoneSound(volume); }} />
          <output htmlFor="volume" className="num small muted">{cleanVolume(S.settings.volume)}%</output>
        </div>}
        {S.settings.sound && APPLE_TOUCH && <p className="small muted">On an iPhone or iPad the sounds follow the ring/silent switch. Set it to ring to hear them.</p>}
        <Toggle label="Vibration" on={S.settings.vibrate} onChange={vibrate => set({ vibrate })} />
        {!id && <Toggle label="Count this device (anonymous)" on={!noCount} onChange={on => setPrefs({ noCount: !on, told: true })} />}
      </section>

      <section className="card">
        <h2>Your data</h2>
        <div className="actions col">
          {offer
            ? <Btn block onClick={() => { void offer.prompt(); installOffer.set(null); }}>Install the app on this device</Btn>
            : <p className="small muted">To install, open your browser menu and choose “Add to Home Screen”.</p>}
          <Btn block onClick={exportData}>Export my data (JSON)</Btn>
          <Btn block onClick={() => file.current?.click()}>Import data (JSON)</Btn>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={e => void importData(e)} />
          <Btn block onClick={() => go('/setup')}>Run setup again</Btn>
          <Btn kind="danger" block onClick={() => setSheet('clear')}>Clear all data</Btn>
          {id && <Btn kind="danger" block onClick={() => setSheet('delete')}>Delete account</Btn>}
        </div>
        <details>
          <summary>What is stored, and where</summary>
          <p className="small muted">Your profile, schedule, workouts, cardio sessions, skill progress and weigh-ins are saved only when you have an account: in this browser, and in one private row of a Supabase database that only your account can read, so it follows you between devices. Progress photos you add are stored online in a private folder that only your account can open. What you log as a guest is not saved and is gone when you close or reload the app; only a random ID is sent, to count guest devices, and you can turn that off above. There are no ads and no third-party analytics or trackers. The <a href="#/privacy">privacy policy</a> has the details.</p>
        </details>
      </section>

      <LegalLinks />

      <Sheet open={sheet === 'about'} onClose={close} title="About you"><AboutForm submit="Save" onDone={close} /></Sheet>
      <Sheet open={sheet === 'level'} onClose={close} title="Where you are now"><AbilityForm submit="Save" onDone={close} /></Sheet>
      <Sheet open={sheet === 'goals'} onClose={close} title="Goals"><GoalsForm submit="Save" onDone={close} /></Sheet>
      <Sheet open={sheet === 'schedule'} onClose={close} title="Schedule"><ScheduleForm submit="Save" onDone={close} /></Sheet>
      <Sheet open={sheet === 'clear'} onClose={close} title="Clear all data?">
        <p className="muted">This removes every workout, cardio session, weigh-in, photo and setting{id ? ' from this device and your account' : ' from this device'}. It can’t be undone.</p>
        <div className="actions col">
          <Btn kind="danger" block onClick={async () => { if (id) { const gone = await deleteAllPhotos(); if (!gone.ok) { toast(gone.error, { error: true }); return; } } resetAll(); clearGymDraft(); close(); toast('All data cleared.'); }}>Clear everything</Btn>
          <Btn kind="ghost" block onClick={close}>Keep my data</Btn>
        </div>
      </Sheet>
      {sheet === 'delete' && <DeleteAccount onClose={close} />}
    </main>
  );
}
