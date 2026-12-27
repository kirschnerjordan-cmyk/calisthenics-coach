import { useEffect, useState } from 'react';
import { hms } from '../engine/units';
import { Btn, useNow } from './kit';

/** A stopwatch for holding a position. `onTime` hears every whole second while it runs, and the final one when it stops. */
export function Stopwatch({ onTime }: { onTime?: (sec: number) => void }) {
  const [since, setSince] = useState<number | null>(null);
  const [banked, setBanked] = useState(0);
  const now = useNow(since != null);
  const ms = banked + (since == null ? 0 : Math.max(0, now - since)), sec = Math.floor(ms / 1000);
  useEffect(() => { if (since != null && sec > 0) onTime?.(sec); }, [sec, since != null]);
  const toggle = () => {
    if (since == null) { setSince(Date.now()); return; }
    const total = banked + Date.now() - since;
    setBanked(total); setSince(null);
    if (total >= 1000) onTime?.(Math.floor(total / 1000));
  };
  return (
    <div className="stopwatch">
      <p className="eyebrow">Timer</p>
      <p className="display num clock" role="timer" aria-live="off">{hms(sec)}</p>
      <div className="grid2">
        <Btn onClick={toggle}>{since != null ? 'Stop' : ms ? 'Resume' : 'Start timer'}</Btn>
        <Btn onClick={() => { setSince(null); setBanked(0); }} disabled={!ms && since == null}>Reset</Btn>
      </div>
    </div>
  );
}
