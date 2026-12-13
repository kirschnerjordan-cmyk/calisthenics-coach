import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useStore, startWorkout } from '../engine/store';
import { addDays, dowOf, fmt, fmtShort, sundayOf, todayStr } from '../engine/dates';
import { planFor, nextPlanned, rxText, streak, doneSets, plateauScan } from '../engine/training';
import { exOf } from '../engine/library';
import { Btn, Header, Icon } from '../ui/kit';

export default function Train() {
  const S = useStore(s => s.S), active = useStore(s => s.active);
  const nav = useNavigate();
  const t = todayStr(), plan = planFor(S, t), ses = plan.cal ? S.sessions[plan.cal] : null;
  const doneToday = S.logs.some(l => l.date === t && l.kind === plan.cal && l.entries.some(e => doneSets(e).length));
  const nxt = nextPlanned(S, t), st = streak(S), ws = sundayOf(t), pl = plateauScan(S);
  const go = (k: string) => { startWorkout(k); nav('/workout'); };

  return (
    <div>
      <Header title="Train" purpose={`Start today’s workout or pick another · ${fmt(t, { weekday: 'short', month: 'short', day: 'numeric' })}`}
        right={st > 0 ? <span className="chip" style={{ color: 'var(--amber)', borderColor: 'rgba(255,181,71,.4)' }} title="Weeks in a row with a workout"><Icon n="flame" size={14} /> {st} wk streak</span> : undefined} />

      {active && (
        <div className="note info row between"><span><b>Workout in progress:</b> {active.title}</span><Btn kind="cy sm" onClick={() => nav('/workout')}>Resume</Btn></div>
      )}
      {pl.plateau.length > 0 && <div className="note warn"><b>Plateau:</b> {pl.plateau.map(p => p.n).join(', ')} — no gain in about {pl.plateau[0].weeks} weeks. See Progress.</div>}

      <motion.div className="card hero" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <span className="tag"><Icon n="clock" size={13} /> {ses ? (doneToday ? 'Done today' : 'Today') : 'Rest day'}</span>
        {ses ? <>
          <h2 className="display">{ses.n}</h2>
          <p className="muted small" style={{ margin: '0 0 14px' }}>{ses.focus}</p>
          <div style={{ marginBottom: 16 }}>
            {ses.items.map((it, i) => (
              <div key={i} className="row between" style={{ padding: '7px 0', borderTop: i ? '1px solid rgba(255,255,255,.06)' : undefined }}>
                <span className="small">{exOf(S, it.exId).n}{it.booster && <span className="xs muted"> · easy extra</span>}</span>
                <span className="num xs lime">{rxText(S, it.exId, it.sets ? { ...S.rx[it.exId], sets: it.sets } : S.rx[it.exId])}</span>
              </div>
            ))}
          </div>
          <Btn kind="pri xl block" onClick={() => go(plan.cal!)}><Icon n="play" /> {doneToday ? 'Train again' : 'Start workout'}</Btn>
        </> : <>
          <h2 className="display">Recover</h2>
          <p className="muted small" style={{ margin: '0 0 14px' }}>{nxt ? `Next: ${S.sessions[nxt.key].n} on ${fmt(nxt.date, { weekday: 'long' })}.` : 'Nothing planned in the next two weeks.'}</p>
          {nxt && <Btn kind="block" onClick={() => go(nxt.key)}>Train anyway: {S.sessions[nxt.key].n}</Btn>}
        </>}
      </motion.div>

      <div className="eyebrow">This week</div>
      <div className="grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 6 }}>
        {Array.from({ length: 7 }, (_, i) => {
          const d = addDays(ws, i), k = planFor(S, d).cal, did = S.logs.some(l => l.date === d && l.entries.some(e => doneSets(e).length));
          const isT = d === t;
          return (
            <div key={d} className="card" style={{ margin: 0, padding: '10px 0', textAlign: 'center', borderColor: isT ? 'var(--cyan)' : undefined }}>
              <div className="xs muted">{fmt(d, { weekday: 'narrow' })}</div>
              <div className="num" style={{ fontWeight: 700, margin: '4px 0' }}>{fmt(d, { day: 'numeric' })}</div>
              <div style={{ height: 8, display: 'grid', placeItems: 'center' }}>
                {did ? <span style={{ width: 8, height: 8, borderRadius: 9, background: 'var(--lime)', boxShadow: '0 0 8px var(--lime)' }} /> : k ? <span style={{ width: 8, height: 8, borderRadius: 9, border: '1.5px solid var(--muted)' }} /> : null}
              </div>
            </div>
          );
        })}
      </div>
      <p className="xs dim" style={{ margin: '8px 2px 0' }}>Filled dot: done · ring: planned</p>

      <div className="eyebrow">All workouts</div>
      {Object.entries(S.sessions).filter(([k]) => !k.startsWith('_')).map(([k, s]) => {
        const days = Object.entries(S.schedule).filter(([, v]) => v.cal === k).map(([d]) => fmt(addDays(ws, +d), { weekday: 'short' }));
        const last = S.logs.filter(l => l.kind === k).map(l => l.date).sort().pop();
        return (
          <motion.button key={k} className="li" whileTap={{ scale: 0.98 }} onClick={() => go(k)}>
            <span style={{ width: 42, height: 42, borderRadius: 13, display: 'grid', placeItems: 'center', background: 'rgba(61,231,255,.1)', color: 'var(--cyan)', fontWeight: 800, fontFamily: 'var(--mono)' }}>{s.short || k}</span>
            <span className="grow"><div className="t">{s.n}</div><div className="s">{days.length ? days.join(', ') : 'Not scheduled'}{last ? ` · last ${fmtShort(last)}` : ''}</div></span>
            <Icon n="play" size={16} cls="lime" />
          </motion.button>
        );
      })}
      <p className="xs dim" style={{ margin: '10px 2px' }}>{dowOf(t) === 0 ? 'Weeks run Sunday to Saturday.' : ''}</p>
    </div>
  );
}
