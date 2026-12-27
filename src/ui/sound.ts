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

/** The loudness the slider starts at, out of 100. */
export const DEFAULT_VOLUME = 70;
/** A saved volume as a whole number from 0 to 100. Anything unreadable becomes the default. */
export const cleanVolume = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : DEFAULT_VOLUME);
/** How loud a ring is for a slider position. Squared, because ears hear loudness in ratios: half way sounds about half as loud. */
export const gainFor = (volume: number): number => (cleanVolume(volume) / 100) ** 2;

/** Rings once at each of `at` (seconds from now), at the volume from Settings. Volume 0 plays nothing. */
function ring(volume: number, at: number[], hz: number, len: number) {
  const peak = gainFor(volume);
  if (peak <= 0) return;
  const c = wake();
  if (!c) return;
  const play = () => {
    for (const from of at) {
      const osc = c.createOscillator(), gain = c.createGain(), t = c.currentTime + from;
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(peak, t); gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak / 400), t + len);
      osc.connect(gain).connect(c.destination); osc.start(t); osc.stop(t + len);
    }
    heard.push({ at: Date.now(), gain: peak, rings: at.length });
    if (heard.length > 20) heard.shift();
  };
  // A context that the phone suspended (screen lock, a call, a background tab) stays silent until it is resumed, so resume first.
  if (c.state === 'running') { play(); return; }
  // A page nobody has tapped yet only gets its sound back with the next tap. A ring that late is about a timer long gone, so it is dropped.
  const asked = Date.now();
  void c.resume().then(() => { if (Date.now() - asked < 2000) play(); }, () => { /* no audio */ });
}
/** The last few sounds that were really played, with their loudness. Read by the tests. */
export const heard: { at: number; gain: number; rings: number }[] = [];
if (typeof window !== 'undefined') (window as unknown as { flexiqHeard?: typeof heard }).flexiqHeard = heard;

/** Three short rings: a timer is up. */
export const beep = (volume: number = DEFAULT_VOLUME) => ring(volume, [0, 0.3, 0.6], 880, 0.25);
/** One lower ring: a set is finished. */
export const setDoneSound = (volume: number = DEFAULT_VOLUME) => ring(volume, [0], 660, 0.3);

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
