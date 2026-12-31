import { useState, type FormEvent } from 'react';
import { update, useS } from '../engine/store';
import { MORE_STRETCHES, STRETCHES, WAKERS, doseOf, findStretch, type Stretch } from '../engine/stretch';
import { loadCatalog, type Item } from '../engine/catalog';
import { useLookup, Matches } from '../ui/Matches';
import { wIn, wOut } from '../engine/units';
import { uid } from '../engine/dates';
import { check, num } from '../engine/validate';
import { Btn, Field, IconBtn, Seg, Sheet, Toggle } from '../ui/kit';
import { ask } from '../engine/waivers';
import { StretchPic, riskOf } from './Stretch';

/** Adds or changes one of the person's own stretches, the way a trainer or physio would write it down. */
function StretchForm({ was, onSave, onCancel }: { was?: Stretch; onSave: (s: Stretch, kg: number) => void; onCancel: () => void }) {
  const S = useS(), u = S.settings.units;
  const [weight, setWeight] = useState(was && S.stretchKg[was.id] ? String(wOut(S.stretchKg[was.id], u)) : '');
  const [picked, setPicked] = useState<Item | 'none' | null>(null); // the person's answer when the name isn't an exact match
  const [n, setN] = useState(was?.n || '');
  const [by, setBy] = useState<'sec' | 'reps'>(was?.reps ? 'reps' : 'sec');
  const [amount, setAmount] = useState(String(was ? was.reps || was.sec : 30));
  const [rounds, setRounds] = useState(String(was?.rounds || 1));
  const [sides, setSides] = useState(!!was?.sides);
  const [cue, setCue] = useState(was?.cue || '');
  const [errs, setErrs] = useState<{ n?: string; amount?: string; rounds?: string; weight?: string | null }>({});
  const look = useLookup(was && was.n === n.trim() ? '' : n, true);
  const [busy, setBusy] = useState(false);
  const whole = (v: string, lo: number, hi: number) => { const x = num(v); return x != null && Number.isInteger(x) && x >= lo && x <= hi ? x : null; };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const a = whole(amount, by === 'sec' ? 5 : 1, by === 'sec' ? 600 : 100), r = whole(rounds, 1, 10);
    const bad = {
      n: n.trim() ? undefined : 'Give the stretch a name.',
      amount: a == null ? (by === 'sec' ? 'Hold must be 5 to 600 seconds.' : 'Reps must be 1 to 100.') : undefined,
      rounds: r == null ? 'Times must be 1 to 10.' : undefined,
      weight: weight.trim() ? check('kg', num(weight) == null ? null : wIn(num(weight)!, u), u) : null,
    };
    setErrs(bad);
    if (bad.n || bad.weight || a == null || r == null) return;
    // Changing only the numbers of a saved stretch keeps its picture and doesn't ask about the name again.
    let item: { fig?: string | null; how?: string[] } | null = was && was.n === n.trim() ? was : null;
    if (!item) {
      setBusy(true);
      const res = (await loadCatalog())(n, true);
      setBusy(false);
      item = res.found || (picked && picked !== 'none' ? picked : null);
      if (!item && res.options.length && picked !== 'none') return setErrs({ n: 'Pick what you meant below, or choose “None of these”.' });
    }
    onSave({
      id: was?.id || `my_${uid()}`, n: n.trim().slice(0, 60), cue: cue.trim().slice(0, 500), sec: by === 'sec' ? a : 30, reps: by === 'reps' ? a : undefined, rounds: r, sides,
      fig: was && was.n === n.trim() ? was.fig : item?.fig || '', how: item?.how,
    }, weight.trim() ? wIn(num(weight)!, u) : 0);
  };
  return (
    <form onSubmit={submit} noValidate>
      <Field label="Stretch name" error={errs.n}>{(id, d) => <input id={id} aria-describedby={d} className="inp" maxLength={60} placeholder="e.g. Sleeper stretch" value={n} onChange={e => { setN(e.target.value); setPicked(null); }} />}</Field>
      <Matches look={look} picked={picked} onPick={p => { setPicked(p); setErrs({}); if (p !== 'none') setN(p.n.slice(0, 60)); }} />
      <Seg label="Counted in" value={by} onChange={v => { setBy(v); setAmount(v === 'sec' ? '30' : '10'); }} options={[['sec', 'Hold for time'], ['reps', 'Reps']]} />
      <div className="grid2">
        <Field label={by === 'sec' ? 'Seconds' : 'Reps'} error={errs.amount}>{(id, d) => <input id={id} aria-describedby={d} className="inp num" inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value)} />}</Field>
        <Field label="Times through" error={errs.rounds}>{(id, d) => <input id={id} aria-describedby={d} className="inp num" inputMode="numeric" value={rounds} onChange={e => setRounds(e.target.value)} />}</Field>
      </div>
      <Field label={`Weight (${u.w})`} hint="optional" error={errs.weight}>{(id, d) => <input id={id} aria-describedby={d} className="inp num" inputMode="decimal" placeholder="None" value={weight} onChange={e => setWeight(e.target.value)} />}</Field>
      <Toggle label="Do each side" on={sides} onChange={setSides} />
      <Field label="Instructions" hint="optional">{(id, d) => <textarea id={id} aria-describedby={d} className="inp" rows={3} maxLength={500} placeholder="What your trainer or PT told you" value={cue} onChange={e => setCue(e.target.value)} />}</Field>
      <div className="actions col">
        <Btn kind="pri" block type="submit" disabled={busy}>{busy ? 'Checking the exercise list…' : was ? 'Save stretch' : 'Add to routine'}</Btn>
        <Btn block onClick={onCancel}>Cancel</Btn>
      </div>
    </form>
  );
}

