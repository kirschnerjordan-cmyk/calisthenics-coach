import { useEffect, useRef, useState } from 'react';
import { riskOfEx } from '../engine/waivers';
import { RiskGate } from './Waiver';
import demos from '../data/demos.json';
import { demoName, hasDemo, inLibrary } from '../engine/demo';
import { exOf } from '../engine/library';
import { useS } from '../engine/store';
import { doneSets } from '../engine/training';
import { fmtShort } from '../engine/dates';
import { fmtW, repsText } from '../engine/units';
import type { SetLog } from '../engine/types';
import { Icon, IconBtn, Sheet } from './kit';

export { hasDemo };

// How-to visuals. Every exercise has a moving 3D figure (how to do it) and a standing picture beside it (what it works).
// Both colour the main muscles only: the darker the red, the harder that muscle works.
// The figure lives in public/fig and loads only when the first one is opened; a still shows until then, and offline.

interface Phase { c: string; m: Record<string, number> }
interface DemoData { ph: Phase[]; note?: string; /** The figure whose muscle picture this one shares. */ map?: string }
const EXD = demos.ex as unknown as Record<string, DemoData>;
const MUS = demos.mus as Record<string, string>;

const BASE = import.meta.env.BASE_URL + 'fig/';
/** Change this when anything in public/fig changes, so phones fetch the new files. */
const VER = '19';
export const pic = (kind: 'stills' | 'thumbs' | 'maps', id: string) => `${BASE}${kind}/${id}.webp?v=${VER}`;

interface Handle { detach(): void; view(v: string): void; pause(p: boolean): void; slow(s: number): void; zoom(f: number): void }
interface FigureApi {
  load(): Promise<boolean>; has(id: string): boolean;
  attach(host: HTMLElement, o: { id: string; ph: Phase[]; paused: boolean; speed: number; onFrame: (f: number, m: Record<string, number>) => void; onTurn: () => void }): Handle;
}
const api = () => (window as unknown as { Figure?: FigureApi }).Figure;
const script = (name: string) => new Promise<void>((ok, bad) => {
  const s = document.createElement('script');
  s.src = `${BASE}${name}?v=${VER}`; s.async = false;
  s.onload = () => ok(); s.onerror = () => { s.remove(); bad(new Error(name)); };
  document.head.appendChild(s);
});
let loading: Promise<boolean> | null = null, more: Promise<boolean> | null = null;
/** Loads the figure once. Resolves false when the device or connection can't. */
function loadFigure(id: string): Promise<boolean> {
  const core = (loading ||= (api() ? Promise.resolve() : Promise.all(['three.min.js', 'body.js', 'moves.js', 'figure.js'].map(script)).then(() => undefined))
    .then(() => api()!.load()).catch(() => false).then(ok => { if (!ok) loading = null; return ok; }));
  if (!inLibrary(id)) return core;
  // The moves of the weights library are a second file, fetched the first time one is opened.
  return core.then(ok => ok && (more ||= script('moves2.js').then(() => true, () => { more = null; return false; })));
}

/** The browser asks to save data (a setting on phones), so the 3D figure waits for a tap. One tap is enough until the app is reloaded. */
let tapped = false;
const wait = () => !tapped && !api() && !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

