import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import { create } from 'zustand';

// ---------- icons ----------
const P: Record<string, ReactNode> = {
  train: <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />,
  skills: <><circle cx="12" cy="5" r="2.2" /><circle cx="6" cy="18" r="2.2" /><circle cx="18" cy="18" r="2.2" /><path d="M12 7.2v4M12 11.2l-5 4.8M12 11.2l5 4.8" /></>,
  run: <><circle cx="14" cy="4.5" r="1.8" /><path d="M9 20l3-5 3 2 1.5 3M12 15l-1-4 4-2 2 3h3M11 11L8 13l-2 3" /></>,
  progress: <path d="M4 19V5M4 19h16M8 15l4-4 3 3 5-6" />,
  social: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.4" /><path d="M3 20c.8-3.5 3.2-5.5 6-5.5s5.2 2 6 5.5M15 14.6c2.6-.3 4.8 1.4 5.6 4.4" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  play: <path d="M7 4l13 8-13 8z" fill="currentColor" />,
  check: <path d="M5 12l5 5 9-10" />, plus: <path d="M12 5v14M5 12h14" />, x: <path d="M6 6l12 12M18 6L6 18" />,
  chev: <path d="M9 5l7 7-7 7" />, back: <path d="M15 5l-7 7 7 7" />, flame: <path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3 0-5 1-8.5z" />,
  pause: <path d="M8 5v14M16 5v14" />, share: <path d="M12 3v12M7 8l5-5 5 5M5 14v5h14v-5" />, clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
};
export function Icon({ n, size = 20, cls = '' }: { n: string; size?: number; cls?: string }) {
  return <svg className={cls} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[n]}</svg>;
}

// ---------- pressable button ----------
export function Btn({ children, kind = '', className = '', onClick, ...rest }: { children: ReactNode; kind?: string; className?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <motion.button whileTap={{ scale: 0.96 }} transition={{ type: 'spring', stiffness: 600, damping: 30 }}
      className={`btn ${kind} ${className}`} {...(rest as any)}
      onClick={(e: React.MouseEvent<HTMLButtonElement>) => { try { navigator.vibrate?.(8); } catch { /* */ } onClick?.(e); }}>{children}</motion.button>
  );
}

// ---------- glowing ring ----------
export function Ring({ pct, size = 120, stroke = 10, color = 'var(--lime)', children, label }: { pct: number; size?: number; stroke?: number; color?: string; children?: ReactNode; label?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct || 0));
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }} role="img" aria-label={label || `${Math.round(p * 100)}%`}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', overflow: 'visible' }}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--line)" strokeWidth={stroke} fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - p) }} transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }}
          style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>{children}</div>
    </div>
  );
}

export function Stat({ v, unit, l, accent }: { v: ReactNode; unit?: string; l: string; accent?: boolean }) {
  return (
    <div className="card" style={{ marginBottom: 0, padding: 14 }}>
      <div className="num" style={{ fontSize: 26, fontWeight: 700, color: accent ? 'var(--lime)' : undefined }}>{v}{unit && <span className="xs muted"> {unit}</span>}</div>
      <div className="xs muted" style={{ marginTop: 4 }}>{l}</div>
    </div>
  );
}

export function Header({ title, purpose, back, right }: { title: string; purpose?: string; back?: () => void; right?: ReactNode }) {
  return (
    <header style={{ marginBottom: 4 }}>
      <div className="row between">
        <div className="row" style={{ gap: 6 }}>
          {back && <button className="btn ghost sm" onClick={back} aria-label="Back" style={{ padding: 8, border: 0 }}><Icon n="back" /></button>}
          <h1 className="display h1">{title}</h1>
        </div>
        {right}
      </div>
      {purpose && <p className="purpose">{purpose}</p>}
    </header>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label?: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([k, l]) => <button key={k} className={value === k ? 'on' : ''} aria-pressed={value === k} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  );
}

