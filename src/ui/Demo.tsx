import { useEffect, useRef, useState } from 'react';
import demos from '../data/demos.json';
import { exOf } from '../engine/library';
import { useS } from '../engine/store';
import { Icon, IconBtn, Sheet } from './kit';

// How-to visuals. Every exercise has a still picture (shown right away and offline) and a 3D figure that performs it.
// The 3D engine and body live in public/fig and load only when the first figure is opened.

interface Phase { c: string; m: Record<string, number> }
interface DemoData { p: string[]; ph: Phase[]; note?: string; gk?: string }
const EXD = demos.ex as unknown as Record<string, DemoData>;
const POSES = demos.poses as unknown as Record<string, object>;
const MUS = demos.mus as Record<string, string>;
export const hasDemo = (id: string | null | undefined): id is string => !!id && Object.hasOwn(EXD, id);

const BASE = import.meta.env.BASE_URL + 'fig/';
/** Change this when anything in public/fig changes, so phones fetch the new files. */
const VER = '1';
const still = (id: string) => `${BASE}stills/${id}.webp?v=${VER}`;
const small = (id: string) => `${BASE}thumbs/${id}.webp?v=${VER}`;

interface Engine {
  ready(cb: (ok: boolean) => void): void;
  attach(c: HTMLCanvasElement, o: object): object | null; detach(c: HTMLCanvasElement): void;
  setView(c: HTMLCanvasElement, v: string): void; setPaused(c: HTMLCanvasElement, p: boolean): void;
  enableDrag(c: HTMLCanvasElement): void; zoomBy(c: HTMLCanvasElement, f: number, x: number, y: number): void; resetZoom(c: HTMLCanvasElement): void; getZoom(c: HTMLCanvasElement): number;
  _internals(): { R: { human?: unknown } | null };
}
const eng = () => (window as unknown as { Fig3D?: Engine }).Fig3D;
let loading: Promise<boolean> | null = null;
/** Loads the 3D engine and the body once. Resolves false when the device or connection can't. */
function loadEngine(): Promise<boolean> {
  return (loading ||= new Promise<boolean>(res => {
    const sc = document.createElement('script');
    sc.src = `${BASE}fig3d.js?v=${VER}`;
    sc.onerror = () => res(false);
    sc.onload = () => eng()?.ready(ok => {
      if (!ok) return res(false);
      const t0 = Date.now();
      const wait = () => (eng()!._internals().R?.human ? res(true) : Date.now() - t0 > 60000 ? res(false) : setTimeout(wait, 100));
      wait();
    });
    document.head.appendChild(sc);
  }).then(ok => { if (!ok) loading = null; return ok; }));
}

function musclesOf(d: DemoData) {
  const m: Record<string, number> = {};
  for (const p of d.ph) for (const k in p.m) m[k] = Math.max(m[k] || 0, p.m[k]);
  const top = Math.max(0.01, ...Object.values(m));
  return Object.entries(m).filter(([k, v]) => MUS[k] && v >= top * 0.55).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => MUS[k]);
}

const VIEWS: [string, string][] = [['q', '3D'], ['side', 'Side'], ['front', 'Front'], ['back', 'Back']];

