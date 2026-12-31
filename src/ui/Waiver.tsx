import { useEffect, useState, type ReactNode } from 'react';
import { WAIVERS, agreed, asking, missing, type Risk, type Waiver } from '../engine/waivers';
import { agree } from '../cloud/waivers';
import { Btn, Sheet } from './kit';

/** One question: what can go wrong, a box to tick, and two buttons. The box always starts empty. */
export function WaiverCard({ kind, onBack, onAgreed }: { kind: Waiver; onBack: () => void; onAgreed?: () => void }) {
  const w = WAIVERS[kind];
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async () => {
    setBusy(true); setErr('');
    const r = await agree(kind);
    setBusy(false);
    if (!r.ok) setErr(`Your answer wasn’t saved. ${r.error}`); else onAgreed?.();
  };
  return (
    <section className="waiver" aria-label={w.title}>
      <p className={kind === 'photos18' ? '' : 'note warn'}>{w.text}</p>
      <label className="check"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} /><span>{w.box}</span></label>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="actions">
        <Btn onClick={onBack}>Go back</Btn>
        <Btn kind="pri" block disabled={!ok || busy} onClick={() => void save()}>{busy ? 'Saving…' : 'I agree'}</Btn>
      </div>
    </section>
  );
}

/** Shows its content only after everything in `kinds` was agreed to. Until then it asks, one question at a time. */
export function RiskGate({ kinds, onBack, children }: { kinds: Risk[]; onBack: () => void; children: ReactNode }) {
  const a = agreed.use(), left = missing(kinds, a);
  if (!left.length) return <>{children}</>;
  if (!a.checked) return <p className="muted" role="status">One moment…</p>;
  return <><h3>{WAIVERS[left[0]].title}</h3><WaiverCard key={left[0]} kind={left[0]} onBack={onBack} /></>;
}

/** The question over the current screen, for things that wait for an answer (see `ask`). */
export function AskWaiver({ route }: { route: string }) {
  const q = asking.use(), a = agreed.use(), left = q ? missing(q.kinds, a) : [];
  const close = () => asking.set(null);
  // Leaving the screen, or changing account, drops the question and does nothing.
  useEffect(() => close, [route, a.who]);
  useEffect(() => { if (q && !left.length) { close(); q.then(); } }, [q, left.length]);
  useEffect(() => {
    if (!q) return;
    // Escape closes only the question, not the form under it.
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } };
    document.addEventListener('keydown', key, true);
    return () => document.removeEventListener('keydown', key, true);
  }, [q]);
  if (!q || !left.length) return null;
  return <Sheet open onClose={close} title={WAIVERS[left[0]].title}>{a.checked ? <WaiverCard key={left[0]} kind={left[0]} onBack={close} /> : <p className="muted" role="status">One moment…</p>}</Sheet>;
}
