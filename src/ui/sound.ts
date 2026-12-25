import { useEffect } from 'react';

// Phones only let a page make sound after a tap, so one audio player is made and woken by the person's own taps.
let ctx: AudioContext | null = null;
function wake() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') void ctx.resume();
  } catch { /* no audio on this device */ }
  return ctx;
}
if (typeof window !== 'undefined') for (const type of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(type, wake, { capture: true, passive: true });

/** Three short rings: time is up. */
export function beep() {
  const c = wake();
  if (!c) return;
  const ring = () => {
    for (const at of [0, 0.3, 0.6]) {
      const osc = c.createOscillator(), gain = c.createGain(), t = c.currentTime + at;
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.4, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain).connect(c.destination); osc.start(t); osc.stop(t + 0.25);
    }
  };
  // A context that the phone suspended (screen lock, a call, a background tab) stays silent until it is resumed, so resume first.
  if (c.state === 'running') ring(); else void c.resume().then(ring, () => { /* no audio */ });
}

// Coming back to the page can leave the audio context suspended, so wake it on return.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });

/** Keeps the screen on while a timer is running, because a sleeping phone can't ring. */
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | null = null, over = false;
    const hold = () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(l => { if (over) void l.release(); else lock = l; }, () => { /* low battery, or not allowed */ }); };
    hold();
    document.addEventListener('visibilitychange', hold);
    return () => { over = true; document.removeEventListener('visibilitychange', hold); void lock?.release(); };
  }, [on]);
}