/** Builds a routine from the person's own stretches and the built-in ones. */
export function RoutineSheet({ id, newId, onClose }: { id: string | null; newId: string; onClose: () => void }) {
  const S = useS();
  const was = S.myRoutines.find(r => r.id === id);
  const [rid] = useState(was?.id || newId);
  const [name, setName] = useState(was?.n || '');
  const [ids, setIds] = useState<string[]>(was?.ids || []);
  const [added, setAdded] = useState<Stretch[]>([]); // own stretches written or changed in this sheet
  const [form, setForm] = useState<{ was?: Stretch } | null>(null);
  const [error, setError] = useState('');
  const own = [...added, ...S.myStretches.filter(s => !added.some(a => a.id === s.id))];
  const move = (i: number, by: number) => setIds(list => { const out = [...list]; [out[i], out[i + by]] = [out[i + by], out[i]]; return out; });
  const keep = (s: Stretch, kg: number) => {
    update(x => { if (kg) x.stretchKg[s.id] = kg; else delete x.stretchKg[s.id]; });
    setAdded(a => [s, ...a.filter(x => x.id !== s.id)]);
    if (!ids.includes(s.id)) setIds([...ids, s.id]);
    setForm(null); setError('');
  };
  const save = () => {
    if (!ids.length) return setError('Add at least one stretch.');
    update(s => {
      s.myStretches = own.filter(x => ids.includes(x.id) || s.myStretches.some(o => o.id === x.id) || s.myRoutines.some(r => r.ids.includes(x.id)));
      const r = { id: rid, n: name.trim().slice(0, 60) || 'My routine', ids };
      s.myRoutines = s.myRoutines.some(x => x.id === rid) ? s.myRoutines.map(x => (x.id === rid ? r : x)) : [...s.myRoutines, r];
    });
    onClose();
  };
  const spare = [...own, ...STRETCHES, ...MORE_STRETCHES, ...WAKERS].filter(s => !ids.includes(s.id));
  return (
    <Sheet open onClose={onClose} title={form ? (form.was ? 'Edit stretch' : 'Your own stretch') : was ? 'Edit routine' : 'New routine'}>
      {form ? <StretchForm was={form.was} onSave={(s, kg) => ask(riskOf(s), () => keep(s, kg))} onCancel={() => setForm(null)} /> : <>
        <Field label="Routine name">{(fid, d) => <input id={fid} aria-describedby={d} className="inp" maxLength={60} placeholder="e.g. Shoulder rehab" value={name} onChange={e => setName(e.target.value)} />}</Field>
        {ids.length > 0 && <ol className="stretchlist edit" aria-label="In this routine">
          {ids.map((sid, i) => { const s = findStretch(sid, own); return s && (
            <li key={sid}>
              <StretchPic id={sid} n={s.n} fig={s.fig} />
              <span className="grow"><b>{s.n}</b><span className="small muted num">{doseOf(s)}</span></span>
              {sid.startsWith('my_') && <IconBtn n="edit" label={`Edit ${s.n}`} onClick={() => setForm({ was: s })} />}
              <IconBtn n="up" label={`Move ${s.n} up`} disabled={i === 0} onClick={() => move(i, -1)} />
              <IconBtn n="x" label={`Remove ${s.n}`} onClick={() => setIds(ids.filter(x => x !== sid))} />
            </li>
          ); })}
        </ol>}
        <Btn block onClick={() => setForm({})}>Add your own stretch</Btn>
        <details className="pickmore">
          <summary>Add one from the list</summary>
          <div className="chips">{spare.map(s => <button key={s.id} type="button" className="chip" aria-label={`Add ${s.n}`} onClick={() => { setIds([...ids, s.id]); setError(''); }}>+ {s.n}</button>)}</div>
        </details>
        {error && <p className="note bad" role="alert">{error}</p>}
        <Btn kind="pri" block onClick={save}>Save routine</Btn>
      </>}
    </Sheet>
  );
}
