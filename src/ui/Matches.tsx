import { useEffect, useState } from 'react';
import { loadCatalog, type Item, type Lookup } from '../engine/catalog';
import { Thumb } from './Demo';
import { Btn, Field, Toggle } from './kit';
import { shrink, type Reference } from '../cloud/requests';

/** Looks a typed name up in the exercise list, a moment after typing stops. */
export function useLookup(name: string, stretch: boolean): Lookup | null {
  const [res, setRes] = useState<{ name: string; look: Lookup } | null>(null);
  useEffect(() => {
    if (name.trim().length < 3) return;
    let live = true;
    const t = setTimeout(() => void loadCatalog().then(find => { if (live) setRes({ name, look: find(name, stretch) }); }), 300);
    return () => { live = false; clearTimeout(t); };
  }, [name, stretch]);
  return res && res.name === name ? res.look : null;
}

/** Says whether the name is a real exercise we know, offers what it might be, or says there is no match. */
export function Matches({ look, picked, onPick }: { look: Lookup | null; picked: Item | 'none' | null; onPick: (p: Item | 'none') => void }) {
  if (!look) return null;
  const item = look.found || (picked && picked !== 'none' ? picked : null);
  return (
    <div className="matches" aria-live="polite">
      {item ? <>
        <p className="note ok row"><Thumb id={item.fig} /><span className="grow">Found: <b>{item.n}</b>{item.fig ? '' : item.how.length ? '. No animation for it yet, but the written how-to is saved.' : '. No animation or written steps for it yet.'}</span></p>
      </> : picked === 'none' || !look.options.length ? <p className="note info">We couldn’t find this in our exercise list, so it will be saved without a picture.</p> : <>
        <p className="small muted">We don’t know that name. Did you mean:</p>
        <div className="chips" role="group" aria-label="Did you mean">
          {look.options.map(o => <button key={o.n} type="button" className="chip" onClick={() => onPick(o)}>{o.n}</button>)}
          <button type="button" className="chip more" onClick={() => onPick('none')}>None of these</button>
        </div>
      </>}
    </div>
  );
}

/**
 * Asks for a video of a move we don't have. A YouTube link or a screenshot can come with it, but neither is needed.
 * With `onWant`, the person first switches the request on; without it, the fields are always shown.
 */
export function ReferenceBox({ value, onChange, error, want, onWant }: { value: Reference; onChange: (r: Reference) => void; error?: string; want?: boolean; onWant?: (v: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState('');
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    const image = await shrink(file);
    setBusy(false);
    setBad(image ? '' : 'We couldn’t read that file. Try a screenshot or a photo.');
    if (image) onChange({ ...value, image });
  };
  return (
    <div className="refbox">
      {onWant ? <>
        <Toggle label="Request a video" on={!!want} onChange={onWant} />
        <p className="small muted">Leave this off to save just the name.</p>
      </> : <h3>Request a video</h3>}
      {(!onWant || want) && <>
      <p className="small muted">A YouTube link or a screenshot helps us get the right move, but you don’t need one.</p>
      <Field label="YouTube link" hint="optional" error={error}>{(id, d) => <input id={id} aria-describedby={d} className="inp" type="url" inputMode="url" autoComplete="off" maxLength={200} placeholder="https://youtu.be/…" value={value.link} onChange={e => onChange({ ...value, link: e.target.value })} />}</Field>
      {value.image
        ? <p className="note ok row"><span className="grow">Screenshot added</span><Btn small onClick={() => onChange({ ...value, image: null })}>Remove</Btn></p>
        : <label className={`btn plain block filebtn${busy ? ' busy' : ''}`}>{busy ? 'Reading the picture…' : 'Add a screenshot (optional)'}<input type="file" accept="image/*" disabled={busy} onChange={e => { void pick(e.target.files?.[0]); e.target.value = ''; }} /></label>}
      {bad && <p className="err" role="alert">{bad}</p>}
      </>}
    </div>
  );
}
