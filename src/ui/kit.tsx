import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { createStore } from '../engine/tiny';
import { auth } from '../cloud/auth';
import { sync, syncNow } from '../cloud/sync';
import { dismiss, toasts } from './toast';
import { Logo } from './Logo';

// ---------- routing (hash based, so it works from any folder) ----------
const path = () => location.hash.replace(/^#/, '') || '/';
const route = createStore(path());
window.addEventListener('hashchange', () => { route.set(path()); window.scrollTo(0, 0); });
export const useRoute = () => route.use();
export const go = (p: string) => { location.hash = p; };

// ---------- icons: one family, 24 px grid, 2 px stroke ----------
const ICONS: Record<string, ReactNode> = {
  home: <path d="M4 11.2 12 4.5l8 6.7M6.2 9.6V19h11.6V9.6M10 19v-5h4v5" />,
  weight: <><path d="M2 9.5v5M5 7v10M19 7v10M22 9.5v5" /><path d="M5 12h14" /></>,
  tree: <><circle cx="12" cy="5" r="2.2" /><circle cx="6" cy="18" r="2.2" /><circle cx="18" cy="18" r="2.2" /><path d="M12 7.2v4M12 11.2l-5 4.8M12 11.2l5 4.8" /></>,
  cardio: <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />,
  progress: <path d="M4 19V5M4 19h16M8 15l4-4 3 3 5-6" />,
  up: <path d="M12 19V5M6 11l6-6 6 6" />,
  down: <path d="M12 5v14M6 13l6 6 6-6" />,
  chart: <path d="M4 20h16M7 16v-5M12 16V5M17 16v-8" />,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  check: <path d="M5 12l5 5 9-10" />,
  stretch: <><circle cx="12" cy="4.5" r="2" /><path d="M4 8.5l8 2 8-2M12 10.5v4l-4 6M12 14.5l4 6" /></>,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  chev: <path d="M9 5l7 7-7 7" />,
  back: <path d="M15 5l-7 7 7 7" />,
  pause: <path d="M8 5v14M16 5v14" />,
  play: <path d="M7 4l13 8-13 8z" />,
  skip: <path d="M5 5l9 7-9 7zM19 5v14" />,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  sound: <path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />,
  mute: <path d="M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  edit: <path d="M4 20h4l11-11-4-4L4 16zM13 7l4 4" />,
  cloud: <path d="M7 18a4 4 0 0 1-.5-8 6 6 0 0 1 11.5 1.5A3.5 3.5 0 0 1 17.5 18z" />,
  offline: <path d="M7 18a4 4 0 0 1-.5-8 6 6 0 0 1 11.5 1.5A3.5 3.5 0 0 1 17.5 18zM4 4l16 16" />,
  alert: <><path d="M12 4l9 16H3z" /><path d="M12 10v4M12 17v.5" /></>,
  bot: <><rect x="4" y="8" width="16" height="11" rx="3" /><path d="M12 4v4M9 13v2M15 13v2" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l5 5" /></>,
  full: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
};
export function Icon({ n, size = 24 }: { n: string; size?: 16 | 24 | 32 }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[n]}</svg>;
}

