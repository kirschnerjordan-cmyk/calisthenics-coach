import { useStore } from '../engine/store';
import { addDays, fmtShort, sundayOf, todayStr } from '../engine/dates';
import { computePRs, goalWords, skillLevels, weekGoals } from '../engine/training';
import { allSkillKeys, exOf, skillDef } from '../engine/library';
import { kmTo, r1 } from '../engine/units';
import { Btn, Header, Icon, Ring, toast } from '../ui/kit';
import type { State } from '../engine/types';

export function accolades(S: State, ws: string, unit: 'km' | 'mi') {
  const we = addDays(ws, 6), out: string[] = [];
  computePRs(S).events.filter(e => e.date >= ws && e.date <= we).forEach(e => { const n = `New record: ${exOf(S, e.exId).n}`; if (!out.includes(n)) out.push(n); });
  allSkillKeys(S).forEach(k => skillLevels(S, k).forEach(l => { if (l.done && l.date! >= ws && l.date! <= we) out.push(`Reached ${skillDef(S, k)!.n}: ${l.n}`); }));
  const runs = S.running.runs.filter(r => r.date >= ws && r.date <= we);
  if (runs.length) { const km = runs.reduce((t, r) => t + (+r.km || 0), 0); out.push(S.community?.hideRun ? `Ran ${runs.length} time${runs.length > 1 ? 's' : ''}` : `Ran ${r1(kmTo(km, unit))} ${unit} in ${runs.length} run${runs.length > 1 ? 's' : ''}`); }
  return out;
}

/** Text that leaves the phone. Percentages only, never reps, seconds or weights. */
export function shareText(S: State, ws: string, unit: 'km' | 'mi') {
  const g = weekGoals(S, ws), ac = accolades(S, ws, unit);
  return [`My week in Calisthenics Coach (${fmtShort(ws)}–${fmtShort(addDays(ws, 6))})`, g.overall != null ? `${g.overall}% of my weekly goals` : '',
    ...g.list.slice(0, 4).map(x => `${x.n}: ${goalWords(x.pct)}`), ...ac.slice(0, 4)].filter(Boolean).join('\n');
}

export default function Social() {
  const S = useStore(s => s.S), update = useStore(s => s.update);
  const unit = (S.running.unit || 'km') as 'km' | 'mi';
  const ws = sundayOf(todayStr()), g = weekGoals(S, ws), ac = accolades(S, ws, unit);
  const share = async () => {
    const text = shareText(S, ws, unit);
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(text); toast('Copied. Paste it anywhere.'); } catch { toast('Sharing isn’t available here.'); }
  };
  return (
    <div>
      <Header title="Community" purpose="Share wins with friends. Only percentages of your goals are shown, never your numbers." />
      <div className="card hero row" style={{ gap: 18 }}>
        <Ring pct={(g.overall || 0) / 100} size={120} stroke={11} label={`${g.overall ?? 0}% of weekly goals`}>
          <div><div className="num" style={{ fontSize: 30, fontWeight: 800 }}>{g.overall ?? '—'}<span className="small">%</span></div><div className="xs muted">of goals</div></div>
        </Ring>
        <div className="grow">
          <span className="tag">This week so far</span>
          <div className="small muted" style={{ margin: '10px 0 12px' }}>{fmtShort(ws)}–{fmtShort(addDays(ws, 6))} · goals come from your planned workouts</div>
          <Btn kind="pri sm" onClick={share}><Icon n="share" size={16} /> Share</Btn>
        </div>
      </div>

      {g.list.length > 0 && <>
        <div className="eyebrow">Weekly goals</div>
        <div className="card">
          {g.list.map(x => (
            <div key={x.id} style={{ margin: '4px 0 14px' }}>
              <div className="row between small"><span>{x.n}</span><span className={x.pct >= 100 ? 'lime' : 'muted'}>{goalWords(x.pct)}</span></div>
              <div className="bar" style={{ marginTop: 6 }}><i style={{ width: `${Math.min(100, x.pct)}%` }} /></div>
            </div>
          ))}
          <div className="xs dim">Only these percentages are ever shared. Your reps, holds and weights stay private.</div>
        </div>
      </>}

      <div className="eyebrow">Accolades this week</div>
      <div className="card">
        {ac.length ? ac.map((a, i) => <div key={i} className="small" style={{ padding: '6px 0' }}><span className="lime">★</span> {a}</div>) : <div className="small muted">None yet this week. New records, skill levels and runs show up here.</div>}
        <label className="row between" style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--line)' }}>
          <span className="small">Show run distances to friends</span>
          <input type="checkbox" checked={!S.community?.hideRun} onChange={e => update(s => { s.community = { ...(s.community || {}), hideRun: !e.target.checked }; })} style={{ width: 22, height: 22, accentColor: 'var(--lime)' }} />
        </label>
      </div>

      <div className="eyebrow">Friends</div>
      <div className="card">
        <div className="row between"><b>You</b><span className="num lime">{g.overall ?? '—'}%</span></div>
        <p className="small muted" style={{ marginBottom: 0 }}>No friends yet. Adding friends, comparing and posting publicly arrive in the next phase, once accounts are on. Until then nothing leaves your phone unless you tap Share.</p>
      </div>

      <div className="eyebrow">Benchmarks</div>
      <div className="card small muted">No peer data yet. Once testing adds data, this shows where your best sets sit among people with similar experience, body weight and age. Groups need at least 20 people, and nobody is ever named.</div>
    </div>
  );
}
