import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../engine/store';
import { exOf } from '../engine/library';
import { evaluate, rxText, computePRs, type Proposal } from '../engine/training';
import { Btn, Icon, Ring, Sheet, toast, useNow } from '../ui/kit';
import type { Log } from '../engine/types';

function bell() {
  try {
    const C = (window as any).AudioContext || (window as any).webkitAudioContext; const c = new C();
    [0, 0.18].forEach(d => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; o.connect(g); g.connect(c.destination);
      g.gain.setValueAtTime(0.0001, c.currentTime + d); g.gain.exponentialRampToValueAtTime(0.3, c.currentTime + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d + 0.35);
      o.start(c.currentTime + d); o.stop(c.currentTime + d + 0.4); });
    navigator.vibrate?.([120, 60, 120]);
  } catch { /* sound not available */ }
}

export default function Workout() {
  const nav = useNavigate();
  const { S, active, patchActive, setActive, update } = useStore();
  const [rest, setRest] = useState<{ until: number; total: number } | null>(null);
  const [hold, setHold] = useState<{ set: number; t0: number } | null>(null);
  const [showHow, setShowHow] = useState(false);
  const [summary, setSummary] = useState<{ log: Log; notes: string[]; proposals: Proposal[]; prs: string[] } | null>(null);
  const now = useNow(250);
  const rang = useRef(false);

  const restLeft = rest ? Math.max(0, Math.ceil((rest.until - now) / 1000)) : 0;
  useEffect(() => { if (rest && restLeft === 0 && !rang.current) { rang.current = true; bell(); setTimeout(() => setRest(null), 800); } }, [rest, restLeft]);

  if (summary) return <Summary {...summary} onDone={() => { setSummary(null); nav('/'); }} />;
  if (!active) return (
    <div className="empty"><h1 className="display h1">No workout running</h1><p>Start one from Train.</p><Btn kind="pri" onClick={() => nav('/')}>Go to Train</Btn></div>
  );

  const e = active.entries[active.idx], d = exOf(S, e.exId), rx = S.rx[e.exId];
  const time = d.t === 'time', assist = d.t === 'assist', weighted = d.t === 'weight' || d.t === 'weighted';
  const doneCount = active.entries.reduce((t, x) => t + x.sets.filter(s => s.done).length, 0);
  const totalSets = active.entries.reduce((t, x) => t + x.sets.length, 0);
  const elapsed = Math.floor((now - active.startedAt) / 1000);

  const setField = (i: number, f: string, v: string) => patchActive(a => { (a.entries[a.idx].sets[i] as any)[f] = v === '' ? '' : +v; });
  const tick = (i: number) => {
    const s = e.sets[i];
    const val = time ? +(s.sec || 0) : +(s.reps || 0);
    if (!s.done && !val) { // fill in the target if nothing typed
      patchActive(a => { const x = a.entries[a.idx].sets[i] as any; if (time) x.sec = rx?.lo || 20; else x.reps = rx?.lo || 5; });
    }
    patchActive(a => { const x = a.entries[a.idx].sets[i]; x.done = !x.done; });
    if (!s.done) { const sec = (active && (S.sessions[active.key]?.items.find(it => it.exId === e.exId)?.rest)) ?? d.rest ?? 60; if (sec > 0) { rang.current = false; setRest({ until: Date.now() + sec * 1000, total: sec }); } }
  };
  const holdToggle = (i: number) => {
    if (hold && hold.set === i) { const sec = Math.round((Date.now() - hold.t0) / 1000); setField(i, 'sec', String(sec)); setHold(null); if (rx && sec >= rx.lo) bell(); }
    else setHold({ set: i, t0: Date.now() });
  };
  const goEx = (n: number) => { setHold(null); patchActive(a => { a.idx = Math.max(0, Math.min(a.entries.length - 1, n)); }); };

  const finish = () => {
    const log: Log = { id: active.id, date: active.date, kind: active.key, bw: S.profile.weightKg,
      entries: active.entries.map(x => ({ ...x, sets: x.sets.filter(s => s.done), skipped: !x.sets.some(s => s.done) })) };
    if (!log.entries.some(x => !x.skipped)) { setActive(null); toast('Nothing logged, so nothing was saved.'); nav('/'); return; }
    const before = computePRs(S).best;
    let res = { notes: [] as string[], proposals: [] as Proposal[] };
    update(s => { s.logs.push(log); res = evaluate(s, log); });
    const after = computePRs(useStore.getState().S).best;
    const prs = Object.entries(after).filter(([k, v]) => before[k] && v.v > before[k].v).map(([, v]) => `${exOf(S, v.exId).n}: ${v.m.text(v.v)}`);
    setActive(null); setSummary({ log, ...res, prs });
  };

  return (
    <div>
      <div className="row between" style={{ marginBottom: 10 }}>
        <button className="btn ghost sm" style={{ border: 0 }} onClick={() => nav('/')} aria-label="Back to Train"><Icon n="back" /></button>
        <div style={{ textAlign: 'center' }}><div className="xs muted">{active.title}</div><div className="num small">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</div></div>
        <Btn kind="sm pri" onClick={finish}>Finish</Btn>
      </div>
      <div className="bar" style={{ marginBottom: 14 }}><i style={{ width: `${(doneCount / Math.max(1, totalSets)) * 100}%` }} /></div>

      {/* exercise strip */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 6, marginBottom: 10 }}>
        {active.entries.map((x, i) => {
          const full = x.sets.length && x.sets.every(s => s.done);
          return <button key={i} onClick={() => goEx(i)} className="chip" style={{ flex: 'none', minHeight: 36, borderColor: i === active.idx ? 'var(--cyan)' : undefined, color: full ? 'var(--lime)' : i === active.idx ? 'var(--text)' : undefined }}>{full ? '✓ ' : ''}{exOf(S, x.exId).n}</button>;
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={active.idx} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.22 }}>
          <div className="card glow">
            <div className="xs muted num">Exercise {active.idx + 1} of {active.entries.length}{e.booster ? ' · easy extra sets' : ''}</div>
            <h2 className="display" style={{ fontSize: 34, margin: '6px 0 4px' }}>{d.n}</h2>
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <span className="chip on num">Target {rxText(S, e.exId, rx)}</span>
              {assist && rx?.assistKg != null && <span className="chip num">Help {rx.assistKg} kg</span>}
            </div>
            {d.i && <button className="link" onClick={() => setShowHow(true)}>How to do it</button>}

            <div className="setrow xs muted" style={{ marginTop: 10 }}>
              <span>Set</span><span>{assist ? 'Help (kg)' : weighted ? 'Weight (kg)' : time ? 'Seconds' : 'Reps'}</span><span>{assist || weighted ? 'Reps' : time ? 'Hold timer' : ''}</span><span />
            </div>
            {e.sets.map((s, i) => (
              <div className="setrow" key={i}>
                <span className="idx">{i + 1}</span>
                {assist || weighted
                  ? <input className="inp num" inputMode="decimal" aria-label={`Set ${i + 1} ${assist ? 'assistance' : 'weight'} in kg`} value={(assist ? s.assistKg : s.kg) ?? (assist ? rx?.assistKg ?? '' : '')} onChange={ev => setField(i, assist ? 'assistKg' : 'kg', ev.target.value)} />
                  : <input className="inp num" inputMode="numeric" aria-label={`Set ${i + 1} ${time ? 'seconds' : 'reps'}`} placeholder={String(rx?.lo ?? '')} value={(time ? s.sec : s.reps) ?? ''} onChange={ev => setField(i, time ? 'sec' : 'reps', ev.target.value)} />}
                {assist || weighted
                  ? <input className="inp num" inputMode="numeric" aria-label={`Set ${i + 1} reps`} placeholder={String(rx?.lo ?? '')} value={s.reps ?? ''} onChange={ev => setField(i, 'reps', ev.target.value)} />
                  : time ? <Btn kind={`sm ${hold?.set === i ? 'cy' : ''}`} onClick={() => holdToggle(i)}>{hold?.set === i ? `Stop ${Math.floor((now - hold.t0) / 1000)}s` : 'Start'}</Btn> : <span />}
                <button className={`tick ${s.done ? 'on' : ''}`} onClick={() => tick(i)} aria-label={`Set ${i + 1} ${s.done ? 'done, tap to undo' : 'mark done'}`} aria-pressed={!!s.done}><Icon n="check" /></button>
              </div>
            ))}
            <div className="row" style={{ gap: 8 }}>
              <button className="link" onClick={() => patchActive(a => { a.entries[a.idx].sets.push({ done: false, tech: 'good' }); })}>+ Add a set</button>
              {e.sets.length > 1 && <button className="link" style={{ color: 'var(--muted)' }} onClick={() => patchActive(a => { a.entries[a.idx].sets.pop(); })}>Remove last set</button>}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="grid2">
        <Btn disabled={active.idx === 0} onClick={() => goEx(active.idx - 1)}><Icon n="back" size={16} /> Previous</Btn>
        {active.idx < active.entries.length - 1
          ? <Btn kind="cy" onClick={() => goEx(active.idx + 1)}>Next: {exOf(S, active.entries[active.idx + 1].exId).n.split(' ').slice(0, 2).join(' ')} <Icon n="chev" size={16} /></Btn>
          : <Btn kind="pri" onClick={finish}>Finish workout</Btn>}
      </div>

      {/* rest timer */}
      <AnimatePresence>
        {rest && (
          <motion.div initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 120, opacity: 0 }}
            style={{ position: 'fixed', left: 0, right: 0, margin: '0 auto', bottom: 'calc(14px + var(--safe-b))', width: 'min(500px, calc(100% - 20px))', zIndex: 35 }}>
            <div className="card glow" style={{ margin: 0, padding: 12, display: 'grid', gridTemplateColumns: '58px 1fr auto', gap: 12, alignItems: 'center', background: 'rgba(20,24,29,.94)', backdropFilter: 'blur(12px)' }}>
              <Ring pct={restLeft / rest.total} size={58} stroke={5} color={restLeft ? 'var(--cyan)' : 'var(--lime)'} label={`${restLeft} seconds of rest left`}><span className="num" style={{ fontWeight: 700 }}>{restLeft}</span></Ring>
              <div style={{ minWidth: 0 }}><div style={{ fontWeight: 700 }}>{restLeft ? 'Rest' : 'Go!'}</div><div className="xs muted">Next: {e.sets.findIndex(s => !s.done) >= 0 ? `set ${e.sets.findIndex(s => !s.done) + 1}` : 'next exercise'}</div></div>
              <div className="row" style={{ gap: 6 }}>
                <button className="btn sm" style={{ padding: '8px 10px' }} onClick={() => setRest(r => r && { until: r.until + 15000, total: r.total + 15 })} aria-label="Add 15 seconds">+15</button>
                <button className="btn sm" style={{ padding: '8px 10px' }} onClick={() => setRest(null)}>Skip</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Sheet open={showHow} onClose={() => setShowHow(false)} title={d.n}>
        <ol className="small" style={{ paddingLeft: 18, lineHeight: 1.6 }}>{(d.i || []).map((x, i) => <li key={i}>{x}</li>)}</ol>
        {d.x?.length ? <><div className="eyebrow">Common mistakes</div><ul className="small muted" style={{ paddingLeft: 18 }}>{d.x.map((x, i) => <li key={i}>{x}</li>)}</ul></> : null}
        {d.s?.length ? <div className="note warn">{d.s.join(' ')}</div> : null}
      </Sheet>
    </div>
  );
}

