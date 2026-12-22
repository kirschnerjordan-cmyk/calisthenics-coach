import { useS } from '../engine/store';
import { XP, levelOf, levelStart, xpParts } from '../engine/xp';
import { Bar, Sheet } from './kit';

const n = (x: number) => x.toLocaleString('en-US');

/** The levels, how XP is earned and where this person's came from. */
export function LevelsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const S = useS();
  if (!open) return null;
  const parts = xpParts(S), xp = parts.reduce((t, p) => t + p.xp, 0), lv = levelOf(xp);
  const rules: [string, string][] = [
    ['Every workout or cardio session you log', `+${XP.log}`], ['Every rep', `+${XP.rep}`], [`Every ${XP.holdSec} seconds held`, '+1'],
    ['Every personal record', `+${XP.record}`], ['Every skill step reached', `+${XP.step}`],
    ['Cardio, per minute (per km if untimed)', `+${XP.minute} (+${XP.km})`], ['A day you stretch', `+${XP.stretch}`],
  ];
  const levels = Array.from({ length: Math.max(10, lv.level + 4) }, (_, i) => i + 1);
  return (
    <Sheet open onClose={onClose} title="Your level">
      <div className="lvnow"><b className="display">Level {lv.level}</b><span className="muted">{n(xp)} XP · {n(lv.toNext)} to level {lv.level + 1}</span><Bar value={lv.into} max={lv.span} label={`Progress to level ${lv.level + 1}`} /></div>
      <h3>How you earn XP</h3>
      <ul className="kv">{rules.map(([what, worth]) => <li key={what}><span>{what}</span><b className="num">{worth}</b></li>)}</ul>
      <h3>Where yours came from</h3>
      {xp ? <ul className="kv">{parts.filter(p => p.xp > 0).map(p => <li key={p.id}><span>{p.n}{p.id !== 'cardio' && <small className="muted"> · {n(p.count)}</small>}</span><b className="num">{n(p.xp)}</b></li>)}</ul>
        : <p className="muted small">Log your first workout and it shows up here.</p>}
      <h3>Levels</h3>
      <ol className="kv levels">{levels.map(l => <li key={l} className={l === lv.level ? 'here' : l < lv.level ? 'past' : ''} aria-current={l === lv.level ? 'step' : undefined}><span>Level {l}{l === lv.level && ' · you are here'}</span><b className="num">{n(levelStart(l))} XP</b></li>)}</ol>
    </Sheet>
  );
}