/** The moving 3D figure with its controls. Shows the still picture until the figure is ready, or for good if 3D can't run. */
export function DemoPlayer({ id, label }: { id: string; label?: string }) {
  const d = EXD[id];
  const host = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement | null>(null);
  const [st, setSt] = useState<'load' | 'on' | 'fail'>('load');
  const [view, setView] = useState('q');
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [phase, setPhase] = useState(0);
  const [tries, setTries] = useState(0);
  const [big, setBig] = useState(false);
  const first = useRef({ view, paused });
  first.current = { view, paused };
  useEffect(() => {
    let live = true; setSt('load'); setPhase(0);
    void loadEngine().then(ok => {
      if (!live || !host.current) return;
      if (!ok) { setSt('fail'); return; }
      const c = document.createElement('canvas');
      host.current.replaceChildren(c); cv.current = c;
      eng()!.attach(c, {
        frames: d.p.map((name, i) => ({ name, ...POSES[name], m: d.ph[i].m, ...(d.gk ? { gk: d.gk } : {}) })),
        view: first.current.view, paused: first.current.paused,
        onReady: () => { if (live) setSt('on'); }, onPhase: (i: number) => { if (live) setPhase(i); },
      });
      eng()!.enableDrag(c);
    });
    return () => { live = false; if (cv.current) { eng()?.detach(cv.current); cv.current = null; } };
  }, [id, tries]);
  useEffect(() => {
    if (!big) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); setBig(false); } };
    document.addEventListener('keydown', key, true);
    return () => document.removeEventListener('keydown', key, true);
  }, [big]);
  const on = (f: (c: HTMLCanvasElement) => void) => { if (cv.current && eng()) f(cv.current); };
  const zoom = (dir: number) => on(c => { if (dir < 0 && eng()!.getZoom(c) <= 1.65) eng()!.resetZoom(c); else eng()!.zoomBy(c, dir > 0 ? 1.6 : 1 / 1.6, 0, 0); });
  const S = useS(), name = label || exOf(S, id).n;
  return (
    <figure className="demo" data-demo={id} data-state={st}>
      <div className={`demo-stage${big ? ' big' : ''}`} ref={box}>
        <img src={still(id)} alt={st === 'on' ? '' : `${name}: position`} width={360} height={260} hidden={st === 'on'} />
        <div className="demo-host" ref={host} role="img" aria-label={`${name}: animated demonstration`} />
        {st === 'load' && <span className="demo-msg" role="status">Loading the animation…</span>}
        {st === 'fail' && <button type="button" className="demo-msg" onClick={() => setTries(tries + 1)}>Animation didn’t load · Try again</button>}
        {st === 'on' && <div className="demo-ctl">
          {d.p.length > 1 && <IconBtn n={paused ? 'play' : 'pause'} label={paused ? 'Play the animation' : 'Pause the animation'} onClick={() => { on(c => eng()!.setPaused(c, !paused)); setPaused(!paused); }} />}
          <IconBtn n="minus" label="Zoom out" onClick={() => zoom(-1)} />
          <IconBtn n="plus" label="Zoom in" onClick={() => zoom(1)} />
          <IconBtn n={big ? 'x' : 'full'} label={big ? 'Close full screen' : 'Full screen'} onClick={() => setBig(!big)} />
        </div>}
      </div>
      {st === 'on' && <div className="demo-views" role="radiogroup" aria-label="Camera">
        {VIEWS.map(([v, n]) => <button key={v} type="button" role="radio" aria-checked={v === view} className={v === view ? 'on' : ''} onClick={() => { setView(v); on(c => eng()!.setView(c, v)); }}>{n}</button>)}
      </div>}
      <figcaption>
        <span className="demo-cap">{d.ph[Math.min(phase, d.ph.length - 1)].c}</span>
        <span className="small muted">{id.startsWith('stretch_') ? 'Stretches' : 'Works'}: {musclesOf(d).join(', ')}{st === 'on' ? ' · drag to turn' : ''}</span>
        {d.note && <span className="small muted">{d.note}</span>}
      </figcaption>
    </figure>
  );
}

/** A small picture of the exercise. With `onOpen` it becomes a button that opens the how-to. */
export function Thumb({ id, onOpen }: { id: string | null | undefined; onOpen?: () => void }) {
  const S = useS();
  if (!hasDemo(id)) return null;
  const img = <img src={small(id)} alt="" width={72} height={52} loading="lazy" decoding="async" />;
  return onOpen ? <button type="button" className="thumb" aria-label={`How to do ${exOf(S, id).n}`} onClick={onOpen}>{img}</button> : <span className="thumb">{img}</span>;
}

/** Written steps and common mistakes. */
export function HowToText({ id, open }: { id: string; open?: boolean }) {
  const ex = exOf(useS(), id);
  if (!ex.i?.length && !ex.x?.length) return null;
  return (
    <details open={open}>
      <summary>How to do it</summary>
      {ex.i?.length ? <ol>{ex.i.map((t, i) => <li key={i}>{t}</li>)}</ol> : null}
      {ex.x?.length ? <><p className="small muted">Common mistakes</p><ul>{ex.x.map((t, i) => <li key={i}>{t}</li>)}</ul></> : null}
    </details>
  );
}
/** The full how-to for one exercise: the figure, the steps and the mistakes. */
export function HowToSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const S = useS();
  if (!id) return null;
  return <Sheet open onClose={onClose} title={exOf(S, id).n}>{hasDemo(id) && <DemoPlayer id={id} />}<HowToText id={id} open /></Sheet>;
}
/** A list row for an exercise: picture, name and target. Tapping it opens the how-to. */
export function ExRow({ id, sub, onOpen }: { id: string; sub: string; onOpen: () => void }) {
  const S = useS();
  return <li><button type="button" className="exrow" onClick={onOpen}><Thumb id={id} /><span className="grow"><b>{exOf(S, id).n}</b><span className="small muted">{sub}</span></span><Icon n="chev" size={16} /></button></li>;
}