/** Main muscles, hardest working first. */
function peaks(d: DemoData): [string, number][] {
  const m: Record<string, number> = {};
  for (const p of d.ph) for (const k in p.m) m[k] = Math.max(m[k] || 0, p.m[k]);
  return Object.entries(m).filter(([k]) => MUS[k]).sort((a, b) => b[1] - a[1]);
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const level = (v: number) => (v >= .85 ? 'l3' : v >= .62 ? 'l2' : 'l1');
const listOf = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

const VIEWS: [string, string][] = [['q', '3D'], ['side', 'Side'], ['front', 'Front'], ['back', 'Back']];

/** Shown wherever a move has no figure of its own. A near match is never shown in its place. */
export const NoVideo = () => <p className="note info novideo">No video yet.</p>;

/** The moving figure with the muscle picture beside it. */
export function DemoPlayer({ id, label }: { id: string; label?: string }) {
  const [lib, setLib] = useState<Record<string, DemoData> | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0);
  const need = !EXD[id];
  useEffect(() => {
    if (!need) return;
    let live = true; setFailed(false);
    import('../data/libfigs.json').then(m => { if (live) setLib(m.default as unknown as Record<string, DemoData>); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [need, again]);
  const d = EXD[id] || lib?.[id];
  if (d) return <Player id={id} label={label} d={d} />;
  return (
    <figure className="demo" data-demo={id} data-state={failed ? 'fail' : 'load'}>
      <div className="demo-pair"><div className="demo-stage">
        <img src={pic('stills', id)} alt={`${label || demoName(id)}: position`} width={360} height={260} />
        {failed ? <button type="button" className="demo-msg" onClick={() => setAgain(again + 1)}>Animation didn’t load · Try again</button> : <span className="demo-msg" role="status">Loading…</span>}
      </div></div>
    </figure>
  );
}
function Player({ id, label, d }: { id: string; label?: string; d: DemoData }) {
  const host = useRef<HTMLDivElement>(null), h = useRef<Handle | null>(null), bars = useRef<Record<string, HTMLElement | null>>({});
  const [st, setSt] = useState<'load' | 'on' | 'fail' | 'tap'>(() => (wait() ? 'tap' : 'load'));
  const [view, setView] = useState<string | null>('q');
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [slow, setSlow] = useState(false);
  const [phase, setPhase] = useState(0);
  const [tries, setTries] = useState(0);
  const [big, setBig] = useState(false);
  const first = useRef({ paused, slow });
  first.current = { paused, slow };
  useEffect(() => {
    if (wait()) { setSt('tap'); return; }
    let live = true; setSt('load'); setPhase(0); setView('q');
    void loadFigure(id).then(ok => {
      if (!live || !host.current) return;
      if (!ok || !api()!.has(id)) { setSt('fail'); return; }
      h.current = api()!.attach(host.current, {
        id, ph: d.ph, paused: first.current.paused, speed: first.current.slow ? .5 : 1, onTurn: () => setView(null),
        onFrame: (f, m) => {
          setPhase(Math.min(d.ph.length - 1, Math.max(0, Math.round(f))));
          for (const k in bars.current) { const b = bars.current[k]; if (b) { const v = m[k] || 0; b.style.width = `${Math.round(v * 100)}%`; b.className = level(v); } }
        },
      });
      setSt('on');
    });
    return () => { live = false; h.current?.detach(); h.current = null; };
  }, [id, tries]);
  useEffect(() => {
    if (!big) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); setBig(false); } };
    document.addEventListener('keydown', key, true);
    return () => document.removeEventListener('keydown', key, true);
  }, [big]);
  const S = useS(), shown = demoName(id), name = label || (exOf(S, id).n === id ? shown : exOf(S, id).n), top = peaks(d), stretch = /^(stretch_|x_.*split|middle_split|pancake)/.test(id), word = stretch ? 'Muscles stretched' : 'Muscles worked';
  return (
    <figure className="demo" data-demo={id} data-state={st}>
      <div className="demo-pair">
        <div className={`demo-stage${big ? ' big' : ''}`}>
          <img src={pic('stills', id)} alt={st === 'on' ? '' : `${name}: position`} width={360} height={260} hidden={st === 'on'} />
          <div className="demo-host" ref={host} role="img" aria-label={`${name}: animated demonstration`} />
          {st === 'load' && <span className="demo-msg" role="status">Loading…</span>}
          {st === 'tap' && <button type="button" className="demo-msg" onClick={() => { tapped = true; setTries(tries + 1); }}>Data saver is on · Tap to load the 3D figure</button>}
          {st === 'fail' && <button type="button" className="demo-msg" onClick={() => setTries(tries + 1)}>Animation didn’t load · Try again</button>}
          {st === 'on' && <div className="demo-ctl">
            <IconBtn n={paused ? 'play' : 'pause'} label={paused ? 'Play the animation' : 'Pause the animation'} onClick={() => { h.current?.pause(!paused); setPaused(!paused); }} />
            {big && <><IconBtn n="minus" label="Zoom out" onClick={() => h.current?.zoom(1 / 1.4)} /><IconBtn n="plus" label="Zoom in" onClick={() => h.current?.zoom(1.4)} /></>}
            <IconBtn n={big ? 'x' : 'full'} label={big ? 'Close full screen' : 'Full screen'} onClick={() => setBig(!big)} />
          </div>}
        </div>
        <div className="demo-map">
          <b>{word}</b>
          <img src={pic('maps', d.map || id)} alt={`Front and back of the body. ${stretch ? 'Stretches' : 'Works'} ${listOf(top.map(([k]) => MUS[k]))}.`} width={376} height={379} loading="lazy" />
          <span className="demo-key small muted"><i className="l1" /><i className="l2" /><i className="l3" />{stretch ? 'Darker stretches more' : 'Darker works harder'}</span>
        </div>
      </div>
      {st === 'on' && <div className="demo-views" role="radiogroup" aria-label="Camera">
        {VIEWS.map(([v, n]) => <button key={v} type="button" role="radio" aria-checked={v === view} className={v === view ? 'on' : ''} onClick={() => { setView(v); h.current?.view(v); }}>{n}</button>)}
        <button type="button" aria-pressed={slow} className={slow ? 'on' : ''} onClick={() => { h.current?.slow(slow ? 1 : .5); setSlow(!slow); }}>Slow</button>
      </div>}
      <figcaption>
        <span className="demo-cap">{d.ph[Math.min(phase, d.ph.length - 1)].c}</span>
        <ul className="demo-mus" aria-label={word}>{top.map(([k, v]) => <li key={k}><span>{cap(MUS[k])}</span><span className="demo-bar"><i ref={e => { bars.current[k] = e; }} className={level(v)} style={{ width: `${Math.round(v * 100)}%` }} /></span></li>)}</ul>
        {d.note && <span className="small muted">{d.note}</span>}
        <span className="demo-credit">3D body adapted from <a href="#/licenses">Écorché by Charleeh, BodyParts3D and Z-Anatomy</a>, CC BY-SA 4.0</span>
      </figcaption>
    </figure>
  );
}