// ---------- bottom sheet ----------
export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [onClose]);
  return (
    <AnimatePresence>
      {open && <>
        <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
        <motion.div className="sheet" role="dialog" aria-modal="true" aria-label={title}
          initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 36 }}
          drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} onDragEnd={(_, i) => { if (i.offset.y > 120) onClose(); }}>
          <div className="grab" />
          {title && <h2 className="display" style={{ fontSize: 28, margin: '0 0 14px' }}>{title}</h2>}
          {children}
        </motion.div>
      </>}
    </AnimatePresence>
  );
}

// ---------- toast ----------
const useToast = create<{ msg: string | null }>(() => ({ msg: null }));
let tt: ReturnType<typeof setTimeout>;
export function toast(msg: string) { useToast.setState({ msg }); clearTimeout(tt); tt = setTimeout(() => useToast.setState({ msg: null }), 2600); }
export function Toasts() {
  const msg = useToast(s => s.msg);
  return <AnimatePresence>{msg && <motion.div className="toast" role="status" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}>{msg}</motion.div>}</AnimatePresence>;
}

// ---------- charts ----------
export function Bars({ data, unit }: { data: { l: string; v: number }[]; unit?: string }) {
  const max = Math.max(1, ...data.map(d => d.v));
  return (
    <div role="img" aria-label={data.map(d => `${d.l}: ${d.v}${unit ? ' ' + unit : ''}`).join(', ')}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 120 }}>
        {data.map((d, i) => (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
            <span className="num xs muted">{d.v ? d.v : ''}</span>
            <motion.div initial={{ height: 0 }} animate={{ height: `${(d.v / max) * 100}%` }} transition={{ delay: i * 0.03, duration: 0.6 }}
              style={{ width: '100%', minHeight: d.v ? 4 : 2, borderRadius: 8, background: d.v ? 'linear-gradient(180deg, var(--lime), rgba(198,255,61,.25))' : 'var(--line)', boxShadow: d.v ? '0 0 14px -2px rgba(198,255,61,.6)' : undefined }} />
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>{data.map((d, i) => <span key={i} className="xs dim" style={{ flex: 1, textAlign: 'center', overflow: 'hidden', whiteSpace: 'nowrap' }}>{d.l}</span>)}</div>
    </div>
  );
}

export function Line({ pts, unit, invert }: { pts: { l: string; v: number }[]; unit?: string; invert?: boolean }) {
  const W = 320, H = 130, pad = 14;
  if (!pts.length) return <div className="empty small">Nothing logged in this period.</div>;
  const vs = pts.map(p => p.v), lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || 1;
  const x = (i: number) => pts.length === 1 ? W / 2 : pad + (i * (W - 2 * pad)) / (pts.length - 1);
  const y = (v: number) => { const f = (v - lo) / span; return pad + (invert ? f : 1 - f) * (H - 2 * pad); };
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.v)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H + 18}`} width="100%" role="img" aria-label={pts.map(p => `${p.l}: ${p.v}${unit || ''}`).join(', ')}>
      <defs><linearGradient id="lg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="rgba(61,231,255,.35)" /><stop offset="1" stopColor="rgba(61,231,255,0)" /></linearGradient></defs>
      {pts.length > 1 && <path d={`${d} L${x(pts.length - 1)},${H} L${x(0)},${H} Z`} fill="url(#lg)" />}
      <motion.path d={d} fill="none" stroke="var(--cyan)" strokeWidth={2.5} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9 }} style={{ filter: 'drop-shadow(0 0 5px var(--cyan))' }} />
      {pts.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.v)} r={3.5} fill="var(--bg)" stroke="var(--cyan)" strokeWidth={2} />)}
      <text x={x(0)} y={H + 14} fontSize="10" fill="var(--dim)" textAnchor="start">{pts[0].l}</text>
      {pts.length > 1 && <text x={x(pts.length - 1)} y={H + 14} fontSize="10" fill="var(--dim)" textAnchor="end">{pts[pts.length - 1].l}</text>}
    </svg>
  );
}

export function useNow(ms = 1000) { const [n, setN] = useState(Date.now()); useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t); }, [ms]); return n; }
