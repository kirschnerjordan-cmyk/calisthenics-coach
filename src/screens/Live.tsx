import { useEffect, useRef, useState } from 'react';
import { CARDIO_HOW } from '../engine/cardioHow';
import { DemoPlayer, Steps } from '../ui/Demo';
import { createStore, readJSON, writeJSON } from '../engine/tiny';
import { activity, isSpeed, paceText } from '../engine/stats';
import { data, useS } from '../engine/store';
import { ActivityPicker } from './Cardio';
import { fmtD, hms } from '../engine/units';
import { useAwake } from '../ui/sound';
import { Btn, Sheet, Toggle, useNow } from '../ui/kit';
import type { CardioType } from '../engine/types';

/** A cardio session being timed right now. Kept in the browser for accounts, so a reload does not lose it. `who` is the account that started it. */
export interface Live { who?: string; act: CardioType; startedAt: number; pausedAt: number | null; pausedMs: number; gps: boolean; km: number; last: { lat: number; lon: number } | null }
const KEY = 'calicoach-live-v1';
export const live = createStore<Live | null>(readJSON<Live | null>(KEY, null));
/** Guests keep nothing. Clearing is always allowed. */
const keep = (next: Live | null) => { if (!next || data.get().who) writeJSON(KEY, next); };
const put = (next: Live | null) => { live.set(next); keep(next); };
/**
 * A timed session belongs to the account that started it. Called whenever the open account changes: a session left running by
 * someone else on this device is removed, with the position it held, so the next person never sees it.
 */
export function keepLiveFor(who: string | null) { const l = live.get(); if (l && (l.who ?? who) !== who) put(null); }

export const elapsedSec = (l: Live, now = Date.now()) => Math.max(0, Math.round(((l.pausedAt ?? now) - l.startedAt - l.pausedMs) / 1000));

function metres(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Opens the start sheet, runs the clock, and hands the result to the log form on stop. */
export function LiveSheet({ open, initial, onClose, onStop }: { open: boolean; initial?: CardioType; onClose: () => void; onStop: (r: { act: CardioType; km: number; sec: number }) => void }) {
  const l = live.use(), u = useS().settings.units;
  const [act, setAct] = useState<CardioType>(initial || 'run');
  useEffect(() => { if (open && initial) setAct(initial); }, [open, initial]);
  const [gps, setGps] = useState(false);
  const [err, setErr] = useState('');
  const now = useNow(!!l && !l.pausedAt, 500);
  useAwake(!!l?.gps && !l.pausedAt); // distance is only measured while the screen is on
  const watch = useRef<number | null>(null);
  const pausedRef = useRef(false);
  pausedRef.current = !!l?.pausedAt;

  useEffect(() => {
    if (!l?.gps || !('geolocation' in navigator)) return;
    watch.current = navigator.geolocation.watchPosition(
      p => {
        if (pausedRef.current || p.coords.accuracy > 30) return;
        const here = { lat: p.coords.latitude, lon: p.coords.longitude };
        live.set(cur => {
          if (!cur) return cur;
          const step = cur.last ? metres(cur.last, here) : 0;
          const next = step < 3 ? { ...cur, last: cur.last || here } : { ...cur, km: cur.km + step / 1000, last: here };
          keep(next);
          return next;
        });
      },
      e => setErr(e.code === 1 ? 'Location is blocked, so distance will not be tracked. You can type it in when you finish.' : 'Could not get a location. You can type the distance in when you finish.'),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 },
    );
    return () => { if (watch.current != null) navigator.geolocation.clearWatch(watch.current); };
  }, [l?.gps, !!l]);

  const start = () => { setErr(''); put({ who: data.get().who || undefined, act, startedAt: Date.now(), pausedAt: null, pausedMs: 0, gps: gps && activity(act).dist !== 'none' && 'geolocation' in navigator, km: 0, last: null }); };
  const pause = () => l && put({ ...l, pausedAt: Date.now() });
  const resume = () => l && put({ ...l, pausedMs: l.pausedMs + (Date.now() - (l.pausedAt || Date.now())), pausedAt: null, last: null });
  const stop = () => {
    if (!l) return;
    const r = { act: l.act, km: Math.round(l.km * 100) / 100, sec: elapsedSec(l) };
    put(null); onStop(r);
  };
  const [sure, setSure] = useState(false);
  const discard = () => { put(null); setSure(false); onClose(); };

  const how = CARDIO_HOW[act];

  return (
    <Sheet open={open} onClose={onClose} title={l ? 'Session in progress' : 'Start a live session'}>
      {!l ? <>
        <ActivityPicker value={act} onChange={setAct} />
        {activity(act).dist !== 'none' && <Toggle label="Track distance with GPS" on={gps} onChange={setGps} />}
        <p className="small muted">{activity(act).dist === 'none' ? 'You get the time and an estimate of the calories when you finish.' : <>GPS works best outdoors with the screen on, and your location never leaves this device. Without it, you type the distance in when you finish. Keep this page open while you move.</>}</p>
        <Btn kind="pri" block onClick={start}>Start</Btn>
        {how && <section className="livehow" aria-label={`How to do it: ${activity(act).n}`}>
          <DemoPlayer key={how.fig} id={how.fig} label={activity(act).n} />
          <Steps i={how.i} x={how.x} />
        </section>}
      </> : <>
        <p className="display num" role="timer" aria-live="off" style={{ textAlign: 'center', fontSize: 48, margin: '8px 0' }}>{hms(elapsedSec(l, now))}</p>
        <p className="row between line"><span className="muted">{activity(l.act).n}{l.pausedAt ? ' · paused' : ''}</span><b className="num">{l.gps ? fmtD(l.km, u) : activity(l.act).dist === 'none' ? '' : 'Distance on finish'}</b></p>
        {l.gps && <p className="row between line"><span className="muted">{isSpeed(l.act) ? 'Speed' : 'Pace'}</span><b className="num">{paceText(l.act, l.km, elapsedSec(l, now), u)}</b></p>}
        {err && <p className="note info" role="status">{err}</p>}
        <div className="actions col">
          {l.pausedAt ? <Btn kind="pri" block onClick={resume}>Resume</Btn> : <Btn block onClick={pause}>Pause</Btn>}
          <Btn kind="pri" block onClick={stop}>Finish and save</Btn>
          {sure
            ? <><p className="note bad" role="alert">The time{l.gps ? ' and distance' : ''} will be lost.</p><Btn kind="danger" block onClick={discard}>Discard session</Btn><Btn kind="ghost" block onClick={() => setSure(false)}>Keep it</Btn></>
            : <Btn kind="ghost" block onClick={() => setSure(true)}>Discard</Btn>}
        </div>
      </>}
    </Sheet>
  );
}
