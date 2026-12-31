import { useId, useState } from 'react';
import { update, useS } from '../engine/store';
import { setWeight } from '../engine/edit';
import { todayStr } from '../engine/dates';
import { wIn } from '../engine/units';
import { check, num } from '../engine/validate';
import { Btn } from './kit';

/** Asks for body weight where a number depends on it. Shows nothing once there is one. `why` says what needs it. */
export function AskWeight({ why }: { why: string }) {
  const S = useS(), u = S.settings.units, id = useId();
  const [w, setW] = useState(''), [err, setErr] = useState<string | null>(null);
  if (S.profile.weightKg) return null;
  const save = () => {
    const kg = num(w) == null ? null : wIn(num(w)!, u), bad = check('weightKg', kg, u);
    setErr(bad);
    if (!bad) update(s => setWeight(s, todayStr(), kg!));
  };
  return (
    <div className="field">
      <label htmlFor={id}>Your body weight ({u.w})<span className="hint"> · {why}</span></label>
      <div className="with-unit">
        <input id={id} aria-describedby={err ? id + 'e' : undefined} className="inp num" inputMode="decimal" value={w} onChange={e => { setW(e.target.value); setErr(null); }}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }} />
        <Btn onClick={save}>Save weight</Btn>
      </div>
      {err && <p className="err" id={id + 'e'} role="alert">{err}</p>}
    </div>
  );
}
