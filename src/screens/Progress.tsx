import { useMemo, useState } from 'react';
import { useStore } from '../engine/store';
import { addDays, fmtShort, sundayOf, todayStr } from '../engine/dates';
import { computePRs, doneSets, plateauScan, prMetric, sortedLogs } from '../engine/training';
import { exOf } from '../engine/library';
import { Bars, Header, Line, Seg } from '../ui/kit';

export type Period = 'all' | 'week' | 'month' | '3m' | '6m';
export const PERIODS: [Period, string][] = [['all', 'All'], ['week', 'Week'], ['month', 'Month'], ['3m', '3 mo'], ['6m', '6 mo']];
export function periodStart(p: Period, t = todayStr()) {
  return p === 'week' ? addDays(t, -6) : p === 'month' ? addDays(t, -29) : p === '3m' ? addDays(t, -90) : p === '6m' ? addDays(t, -181) : '0000-00-00';
}

export default function Progress() {
  const S = useStore(s => s.S);
  const [period, setPeriod] = useState<Period>('all');
  const ps = periodStart(period);
  const logged = useMemo(() => Array.from(new Set(sortedLogs(S).flatMap(l => l.entries.filter(e => doneSets(e).length).map(e => e.exId)))), [S]);
  const [exId, setEx] = useState<string>(logged.includes('assisted_pullup') ? 'assisted_pullup' : logged[0] || '');
  const pl = plateauScan(S);
  const prs = computePRs(S);

  const pts = sortedLogs(S).filter(l => l.date >= ps).flatMap(l => l.entries.filter(e => e.exId === exId).map(e => ({ l, m: prMetric(S, exId, e) })))
    .filter(x => x.m).map(x => ({ l: fmtShort(x.l.date), v: Math.abs(x.m!.v) }));
  const unit = exId ? (exOf(S, exId).t === 'time' ? ' s' : exOf(S, exId).t === 'assist' ? ' kg help' : ' reps') : '';

  const t = todayStr(), wk = sundayOf(t);
  const weeks = Array.from({ length: 8 }, (_, i) => { const ws = addDays(wk, -7 * (7 - i)); return { l: fmtShort(ws), v: new Set(S.logs.filter(l => l.date >= ws && l.date <= addDays(ws, 6) && l.entries.some(e => doneSets(e).length)).map(l => l.date + l.kind)).size }; });

  return (
    <div>
      <Header title="Progress" purpose="Your workout history and personal records." />
      {pl.plateau.length
        ? <div className="note warn"><b>Plateau found.</b>{pl.plateau.map(p => <div key={p.id}>{p.n}: no gain in {p.weeks} weeks (best before {p.before}, lately {p.recent}).</div>)}<div className="xs" style={{ marginTop: 6 }}>Try one change: an easier variation for more volume, longer rest, or an extra weekly set.</div></div>
        : pl.up.length ? <div className="note good"><b>No plateaus.</b> Still improving: {pl.up.map(p => p.n).join(', ')}.</div>
          : <div className="card small muted">Plateau check needs about 3 weeks of logs on an exercise. Not enough yet.</div>}

      <Seg value={period} options={PERIODS} onChange={setPeriod} label="Period" />

      <div className="eyebrow">Best set per workout</div>
      <div className="card">
        {logged.length ? <>
          <select className="inp" aria-label="Exercise" value={exId} onChange={e => setEx(e.target.value)} style={{ marginBottom: 12 }}>
            {logged.map(id => <option key={id} value={id}>{exOf(S, id).n}</option>)}
          </select>
          <Line pts={pts} unit={unit} invert={exOf(S, exId).t === 'assist'} />
          {exOf(S, exId).t === 'assist' && <div className="xs dim">Lower is better: less machine help.</div>}
        </> : <div className="empty small">No exercises logged yet. Finish a workout and it shows up here.</div>}
      </div>

      <div className="eyebrow">Personal records</div>
      <div className="card">
        {Object.values(prs.best).length ? Object.values(prs.best).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 10).map((b, i) => (
          <div key={i} className="row between" style={{ padding: '8px 0', borderTop: i ? '1px solid var(--line)' : undefined }}>
            <span className="small">{exOf(S, b.exId).n}<div className="xs dim">{b.m.label}</div></span>
            <span className="num lime" style={{ fontWeight: 700 }}>{b.m.text(b.v)}<div className="xs dim" style={{ textAlign: 'right', fontWeight: 400 }}>{fmtShort(b.date)}</div></span>
          </div>
        )) : <div className="empty small">Records appear after your first workout.</div>}
      </div>

      <div className="eyebrow">Workouts per week</div>
      <div className="card"><Bars data={weeks} /></div>
    </div>
  );
}
