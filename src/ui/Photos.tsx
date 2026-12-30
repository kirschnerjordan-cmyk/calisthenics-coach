import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { auth } from '../cloud/auth';
import { addPhoto, deletePhoto, isVideo, listPhotos, loadPhoto, type Photo } from '../cloud/photos';
import { fmtShort, isDate, todayStr } from '../engine/dates';
import { toast } from './toast';
import { Btn, Field, Sheet, go } from './kit';

/** A small square for the grid. A video isn't downloaded until it is opened. */
function Tile({ photo }: { photo: Photo }) {
  return isVideo(photo.path) ? <span className="ph-wait ph-video"><b aria-hidden="true">▶</b><span className="small muted">Video</span></span> : <Pic photo={photo} alt="" />;
}

/** One photo or video, loaded with the account's own key. */
function Pic({ photo, alt }: { photo: Photo; alt: string }) {
  const [src, setSrc] = useState<string | null | undefined>();
  useEffect(() => {
    let on = true;
    setSrc(undefined);
    void loadPhoto(photo.path).then(u => { if (on) setSrc(u); });
    return () => { on = false; };
  }, [photo.path]);
  if (src) return isVideo(photo.path) ? <video src={src} controls playsInline loop preload="metadata" aria-label={alt} /> : <img src={src} alt={alt} />;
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
    const bad = { file: file ? undefined : 'Choose a photo or a video.', day: !isDate(day) || day > todayStr() ? 'Choose today or an earlier date.' : undefined };
    setErrs(bad);
    if (bad.file || bad.day) return;
    setBusy(true);
    const r = await addPhoto(group, day, file!);
    setBusy(false);
    if (!r.ok) { setErrs({ file: r.error }); return; }
    toast('Saved.');
    onAdded(); onClose();
  };
  return (
    <Sheet open onClose={onClose} title="Add a photo or video">
      <p className="small muted">Only your account can open it. It is stored online with your account until you delete it. Videos can be up to 10 MB, a few seconds long.</p>
      <form onSubmit={save} noValidate>
        <Field label="Photo or video" error={errs.file}>{(id, d) => <input id={id} aria-describedby={d} className="inp" type="file" accept="image/*,video/mp4,video/quicktime,video/webm" onChange={e => { setFile(e.target.files?.[0] || null); setErrs({}); }} />}</Field>
        <Field label="Date taken" error={errs.day}>{(id, d) => <input id={id} aria-describedby={d} className="inp" type="date" max={todayStr()} value={day} onChange={e => setDay(e.target.value)} />}</Field>
        <Btn kind="pri" block type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Btn>
      </form>
    </Sheet>
  );
}

function ViewSheet({ photo, onClose, onDeleted }: { photo: Photo; onClose: () => void; onDeleted: () => void }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const url = await loadPhoto(photo.path);
    if (!url) { toast('Couldn’t load it. Try again.', { error: true }); return; }
    const a = document.createElement('a');
    a.href = url; a.download = `flexiq-${photo.date}.${photo.path.split('.').pop()}`; a.click();
  };
  const remove = async () => {
    setBusy(true);
    const r = await deletePhoto(photo.path);
    setBusy(false);
    if (!r.ok) { toast(r.error, { error: true }); return; }
    toast('Deleted.');
    onDeleted(); onClose();
  };
  return (
    <Sheet open onClose={onClose} title={fmtShort(photo.date)}>
      <div className="ph-big"><Pic photo={photo} alt={`Your ${isVideo(photo.path) ? 'video' : 'photo'} from ${fmtShort(photo.date)}`} /></div>
      <div className="actions col">
        <Btn block onClick={() => void save()}>Save to this device</Btn>
        {sure
          ? <Btn kind="danger" block disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Yes, delete it for good'}</Btn>
          : <Btn kind="ghost" block onClick={() => setSure(true)}>Delete</Btn>}
      </div>
    </Sheet>
  );
}

/** "Where you started" next to "where you are now", for one group of pictures. */
export function Photos({ group, end = 'Now' }: { group: string; end?: string }) {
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
    <button type="button" className="ph" onClick={() => setView(p)} aria-label={`${label}: ${isVideo(p.path) ? 'video' : 'photo'} from ${fmtShort(p.date)}`}>
      <Tile photo={p} />
      <span><b>{label}</b><span className="small muted">{fmtShort(p.date)}</span></span>
    </button>
  );
  if (!signedIn) return <section className="card"><p className="muted small">Photos and videos are saved to your account. Create a free account to add them.</p><Btn small onClick={() => go('/profile')}>Create an account</Btn></section>;
  return (
    <section className="card">
      {err ? <><p className="muted small" role="alert">{err}</p><Btn small onClick={() => void load()}>Try again</Btn></>
        : !list ? <p className="muted small">Loading…</p>
          : <>
            {list.length ? <div className="ph-pair">{slot(list[0], 'Start')}{list.length > 1 ? slot(list[list.length - 1], end) : <p className="small muted">Add a newer one later to see them side by side.</p>}</div>
              : <p className="muted small">Nothing yet. Add a photo or video now as your starting point.</p>}
            {all && <div className="ph-grid">{list.slice(1, -1).map(p => <div key={p.path}>{slot(p, '')}</div>)}</div>}
            <div className="row between">
              <Btn small onClick={() => setAdding(true)}>Add photo or video</Btn>
              {list.length > 2 && <Btn small onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${list.length}`}</Btn>}
            </div>
          </>}
      {adding && <AddSheet group={group} onClose={() => setAdding(false)} onAdded={() => void load()} />}
      {view && <ViewSheet photo={view} onClose={() => setView(null)} onDeleted={() => void load()} />}
    </section>
  );
}