// ---------- buttons and inputs ----------
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'pri' | 'plain' | 'ghost' | 'danger'; block?: boolean; small?: boolean };
export function Btn({ kind = 'plain', block, small, className = '', type = 'button', ...rest }: BtnProps) {
  return <button type={type} className={`btn ${kind}${block ? ' block' : ''}${small ? ' sm' : ''} ${className}`} {...rest} />;
}
/** A square button that shows only an icon. The label is read by screen readers. */
export function IconBtn({ n, label, ...rest }: { n: string; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className="iconbtn" aria-label={label} title={label} {...rest}><Icon n={n} /></button>;
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => <button key={v} type="button" role="radio" aria-checked={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  );
}

/** Pick one of a few answers. */
export function Choice<T extends string | number>({ label, hint, value, options, onChange }: { label: string; hint?: string; value: T | undefined; options: [T, string][]; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <div className="field">
      <span className="lbl" id={id}>{label}{hint && <span className="hint"> · {hint}</span>}</span>
      <div className="chips" role="radiogroup" aria-labelledby={id}>
        {options.map(([v, text]) => <button key={v} type="button" role="radio" aria-checked={v === value} className={`chip${v === value ? ' on' : ''}`} onClick={() => onChange(v)}>{text}</button>)}
      </div>
    </div>
  );
}

export function Field({ label, error, hint, children }: { label: string; error?: string | null; hint?: string; children: (id: string, describedBy: string | undefined) => ReactNode }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [edited, setEdited] = useState(false);
  // An error hides once its field is edited, and the next submit checks it again.
  useEffect(() => {
    const form = box.current?.closest('form');
    if (!form) return;
    const reset = () => setEdited(false);
    form.addEventListener('submit', reset);
    return () => form.removeEventListener('submit', reset);
  }, []);
  const shown = edited ? null : error;
  return (
    <div className="field" ref={box} onInput={() => { if (error) setEdited(true); }}>
      <label htmlFor={id}>{label}{hint && <span className="hint"> · {hint}</span>}</label>
      {children(id, shown ? id + 'e' : undefined)}
      {shown && <p className="err" id={id + 'e'} role="alert">{shown}</p>}
    </div>
  );
}

export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="toggle" onClick={() => onChange(!on)}>
      <span>{label}</span><i aria-hidden="true" />
    </button>
  );
}

const DAYS: [number, string, string][] = [[0, 'Sun', 'Sunday'], [1, 'Mon', 'Monday'], [2, 'Tue', 'Tuesday'], [3, 'Wed', 'Wednesday'], [4, 'Thu', 'Thursday'], [5, 'Fri', 'Friday'], [6, 'Sat', 'Saturday']];
/** "Sun, Wed": chosen weekdays in week order. */
export const dayList = (d: number[], none: string) => DAYS.filter(([x]) => d.includes(x)).map(x => x[1]).join(', ') || none;
export function DayPicker({ label, value, onChange }: { label: string; value: number[]; onChange: (v: number[]) => void }) {
  return (
    <div className="field">
      <span className="lbl" id={label}>{label}</span>
      <div className="days" role="group" aria-labelledby={label}>
        {DAYS.map(([d, short, long]) => {
          const on = value.includes(d);
          return <button key={d} type="button" aria-pressed={on} aria-label={long} className={on ? 'on' : ''} onClick={() => onChange(on ? value.filter(x => x !== d) : [...value, d])}>{short}</button>;
        })}
      </div>
    </div>
  );
}

// ---------- layout ----------
const SYNC_TEXT = { local: 'Saved on this device', syncing: 'Syncing…', saved: 'Saved', offline: 'Offline — will sync', error: 'Sync problem' } as const;
/** Small live status of where the data is. Tapping it retries when something went wrong. */
export function SyncPill() {
  const { state } = sync.use();
  const signedIn = !!auth.use().id;
  const st = signedIn ? (state === 'local' ? 'syncing' : state) : 'local';
  const icon = st === 'offline' ? 'offline' : st === 'error' ? 'alert' : st === 'local' ? 'check' : 'cloud';
  if (st === 'error') return <button type="button" className="pill bad" onClick={() => void syncNow()}><Icon n={icon} size={16} />{SYNC_TEXT[st]} · Retry</button>;
  return <span className={`pill ${st === 'offline' ? 'warn' : ''}`} role="status"><Icon n={icon} size={16} />{signedIn ? SYNC_TEXT[st] : 'Guest · not saved'}</span>;
}

/** `section`: a part of Train without its own tab. It has a way back to Train and still shows the profile icon. */
export function Header({ title, sub, back, section }: { title: string; sub?: string; back?: () => void; section?: boolean }) {
  if (section) back = () => go('/train');
  return (
    <header className="hdr">
      <div className="hdr-top">
        {back ? <IconBtn n="back" label="Back" onClick={back} /> : <span className="brand"><Logo size={40} mark label="" /><b aria-label="FlexIQ">FLEX<em>IQ</em></b></span>}
        <span className="hdr-end"><SyncPill />{(!back || section) && !location.hash.startsWith('#/profile') && <a className="iconbtn" href="#/profile" aria-label="Profile" title="Profile"><Icon n="profile" /></a>}</span>
      </div>
      <h1 className="display">{title}</h1>
      {sub && <p className="sub">{sub}</p>}
    </header>
  );
}

