import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { auth } from '../cloud/auth';
import { addPhoto, deletePhoto, listPhotos, loadPhoto, type Photo } from '../cloud/photos';
import { fmtShort, isDate, todayStr } from '../engine/dates';
import { WAIVERS, agreed, hasAgreed } from '../engine/waivers';
import { WaiverCard } from './Waiver';
import { toast } from './toast';
import { Btn, Field, Sheet } from './kit';

/** One picture, loaded with the account's own key. */
function Pic({ photo, alt }: { photo: Photo; alt: string }) {
  const [src, setSrc] = useState<string | null | undefined>();
  useEffect(() => {
    let on = true;
    setSrc(undefined);
    void loadPhoto(photo.path).then(u => { if (on) setSrc(u); });
    return () => { on = false; };
  }, [photo.path]);
  if (src) return <img src={src} alt={alt} />;
  return <span className="ph-wait small muted">{src === null ? 'Couldn’t load' : 'Loading…'}</span>;
}

function AddSheet({ group, onClose, onAdded }: { group: string; onClose: () => void; onAdded: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [day, setDay] = useState(todayStr());
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<{ file?: string; day?: string }>({});
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const bad = { file: file ? undefined : 'Choose a picture.', day: !isDate(day) || day > todayStr() ? 'Choose today or an earlier date.' : undefined };
    setErrs(bad);
    if (bad.file || bad.day) return;
    setBusy(true);
    const r = await addPhoto(group, day, file!);
    setBusy(false);
    if (!r.ok) { setErrs({ file: r.error }); return; }
    toast('Photo saved.');
    onAdded(); onClose();
  };
  return (
    <Sheet open onClose={onClose} title="Add a photo">
      <p className="small muted">Only your account can open it. It is stored online with your account until you delete it.</p>
      <form onSubmit={save} noValidate>
        <Field label="Picture" error={errs.file}>{(id, d) => <input id={id} aria-describedby={d} className="inp" type="file" accept="image/*" onChange={e => { setFile(e.target.files?.[0] || null); setErrs({}); }} />}</Field>
        <Field label="Date taken" error={errs.day}>{(id, d) => <input id={id} aria-describedby={d} className="inp" type="date" max={todayStr()} value={day} onChange={e => setDay(e.target.value)} />}</Field>
        <Btn kind="pri" block type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save photo'}</Btn>
      </form>
    </Sheet>
  );
}

function ViewSheet({ photo, onClose, onDeleted }: { photo: Photo; onClose: () => void; onDeleted: () => void }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const url = await loadPhoto(photo.path);
    if (!url) { toast('Couldn’t load that photo. Try again.', { error: true }); return; }
    const a = document.createElement('a');
    a.href = url; a.download = `flexiq-${photo.date}.jpg`; a.click();
  };
  const remove = async () => {
    setBusy(true);
    const r = await deletePhoto(photo.path);
    setBusy(false);
    if (!r.ok) { toast(r.error, { error: true }); return; }
    toast('Photo deleted.');
    onDeleted(); onClose();
  };
  return (
    <Sheet open onClose={onClose} title={fmtShort(photo.date)}>
      <div className="ph-big"><Pic photo={photo} alt={`Your photo from ${fmtShort(photo.date)}`} /></div>
      <div className="actions col">
        <Btn block onClick={() => void save()}>Save to this device</Btn>
        {sure
          ? <Btn kind="danger" block disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Yes, delete it for good'}</Btn>
          : <Btn kind="ghost" block onClick={() => setSure(true)}>Delete photo</Btn>}
      </div>
    </Sheet>
  );
}

/**
 * Every picture in one group, in order from where you started to where you are now.
 * For adults only: there is no way to add one before the person has confirmed that. The whole section stays hidden until the
 * database can save that answer, except for photos someone already has, which can always be looked at and deleted.
 */
export function Photos({ group, title, end = 'Now' }: { group: string; title: string; end?: string }) {
  const said = agreed.use(), open = said.photos, adult = hasAgreed('photos18', said);
  const [confirm, setConfirm] = useState(false);
  const signedIn = auth.use().status === 'in';
  const [list, setList] = useState<Photo[] | null>(null);
  const [err, setErr] = useState('');
  const [adding, setAdding] = useState(false);
  const [all, setAll] = useState(false);
  const [view, setView] = useState<Photo | null>(null);
  const load = useCallback(async () => {
    const r = await listPhotos(group);
    if (r.ok) { setList(r.data); setErr(''); } else setErr(r.error);
  }, [group]);
  useEffect(() => { setList(null); setErr(''); setAll(false); if (signedIn) void load(); }, [signedIn, load]);
  const slot = (p: Photo, label: string) => (
    <button type="button" className="ph" onClick={() => setView(p)} aria-label={`${label || 'Progress'}: photo from ${fmtShort(p.date)}`}>
      <Pic photo={p} alt="" />
      <span>{label && <b>{label}</b>}<span className="small muted">{fmtShort(p.date)}</span></span>
    </button>
  );
  if (!signedIn || (!open && !list?.length)) return null;
  return (<>
    <h2>{title}</h2>
    <section className="card">
      {err ? <><p className="muted small" role="alert">{err}</p><Btn small onClick={() => void load()}>Try again</Btn></>
        : !list ? <p className="muted small">Loading your photos…</p>
          : <>
            {!list.length && <p className="muted small">No photos yet.{adult ? ' Add one now as your starting point.' : ''}</p>}
            {list.length === 1 && open && adult && <p className="small muted">Add newer ones as you go to see your progress.</p>}
            {list.length > 0 && <ol className="ph-line">{list.map((p, i) => (all || i === 0 || i >= list.length - 8) && <li key={p.path}>{slot(p, i === 0 ? 'Start' : i === list.length - 1 ? end : '')}</li>)}</ol>}
            <div className="row between">
              {open && (adult ? <Btn small onClick={() => setAdding(true)}>Add photo</Btn> : <Btn small onClick={() => setConfirm(true)}>Set up progress photos</Btn>)}
              {list.length > 9 && <Btn small onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${list.length}`}</Btn>}
            </div>
          </>}
      {confirm && <Sheet open onClose={() => setConfirm(false)} title={WAIVERS.photos18.title}><WaiverCard kind="photos18" onBack={() => setConfirm(false)} onAgreed={() => setConfirm(false)} /></Sheet>}
      {adding && <AddSheet group={group} onClose={() => setAdding(false)} onAdded={() => void load()} />}
      {view && <ViewSheet photo={view} onClose={() => setView(null)} onDeleted={() => void load()} />}
    </section>
  </>);
}
