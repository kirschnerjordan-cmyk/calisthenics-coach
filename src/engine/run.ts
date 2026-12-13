import { MI_KM } from './units';
import type { Run, RunSplit } from './types';

// GPS run maths, ported from the original app.
// Privacy: GPS points are used to compute the numbers, then thrown away. No coordinates are saved.

export interface Pt { la: number; lo: number; t: number; el?: number | null; acc?: number; seg?: number }

const R = 6371.0088;
export function haversineKm(a: Pt, b: Pt): number {
  const toR = Math.PI / 180, dLa = (b.la - a.la) * toR, dLo = (b.lo - a.lo) * toR;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.la * toR) * Math.cos(b.la * toR) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface Pause { a: number; b: number | null }
const overlap = (t0: number, t1: number, ps: Pause[]) => ps.reduce((s, p) => s + Math.max(0, Math.min(t1, p.b ?? Infinity) - Math.max(t0, p.a)), 0);

export interface Track { km: number; sec: number; elapsed: number; moving: number; pausedS: number; splitsKm: RunSplit[]; splitsMi: RunSplit[]; bests: Record<string, number>; elevGain: number; flags: string[]; needsReview: boolean }

export function processTrack(pts: Pt[], pauses: Pause[] = []): Track {
  const flags: string[] = [];
  pts = pts.filter(p => p && isFinite(p.la) && isFinite(p.lo) && isFinite(p.t)).sort((a, b) => a.t - b.t);
  let km = 0, moving = 0, pausedS = 0, spikes = 0, gaps = 0;
  const cum: { d: number; t: number }[] = []; let tActive = 0;
  let elevGain = 0, elevRef: number | null = null;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.el != null) { if (elevRef == null) elevRef = p.el; else if (p.el - elevRef >= 3) { elevGain += p.el - elevRef; elevRef = p.el; } else if (elevRef - p.el >= 3) elevRef = p.el; }
    if (i === 0) { cum.push({ d: 0, t: 0 }); continue; }
    const q = pts[i - 1], dtAll = (p.t - q.t) / 1000;
    if (dtAll <= 0) continue;
    const pz = overlap(q.t, p.t, pauses) / 1000;
    if (pz > 0) { pausedS += pz; cum.push({ d: km, t: tActive }); continue; }   // a pair touching a pause adds nothing
    if ((p.seg ?? 0) !== (q.seg ?? 0) || dtAll > 30) { gaps++; cum.push({ d: km, t: tActive }); continue; }
    const d = haversineKm(q, p), v = d / (dtAll / 3600);
    if (v > 30) { spikes++; continue; }
    km += d; tActive += dtAll; if (v >= 1.5) moving += dtAll;
    cum.push({ d: km, t: tActive });
  }
  const elapsed = pts.length > 1 ? (pts[pts.length - 1].t - pts[0].t) / 1000 : 0;
  if (spikes) flags.push(`${spikes} GPS jump${spikes > 1 ? 's' : ''} removed`);
  if (gaps) flags.push(`${gaps} signal gap${gaps > 1 ? 's' : ''}`);
  const splits = (unit: number): RunSplit[] => {
    const out: RunSplit[] = []; let next = unit, lastT = 0, lastD = 0;
    for (let i = 1; i < cum.length; i++) {
      while (cum[i].d >= next) {
        const a = cum[i - 1], b = cum[i], f = b.d === a.d ? 0 : (next - a.d) / (b.d - a.d);
        const t = a.t + f * (b.t - a.t); out.push({ km: unit, sec: t - lastT }); lastT = t; lastD = next; next += unit;
      }
    }
    if (km - lastD > 0.01) out.push({ km: km - lastD, sec: tActive - lastT, partial: true });
    return out;
  };
  const best = (dist: number) => { let b = Infinity, j = 0;
    for (let i = 0; i < cum.length; i++) { while (j < i && cum[i].d - cum[j + 1].d >= dist) j++; if (cum[i].d - cum[j].d >= dist) { const t = (cum[i].t - cum[j].t) * dist / (cum[i].d - cum[j].d); if (t < b) b = t; } }
    return isFinite(b) ? b : null; };
  const bests: Record<string, number> = {};
  ([[1, '1 km'], [MI_KM, '1 mi'], [5, '5 km'], [10, '10 km']] as [number, string][]).forEach(([d, n]) => { const t = best(d); if (t) bests[n] = t; });
  const needsReview = km > 0 && (spikes > pts.length * 0.2 || tActive / Math.max(1, elapsed - pausedS) < 0.5);
  if (needsReview) flags.push('GPS looks unreliable, so records from this run are not counted');
  return { km, sec: Math.round(tActive), elapsed: Math.round(elapsed), moving: Math.round(moving), pausedS: Math.round(pausedS), splitsKm: splits(1), splitsMi: splits(MI_KM), bests, elevGain: Math.round(elevGain), flags, needsReview };
}

/** The running part of a run. Manual runs can hold a separate walking part. */
export function runPart(r: Run) { return r.mw ? { km: +r.mw.runKm || 0, sec: r.mw.runSec || 0 } : { km: +r.km || 0, sec: r.sec || 0 }; }

export function runRecords(runs: Run[]) {
  const recs: Record<string, { t: number; run: Run; how: string }> = {};
  const add = (n: string, t: number, run: Run, how: string) => { if (!(t > 0)) return; if (!recs[n] || t < recs[n].t) recs[n] = { t, run, how }; };
  runs.filter(r => !r.needsReview).forEach(r => {
    Object.entries(r.bests || {}).forEach(([n, t]) => add(n, t, r, 'best stretch of a GPS run'));
    const p = runPart(r);
    if (!r.bests && p.sec) ([[1, '1 km'], [MI_KM, '1 mi'], [5, '5 km'], [10, '10 km'], [21.0975, 'Half marathon'], [42.195, 'Marathon']] as [number, string][])
      .forEach(([k, n]) => { if (Math.abs(p.km - k) / k <= 0.02) add(n, p.sec, r, r.mw ? 'running part' : 'whole run'); });
  });
  return recs;
}