export function Empty({ text, action, onAction }: { text: string; action?: string; onAction?: () => void }) {
  return <div className="empty"><p>{text}</p>{action && <Btn kind="pri" small onClick={onAction}>{action}</Btn>}</div>;
}

export function Skeleton() {
  return <div className="screen" aria-busy="true" aria-label="Loading"><div className="skel h" /><div className="skel c" /><div className="skel" /><div className="skel" /></div>;
}

/** Bottom sheet on phones, centered dialog on wide screens. Escape or the backdrop closes it. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); before?.focus?.(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="scrim" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} ref={ref}>
        <div className="sheet-top"><h2 id={titleId}>{title}</h2><IconBtn n="x" label="Close" onClick={onClose} /></div>
        {children}
      </div>
    </div>
  );
}

export function Toasts() {
  const list = toasts.use();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {list.map(t => (
        <div key={t.id} className={`toast${t.error ? ' bad' : ''}`}>
          <span>{t.msg}</span>
          {t.undo && <button type="button" onClick={() => { t.undo!(); dismiss(t.id); }}>Undo</button>}
        </div>
      ))}
    </div>
  );
}

export function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)} aria-label={label}><i style={{ width: `${pct}%` }} /></div>;
}

// ---------- the one chart component ----------
export interface Point { label: string; y: number; tip: string }
/** The most points a chart draws. Years of sessions would be too dense to read or tap, so only the latest are drawn. */
const MAX_POINTS = 60;
/** Line chart with a tooltip on hover, tap or keyboard focus, and a text summary underneath. */
export function Chart({ points: all, summary: whole, lowerIsBetter }: { points: Point[]; summary: string; lowerIsBetter?: boolean }) {
  const [hit, setHit] = useState<number | null>(null);
  const points = all.slice(-MAX_POINTS), summary = all.length > MAX_POINTS ? `${whole} The chart shows the latest ${MAX_POINTS}.` : whole;
  const W = 320, H = 136, L = 8, R = 8, T = 16, B = 24;
  const ys = points.map(p => p.y), lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1;
  const x = (i: number) => (points.length === 1 ? W / 2 : L + (i / (points.length - 1)) * (W - L - R));
  const y = (v: number) => { const f = (v - lo) / span; return T + (lowerIsBetter ? f : 1 - f) * (H - T - B); };
  const h = hit != null && points[hit] ? hit : null;
  return (
    <figure className="chart">
      <div className="chart-box">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} onMouseLeave={() => setHit(null)}>
          <path className="grid" d={`M${L} ${T}H${W - R}M${L} ${H - B}H${W - R}`} />
          {points.length > 1 && <path className="line" d={points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.y).toFixed(1)}`).join('')} />}
          {points.map((p, i) => (
            <g key={i} tabIndex={0} role="button" aria-label={p.tip} onMouseEnter={() => setHit(i)} onFocus={() => setHit(i)} onBlur={() => setHit(null)} onClick={() => setHit(i)}>
              <circle className="hit" cx={x(i)} cy={y(p.y)} r="23" />
              <circle className={`dot${h === i ? ' on' : ''}`} cx={x(i)} cy={y(p.y)} r={h === i ? 5 : 3.5} />
            </g>
          ))}
          <text x={L} y={H - 6}>{points[0].label}</text>
          {points.length > 1 && <text x={W - R} y={H - 6} textAnchor="end">{points[points.length - 1].label}</text>}
        </svg>
        {h != null && <div className="tip" style={{ left: `${(x(h) / W) * 100}%`, top: `${(y(points[h].y) / H) * 100}%` }}>{points[h].tip}</div>}
      </div>
      <figcaption>{summary}</figcaption>
    </figure>
  );
}

/**
 * Long lists show their newest rows first and the rest behind "Show more", so years of history never draw at once.
 * Returns the rows to draw and the button, which is null when everything is already on screen.
 */
export function usePaged<T>(rows: T[], page = 30): [T[], ReactNode] {
  const [shown, setShown] = useState(page);
  const left = rows.length - shown;
  return [rows.slice(0, shown), left > 0 ? <Btn block onClick={() => setShown(shown + page)}>Show {Math.min(page, left)} more</Btn> : null];
}

/** Re-renders every `ms` while `on` is true and returns the current time. */
export function useNow(on: boolean, ms = 250) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!on) return; const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [on, ms]);
  return on ? now : Date.now();
}
