import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { auth, rpc } from '../cloud/auth';
import { countMoveRequests, decideMoveRequest, listMoveRequests, youtubeLink, type MoveRequest } from '../cloud/requests';
import { todayStr } from '../engine/dates';
import { buckets, niceMax, runningTotal, sumInto, type Bucket, type Range } from '../engine/buckets';
import { Btn, Header, Seg } from '../ui/kit';

/** Totals only. The server returns these counts and nothing about any one person. */
interface Stats {
  users: number; newUsers7d: number; newUsers30d: number; activeUsers7d: number;
  calLogsAll: number; cardioLogsAll: number; goalsReached: number;
  /** Gym sessions from the Weights tab. Missing until supabase/013 has run; the chart then shows the other two only. */
  gymLogsAll?: number;
  guests?: number; guests7d?: number;
  daily?: Partial<Record<'newUsers' | 'guests' | 'cal' | 'gym' | 'cardio' | 'steps', Record<string, number>>>;
}
interface Series { name: string; cls: 's1' | 's2' | 's3'; v: number[] }

const H = 200, R = 18, T = 14, B = 26;
const n = (x: number) => x.toLocaleString('en-US');

/** A line with a soft fill, or stacked columns, over the same time buckets. Hover, tap or arrow through to read a bar. */
function Plot({ b, series, line, label }: { b: Bucket[]; series: Series[]; line?: boolean; label: string }) {
  const [hit, setHit] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(320);
  // Drawn at its real width, so the labels stay the same size on a phone and a laptop.
  useLayoutEffect(() => {
    const el = box.current!, fit = () => setW(Math.max(240, Math.round(el.clientWidth)));
    fit(); const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const sums = b.map((_, i) => series.reduce((t, s) => t + s.v[i], 0));
  const top = niceMax(Math.max(...sums)), L = 14 + n(top).length * 7, band = (W - L - R) / b.length;
  const x = (i: number) => L + band * (i + 0.5), y = (v: number) => T + (1 - v / top) * (H - T - B);
  const base = y(0), bw = Math.min(24, band * 0.66), last = b.length - 1;
  const every = Math.ceil(b.length / Math.max(3, Math.floor((W - L) / 72)));
  const path = line ? series[0].v.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('') : '';
  const text = (i: number) => `${b[i].long}: ${series.map(s => (series.length > 1 ? `${n(s.v[i])} ${s.name.toLowerCase()}` : n(s.v[i]))).join(', ')}`;
  return (
    <div className="plot" ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={label} onMouseLeave={() => setHit(null)}>
        {[0, top / 2, top].map(v => <g key={v}><path className="axis" d={`M${L} ${y(v)}H${W - R}`} /><text x={L - 8} y={y(v) + 4} textAnchor="end">{n(v)}</text></g>)}
        {b.map((k, i) => ((last - i) % every === 0 ? <text key={k.from} x={x(i)} y={H - 6} textAnchor="middle">{k.label}</text> : null))}
        {line && <><path className="wash" d={`${path}L${x(last)} ${base}L${x(0)} ${base}Z`} /><path className="stroke" d={path} /></>}
        {!line && b.map((k, i) => {
          let low = 0;
          const parts = series.filter(s => s.v[i] > 0);
          return <g key={k.from} className={hit == null || hit === i ? '' : 'dim'}>{parts.map((s, j) => {
            const y1 = y(low) - (j ? 2 : 0), y2 = y(low + s.v[i]); low += s.v[i];
            const h = Math.max(1, y1 - y2), r = j === parts.length - 1 ? Math.min(4, h, bw / 2) : 0, a = x(i) - bw / 2;
            return <path key={s.name} className={s.cls} d={`M${a} ${y1}V${y1 - h + r}Q${a} ${y1 - h} ${a + r} ${y1 - h}H${a + bw - r}Q${a + bw} ${y1 - h} ${a + bw} ${y1 - h + r}V${y1}Z`} />;
          })}</g>;
        })}
        {line && (hit != null || series[0].v[last] > 0) && <circle className="mark" cx={x(hit ?? last)} cy={y(series[0].v[hit ?? last])} r="5" />}
        {b.map((k, i) => <rect key={k.from} className="hit" x={L + band * i} y={T} width={band} height={H - T - B} tabIndex={0} role="img" aria-label={text(i)} onMouseEnter={() => setHit(i)} onFocus={() => setHit(i)} onBlur={() => setHit(null)} onClick={() => setHit(i)} />)}
      </svg>
      {hit != null && <div className={`plot-tip${hit > b.length / 2 ? ' left' : ''}`} style={{ left: `${(x(hit) / W) * 100}%` }} aria-hidden="true">
        <b>{b[hit].long}</b>{series.map(s => <span key={s.name}><i className={s.cls} />{s.name}<em>{n(s.v[hit])}</em></span>)}
      </div>}
    </div>
  );
}

/** One chart card: title, headline number, plot, and the same numbers as a table. */
function ChartCard({ title, big, note, b, series, line, empty }: { title: string; big: string; note: string; b: Bucket[]; series: Series[]; line?: boolean; empty: string }) {
  const none = series.every(s => s.v.every(v => !v));
  return (
    <section className="card chartcard">
      <div className="row between"><div><h2>{title}</h2><p className="small muted">{note}</p></div><b className="bignum">{big}</b></div>
      {series.length > 1 && <ul className="key">{series.map(s => <li key={s.name}><i className={s.cls} />{s.name}</li>)}</ul>}
      <Plot b={b} series={series} line={line} label={`${title}, ${b[0].long} to ${b[b.length - 1].long}`} />
      {none ? <p className="small muted">{empty}</p> : <details><summary>See the numbers</summary>
        <table><thead><tr><th>When</th>{series.map(s => <th key={s.name}>{s.name}</th>)}</tr></thead>
          <tbody>{b.map((k, i) => <tr key={k.from}><td>{k.long}</td>{series.map(s => <td key={s.name}>{n(s.v[i])}</td>)}</tr>).reverse()}</tbody></table>
      </details>}
    </section>
  );
}

/** A ring for a share of a whole, with the numbers written beside it. */
function Ring({ part, whole, children }: { part: number; whole: number; children: ReactNode }) {
  const C = 2 * Math.PI * 42, share = whole ? Math.min(1, part / whole) : 0;
  return (
    <div className="ring">
      <svg viewBox="0 0 100 100" role="img" aria-label={`${Math.round(share * 100)}%`}>
        <circle cx="50" cy="50" r="42" className="track" />
        {share > 0 && <circle cx="50" cy="50" r="42" className="fill" strokeDasharray={`${share * C} ${C}`} transform="rotate(-90 50 50)" />}
        <text x="50" y="57" textAnchor="middle">{Math.round(share * 100)}%</text>
      </svg>
      <div>{children}</div>
    </div>
  );
}

/** Moves people asked for. Build each one, then mark it built or decline it. Shows what was asked, never who asked. */
function MoveRequests() {
  const [items, setItems] = useState<MoveRequest[] | null>(null);
  const [error, setError] = useState('');
  const [total, setTotal] = useState(0);
  const load = useCallback(() => {
    void countMoveRequests().then(r => { if (r.ok) setTotal(r.data || 0); });
    void listMoveRequests().then(r => {
      if (r.ok) { setItems(r.data); setError(''); } else setError(r.error);
    });
  }, []);
  useEffect(load, [load]);
  const decide = (id: string, status: 'built' | 'declined') => {
    void decideMoveRequest(id, status).then(r => { if (r.ok) load(); else setError(r.error); });
  };
  if (!items) return error ? <section className="card"><p className="muted">{error}</p><Btn onClick={load}>Try again</Btn></section> : null;
  return (
    <section className="card requests">
      <h2>Moves people asked for</h2>
      <p className="small muted">{items.length === 0 ? 'Nothing waiting.' : `${n(Math.max(total, items.length))} waiting${total > items.length ? `. The oldest ${n(items.length)} are shown, and the next ones appear as you go` : ''}. Build each one, then mark it built. Declined ones leave the list.`}</p>
      {error && <p className="note info">{error}</p>}
      {items.map(m => (
        <article key={m.id} className="request">
          <p><b>{m.name}</b> <span className="small muted">{m.kind ? `${m.kind} · ` : ''}{new Date(m.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span></p>
          {/* Sent in by strangers: checked again here, so only a YouTube video or a plain JPEG can ever show. */}
          {m.link && youtubeLink(m.link) && <p className="small"><a href={youtubeLink(m.link)!} target="_blank" rel="noopener noreferrer">Watch the video</a></p>}
          {m.image?.startsWith('data:image/jpeg;base64,') && <img src={m.image} alt={`Picture sent for ${m.name}`} style={{ maxWidth: 240, borderRadius: 8, display: 'block' }} />}
          <div className="row">
            <Btn onClick={() => decide(m.id, 'built')}>Built</Btn>
            <Btn onClick={() => decide(m.id, 'declined')}>Decline</Btn>
          </div>
        </article>
      ))}
    </section>
  );
}

const RANGES: [Range, string][] = [['30d', '30 days'], ['12w', '12 weeks'], ['12m', '12 months']];
const SPAN: Record<Range, string> = { '30d': 'per day', '12w': 'per week', '12m': 'per month' };

export default function Admin() {
  const { id } = auth.use();
  const [stats, setStats] = useState<Stats | null>(null);
  const [state, setState] = useState<'loading' | 'denied' | 'error' | 'ready'>('loading');
  const [range, setRange] = useState<Range>('30d');

  const load = useCallback(() => {
    if (!id) { setState('denied'); return; }
    setState('loading');
    void rpc<Stats | null>('admin_stats').then(r => {
      if (auth.get().id !== id) return;
      if (!r.ok) setState('error');
      else if (!r.data) setState('denied');
      else { setStats(r.data); setState('ready'); }
    });
  }, [id]);
  useEffect(load, [load]);

  const b = buckets(range, todayStr()), d = stats?.daily || {};
  const users = sumInto(b, d.newUsers), cal = sumInto(b, d.cal), gym = sumInto(b, d.gym), cardio = sumInto(b, d.cardio), steps = sumInto(b, d.steps), guests = sumInto(b, d.guests);
  const total = (v: number[]) => v.reduce((a, c) => a + c, 0);
  return (
    <main className="screen admin">
      <Header title="Admin" sub="Totals only. You can’t see what any one person logged." />
      {state === 'loading' && !stats && <p className="muted">Loading the charts…</p>}
      {state === 'denied' && <p className="muted">This page is only for the admin account.</p>}
      {state === 'error' && <div className="card"><p className="muted">Couldn’t load the charts. Check your connection.</p><Btn onClick={load}>Try again</Btn></div>}
      {stats && state !== 'denied' && state !== 'error' && <>
        <MoveRequests />
        <Seg label="Time shown" value={range} onChange={setRange} options={RANGES} />
        <div className="charts">
          <ChartCard title="Total accounts" big={n(stats.users)} note={`${stats.newUsers7d ? `+${n(stats.newUsers7d)}` : 'None new'} in the last 7 days`} line b={b} empty="No accounts yet."
            series={[{ name: 'Accounts', cls: 's1', v: runningTotal(users, stats.users) }]} />
          <ChartCard title="New accounts" big={`+${n(total(users))}`} note={SPAN[range]} b={b} empty="Nobody signed up in this time."
            series={[{ name: 'New accounts', cls: 's1', v: users }]} />
          <ChartCard title="Guest devices" big={n(stats.guests || 0)} note={`new ${SPAN[range]} · ${n(stats.guests7d || 0)} seen in the last 7 days`} b={b} empty="No new guest devices in this time."
            series={[{ name: 'New devices', cls: 's2', v: guests }]} />
          <ChartCard title="Workouts logged" big={n(total(cal) + total(gym) + total(cardio))} note={`${SPAN[range]} · ${n(stats.calLogsAll + (stats.gymLogsAll || 0) + stats.cardioLogsAll)} all time`} b={b} empty="No workouts logged in this time. Bars appear with the first one."
            series={[{ name: 'Bodyweight', cls: 's1', v: cal }, ...(stats.gymLogsAll === undefined ? [] : [{ name: 'Gym', cls: 's2' as const, v: gym }]), { name: 'Cardio', cls: 's3', v: cardio }]} />
          <ChartCard title="Skill steps reached" big={n(total(steps))} note={`${SPAN[range]} · ${n(stats.goalsReached)} all time`} b={b} empty="No steps marked done in this time. Steps set during sign-up don’t count."
            series={[{ name: 'Steps', cls: 's2', v: steps }]} />
          <section className="card chartcard">
            <h2>Active in the last 7 days</h2>
            <Ring part={stats.activeUsers7d} whole={stats.users}><b className="bignum">{n(stats.activeUsers7d)} of {n(stats.users)}</b><p className="small muted">accounts signed in or saved something</p></Ring>
          </section>
        </div>
      </>}
    </main>
  );
}
