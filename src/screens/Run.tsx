import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useStore } from '../engine/store';
import { addDays, fmt, fmtShort, sundayOf, todayStr, uid } from '../engine/dates';
import { hms, kmTo, MI_KM, pace, parseHMS, r1, r2, toKm, unitKm, type DistUnit } from '../engine/units';
import { processTrack, runPart, runRecords, type Pause, type Pt } from '../engine/run';
import { Bars, Btn, Header, Icon, Seg, Sheet, Stat, toast, useNow } from '../ui/kit';
import { PERIODS, periodStart, type Period } from './Progress';
import type { Run } from '../engine/types';

function useUnit(): [DistUnit, (u: DistUnit) => void, boolean] {
  const S = useStore(s => s.S), prefs = useStore(s => s.prefs), setPrefs = useStore(s => s.setPrefs);
  const base = (S.running.unit || 'km') as DistUnit;
  const u = prefs.runView && prefs.runView !== base ? prefs.runView : base;
  return [u, (v: DistUnit) => setPrefs({ runView: v === base ? null : v }), u !== base];
}

function volume(runs: Run[], p: Period, u: DistUnit) {
  const t = todayStr(); const L: { a: string; b: string; l: string }[] = [];
  if (p === 'week') for (let i = 6; i >= 0; i--) { const d = addDays(t, -i); L.push({ a: d, b: d, l: fmt(d, { weekday: 'narrow' }) }); }
  else if (p === 'month' || p === '3m') { const n = p === 'month' ? 5 : 13, wk = sundayOf(t); for (let i = n - 1; i >= 0; i--) { const ws = addDays(wk, -7 * i); L.push({ a: ws, b: addDays(ws, 6), l: fmtShort(ws) }); } }
  else { const ms = (k: number) => { const d = new Date(+t.slice(0, 4), +t.slice(5, 7) - 1 + k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`; };
    for (let i = 5; i >= 0; i--) { const a = ms(-i); L.push({ a, b: addDays(ms(-i + 1), -1), l: fmt(a, { month: 'short' }) }); } }
  const by = p === 'week' ? 'day' : p === 'month' || p === '3m' ? 'week' : 'month';
  return { by, data: L.map(x => ({ l: x.l, v: r1(kmTo(runs.filter(r => r.date >= x.a && r.date <= x.b).reduce((t, r) => t + (+r.km || 0), 0), u)) })) };
}

export function RunTab() {
  const S = useStore(s => s.S);
  const nav = useNavigate();
  const [u, setU, overridden] = useUnit();
  const [period, setPeriod] = useState<Period>('all');
  const [logOpen, setLogOpen] = useState(false);
  const runs = S.running.runs.filter(r => r.date >= periodStart(period));
  const total = runs.reduce((t, r) => t + (+r.km || 0), 0);
  const longest = runs.reduce((m, r) => Math.max(m, runPart(r).km), 0);
  const paces = runs.filter(r => !r.needsReview).map(r => { const k = u === 'mi' ? '1 mi' : '1 km'; if (r.bests?.[k]) return r.bests[k]; const p = runPart(r); return p.km + 1e-4 >= unitKm(u) && p.sec ? p.sec / kmTo(p.km, u) : null; }).filter(Boolean) as number[];
  const best = paces.length ? Math.min(...paces) : null;
  const recs = runRecords(S.running.runs);
  const vol = volume(S.running.runs, period, u);

  return (
    <div>
      <Header title="Run" purpose="Track a run with GPS, or log one you already did." />
      <Btn kind="pri xl block" onClick={() => nav('/run/live')}><Icon n="play" /> Start a run</Btn>
      <div className="grid2" style={{ margin: '8px 0 14px' }}>
        <Btn kind="sm" onClick={() => setLogOpen(true)}><Icon n="plus" size={16} /> Log a run</Btn>
        <Btn kind="sm" onClick={() => nav('/run/history')}>Run history ({S.running.runs.length})</Btn>
      </div>
      <div className="row between" style={{ marginBottom: 12 }}>
        <span className="small">Show in<div className="xs muted">Only this tab{overridden ? ` · Profile default is ${S.running.unit || 'km'}` : ''}</div></span>
        <div style={{ width: 140 }}><Seg value={u} options={[['mi', 'mi'], ['km', 'km']]} onChange={setU} label="Distance unit for this tab" /></div>
      </div>
      <Seg value={period} options={PERIODS} onChange={setPeriod} label="Period" />

      {!S.running.runs.length && <div className="note info" style={{ marginTop: 12 }}>No runs yet. Tap Start a run to track one with GPS, or log a run you already did.</div>}
      <div className="grid2" style={{ marginTop: 12 }}>
        <Stat v={runs.length} l="Runs" />
        <Stat v={r1(kmTo(total, u))} unit={u} l="Total distance" accent />
        <Stat v={r2(kmTo(longest, u))} unit={u} l="Longest run" />
        <Stat v={best ? pace(best) : '—'} unit={best ? `/${u}` : undefined} l="Best pace" />
      </div>

      <div className="eyebrow">Distance by {vol.by} ({u})</div>
      <div className="card"><Bars data={vol.data} unit={u} /></div>

      <div className="eyebrow">Personal records · same distance only</div>
      <div className="card">
        {Object.keys(recs).length ? Object.entries(recs).map(([n, r], i) => (
          <div key={n} className="row between" style={{ padding: '8px 0', borderTop: i ? '1px solid var(--line)' : undefined }}>
            <span className="small">{n}<div className="xs dim">{r.how} · {fmtShort(r.run.date)}</div></span><span className="num lime" style={{ fontWeight: 700 }}>{hms(r.t)}</span>
          </div>
        )) : <div className="small muted">Records appear after a run of at least 1 km.</div>}
      </div>
      <LogRunSheet open={logOpen} onClose={() => setLogOpen(false)} u={u} />
    </div>
  );
}

function LogRunSheet({ open, onClose, u }: { open: boolean; onClose: () => void; u: DistUnit }) {
  const update = useStore(s => s.update);
  const [f, setF] = useState({ date: todayStr(), env: 'outdoor', rk: '', rt: '', wk: '', wt: '', note: '' });
  const set = (k: string, v: string) => setF(x => ({ ...x, [k]: v }));
  const save = () => {
    const rk = +f.rk > 0 ? toKm(+f.rk, u) : 0, wk = +f.wk > 0 ? toKm(+f.wk, u) : 0, rt = parseHMS(f.rt), wt = parseHMS(f.wt);
    if (!rk && !wk) { toast(`Enter a running or walking distance in ${u}`); return; }
    const sec = (rk && !rt) || (wk && !wt) ? null : (rt || 0) + (wt || 0);
    const r: Run = { id: uid(), date: f.date, km: rk + wk, sec, src: 'manual', env: f.env as any, note: f.note, vis: 'private' };
    if (wk) r.mw = { runKm: rk, runSec: rt, walkKm: wk, walkSec: wt };
    update(s => { s.running.runs.push(r); }); toast('Run saved'); onClose(); setF({ ...f, rk: '', rt: '', wk: '', wt: '', note: '' });
  };
  const part = (t: string, k: string, tk: string) => <>
    <div className="eyebrow">{t} <span style={{ textTransform: 'none', letterSpacing: 0 }}>· optional</span></div>
    <div className="grid2"><div className="field"><label htmlFor={k}>Distance ({u})</label><input id={k} className="inp num" inputMode="decimal" placeholder="e.g. 2" value={(f as any)[k]} onChange={e => set(k, e.target.value)} /></div>
      <div className="field"><label htmlFor={tk}>Time (mm:ss)</label><input id={tk} className="inp num" inputMode="numeric" placeholder="mm:ss" value={(f as any)[tk]} onChange={e => set(tk, e.target.value)} /></div></div>
  </>;
  return (
    <Sheet open={open} onClose={onClose} title="Log a run">
      <Seg value={f.env} options={[['outdoor', 'Outdoor'], ['treadmill', 'Treadmill']]} onChange={v => set('env', v)} label="Where" />
      <div className="field" style={{ marginTop: 12 }}><label htmlFor="rd">Date</label><input id="rd" type="date" className="inp" value={f.date} onChange={e => set('date', e.target.value)} /></div>
      {part('Running', 'rk', 'rt')}{part('Walking', 'wk', 'wt')}
      <p className="xs muted">Fill in one or both. Records and pace use only the running part.</p>
      <div className="field"><label htmlFor="rn">Note (optional)</label><input id="rn" className="inp" value={f.note} onChange={e => set('note', e.target.value)} placeholder="How it felt" /></div>
      <Btn kind="pri xl block" onClick={save}>Save run</Btn>
    </Sheet>
  );
}

export function RunHistory() {
  const S = useStore(s => s.S); const nav = useNavigate(); const [u] = useUnit();
  const runs = S.running.runs.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  return (
    <div>
      <Header title="Run history" back={() => nav('/run')} purpose={`${runs.length} run${runs.length === 1 ? '' : 's'}, newest first`} />
      {!runs.length && <div className="card empty">No runs yet.</div>}
      {runs.map(r => (
        <div key={r.id} className="li">
          <span style={{ width: 44, textAlign: 'center' }}><div className="num" style={{ fontWeight: 700 }}>{fmt(r.date, { day: 'numeric' })}</div><div className="xs muted">{fmt(r.date, { month: 'short' })}</div></span>
          <span className="grow"><div className="t num">{r2(kmTo(r.km, u))} {u}{r.sec ? ` · ${hms(r.sec)}` : ''}</div>
            <div className="s">{r.src === 'gps' ? 'GPS' : r.env === 'treadmill' ? 'Treadmill' : 'Manual'}{r.mw ? ` · ${r2(kmTo(r.mw.walkKm, u))} ${u} walking` : ''}{r.sec && r.km ? ` · ${pace(r.sec / kmTo(r.km, u))} /${u}` : ''}{r.needsReview ? ' · needs review' : ''}</div></span>
        </div>
      ))}
    </div>
  );
}

// ---------- live GPS run ----------
export function RunLive() {
  const nav = useNavigate(); const update = useStore(s => s.update); const [u] = useUnit();
  const [state, setState] = useState<'ready' | 'running' | 'paused'>('ready');
  const [err, setErr] = useState('');
  const pts = useRef<Pt[]>([]), pauses = useRef<Pause[]>([]), t0 = useRef(0), watch = useRef<number | null>(null), lock = useRef<any>(null);
  const [acc, setAcc] = useState<number | null>(null);
  const now = useNow(1000);
  useEffect(() => () => { if (watch.current != null) navigator.geolocation.clearWatch(watch.current); lock.current?.release?.(); }, []);

  const start = async () => {
    if (!('geolocation' in navigator)) { setErr('This device has no location service.'); return; }
    t0.current = Date.now(); pts.current = []; pauses.current = []; setState('running');
    try { lock.current = await (navigator as any).wakeLock?.request('screen'); } catch { /* screen may sleep */ }
    watch.current = navigator.geolocation.watchPosition(p => {
      setAcc(Math.round(p.coords.accuracy)); setErr('');
      if (p.coords.accuracy > 50) return; // too inaccurate to use
      pts.current.push({ la: p.coords.latitude, lo: p.coords.longitude, el: p.coords.altitude, t: p.timestamp, acc: p.coords.accuracy });
    }, e => { if (e.code === 1) setErr('Location permission is off. Allow it in your browser settings to track runs.'); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  };
  const pause = () => { pauses.current.push({ a: Date.now(), b: null }); setState('paused'); };
  const resume = () => { const p = pauses.current[pauses.current.length - 1]; if (p) p.b = Date.now(); setState('running'); };
  const finish = () => {
    if (state === 'paused') resume();
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current); lock.current?.release?.();
    const tr = processTrack(pts.current, pauses.current);
    if (tr.km < 0.05) { toast('Too short to save (under 50 m).'); nav('/run'); return; }
    const run: Run = { id: uid(), date: todayStr(), km: tr.km, sec: tr.sec, src: 'gps', env: 'outdoor', vis: 'private', splitsKm: tr.splitsKm, splitsMi: tr.splitsMi, bests: tr.bests, moving: tr.moving, elevGain: tr.elevGain, needsReview: tr.needsReview };
    update(s => { s.running.runs.push(run); }); toast(`Saved ${r2(kmTo(tr.km, u))} ${u}`); nav('/run/history');
  };

  const live = state === 'ready' ? null : processTrack(pts.current, pauses.current.map(p => ({ a: p.a, b: p.b ?? now })));
  const paused = pauses.current.reduce((t, p) => t + ((p.b ?? (state === 'paused' ? now : p.a)) - p.a), 0);
  const el = state === 'ready' ? 0 : Math.max(0, (now - t0.current - paused) / 1000);
  const dist = live ? kmTo(live.km, u) : 0;

  return (
    <div style={{ minHeight: '80dvh', display: 'flex', flexDirection: 'column' }}>
      <Header title={state === 'ready' ? 'Ready' : state === 'paused' ? 'Paused' : 'Running'} back={state === 'ready' ? () => nav('/run') : undefined} purpose="GPS is used for distance and pace only. No map or location is saved." />
      {err && <div className="note warn">{err}</div>}
      <motion.div className="card glow" style={{ textAlign: 'center', padding: '28px 16px' }} animate={{ borderColor: state === 'running' ? 'rgba(198,255,61,.6)' : 'rgba(61,231,255,.4)' }}>
        <div className="num" style={{ fontSize: 72, fontWeight: 800, lineHeight: 1, letterSpacing: '-.02em' }}>{dist.toFixed(2)}</div>
        <div className="muted">{u === 'mi' ? 'miles' : 'kilometres'}</div>
        <div className="grid2" style={{ marginTop: 22 }}>
          <div><div className="num" style={{ fontSize: 28, fontWeight: 700 }}>{hms(el)}</div><div className="xs muted">Time</div></div>
          <div><div className="num" style={{ fontSize: 28, fontWeight: 700 }}>{dist > 0.05 ? pace(el / dist) : '—'}</div><div className="xs muted">Avg pace /{u}</div></div>
        </div>
        {live && live.splitsKm.length > 0 && <div className="xs muted" style={{ marginTop: 14 }}>Last full {u}: {(() => { const sp = (u === 'mi' ? live.splitsMi : live.splitsKm).filter(s => !s.partial); return sp.length ? hms(sp[sp.length - 1].sec) : '—'; })()}</div>}
        {acc != null && <div className="xs dim" style={{ marginTop: 8 }}>GPS accuracy ±{acc} m{acc > 50 ? ' (waiting for a better signal)' : ''}</div>}
      </motion.div>
      <div style={{ marginTop: 'auto' }}>
        {state === 'ready' && <Btn kind="pri xl block" onClick={start}><Icon n="play" /> Start</Btn>}
        {state !== 'ready' && <div className="grid2">
          {state === 'running' ? <Btn kind="xl" onClick={pause}><Icon n="pause" /> Pause</Btn> : <Btn kind="cy xl" onClick={resume}><Icon n="play" /> Resume</Btn>}
          <Btn kind="pri xl" onClick={finish}>Finish</Btn>
        </div>}
        <p className="xs dim" style={{ textAlign: 'center' }}>Keep this screen open while you run. {MI_KM && ''}</p>
      </div>
    </div>
  );
}