function Summary({ log, notes, proposals, prs, onDone }: { log: Log; notes: string[]; proposals: Proposal[]; prs: string[]; onDone: () => void }) {
  const { S, update } = useStore();
  const [applied, setApplied] = useState<string[]>([]);
  const sets = log.entries.reduce((t, e) => t + e.sets.length, 0);
  const apply = (p: Proposal) => {
    update(s => {
      if (p.kind === 'raise') s.rx[p.exId] = { ...s.rx[p.exId], ...p.to } as any;
      if (p.kind === 'harder' && p.to.exId) {
        const d = exOf(s, p.to.exId); s.rx[p.to.exId] = s.rx[p.to.exId] || { sets: d.start?.sets || 3, lo: d.start?.lo || 3, hi: d.start?.hi || 5 };
        Object.values(s.sessions).forEach(ses => ses.items.forEach(it => { if (it.exId === p.exId) it.exId = p.to.exId!; }));
      }
    });
    setApplied(a => [...a, p.id]); toast('Plan updated');
  };
  return (
    <div>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ textAlign: 'center', padding: '20px 0 10px' }}>
        <Ring pct={1} size={150} stroke={12}><div><div className="display" style={{ fontSize: 38 }}>Done</div><div className="num xs muted">{sets} sets</div></div></Ring>
      </motion.div>
      <h1 className="display h1" style={{ textAlign: 'center' }}>Workout saved</h1>
      {prs.length > 0 && <div className="card glow"><div className="eyebrow" style={{ marginTop: 0 }}>New records</div>{prs.map((p, i) => <div key={i} className="small" style={{ padding: '4px 0' }}>★ {p}</div>)}</div>}
      {proposals.map(p => (
        <div key={p.id} className="card"><div className="small" style={{ marginBottom: 10 }}>{p.reason}</div>
          {applied.includes(p.id) ? <span className="chip on">Applied</span> : <Btn kind="sm cy" onClick={() => apply(p)}>{p.kind === 'raise' ? 'Raise the target' : `Switch to ${exOf(S, p.to.exId!).n}`}</Btn>}</div>
      ))}
      {notes.map((n, i) => <div key={i} className="note info">{n}</div>)}
      <Btn kind="pri xl block" onClick={onDone}>Back to Train</Btn>
    </div>
  );
}