/** A small picture of the exercise. With `onOpen` it becomes a button that opens the how-to. */
export function Thumb({ id, onOpen }: { id: string | null | undefined; onOpen?: () => void }) {
  const S = useS();
  if (!hasDemo(id)) return null;
  const img = <img src={pic('thumbs', id)} alt="" width={72} height={52} loading="lazy" decoding="async" />;
  return onOpen ? <button type="button" className="thumb" aria-label={`How to do ${exOf(S, id).n === id ? demoName(id) : exOf(S, id).n}`} onClick={onOpen}>{img}</button> : <span className="thumb">{img}</span>;
}

/** Written steps and common mistakes. */
export function HowToText({ id, open }: { id: string; open?: boolean }) {
  const ex = exOf(useS(), id);
  return <Steps i={ex.i} x={ex.x} open={open} />;
}
export function Steps({ i, x, open }: { i?: string[]; x?: string[]; open?: boolean }) {
  if (!i?.length && !x?.length) return null;
  return (
    <details open={open}>
      <summary>How to do it</summary>
      {i?.length ? <ol>{i.map((t, n) => <li key={n}>{t}</li>)}</ol> : null}
      {x?.length ? <><p className="small muted">Common mistakes</p><ul>{x.map((t, n) => <li key={n}>{t}</li>)}</ul></> : null}
    </details>
  );
}
/** The last times an exercise or stretch was done. */
export function PastList({ rows }: { rows: { date: string; text: string }[] }) {
  return (
    <section aria-label="History">
      <h3>History</h3>
      {rows.length ? rows.map((r, i) => <div key={i} className="row between line"><span>{fmtShort(r.date)}</span><span className="small muted num right grow">{r.text}</span></div>)
        : <p className="small muted">Nothing logged yet.</p>}
    </section>
  );
}
/** The full how-to for one exercise: the figure, the steps and the mistakes. */
export function HowToSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const S = useS();
  if (!id) return null;
  const past = S.logs.flatMap(l => l.entries.filter(e => e.exId === id && doneSets(e).length).map(e => ({ date: l.date, sets: doneSets(e) })))
    .sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 10);
  const one = (s: SetLog) => [s.sec ? `${s.sec} s` : s.reps != null && s.reps !== '' ? repsText(s.reps) : 'done', s.kg ? fmtW(+s.kg, S.settings.units) : '', s.assistKg ? `${fmtW(+s.assistKg, S.settings.units)} help` : ''].filter(Boolean).join(' · ');
  return (
    <Sheet open onClose={onClose} title={exOf(S, id).n}>
      <RiskGate kinds={riskOfEx(id)} onBack={onClose}>
        {hasDemo(id) ? <DemoPlayer id={id} /> : <NoVideo />}<HowToText id={id} open />
        <PastList rows={past.map(p => ({ date: p.date, text: p.sets.map(one).join(', ') }))} />
      </RiskGate>
    </Sheet>
  );
}
/** A list row for an exercise: picture, name and target. Tapping it opens the how-to. */
export function ExRow({ id, sub, onOpen }: { id: string; sub: string; onOpen: () => void }) {
  const S = useS();
  return <li><button type="button" className="exrow" onClick={onOpen}><Thumb id={id} /><span className="grow"><b>{exOf(S, id).n}</b><span className="small muted">{sub}</span></span><Icon n="chev" size={16} /></button></li>;
}
