import type { Cardio, State } from './types';

// Small edits to the raw data. Screens call these inside `update`, so every change goes through one place.

/** Adds or replaces the body-weight entry for a date. The profile weight always follows the latest entry. */
export function setWeight(S: State, date: string, kg: number) {
  S.bw = S.bw.filter(b => b.date !== date).concat({ date, kg }).sort((a, b) => (a.date < b.date ? -1 : 1));
  S.profile.weightKg = S.bw[S.bw.length - 1].kg;
}
export function deleteWeight(S: State, date: string) {
  S.bw = S.bw.filter(b => b.date !== date);
  if (S.bw.length) S.profile.weightKg = S.bw[S.bw.length - 1].kg;
}
export function saveCardio(S: State, c: Cardio) {
  S.running.runs = S.running.runs.filter(r => r.id !== c.id).concat(c).sort((a, b) => (a.date < b.date ? 1 : -1));
}
export function deleteCardio(S: State, id: string) { S.running.runs = S.running.runs.filter(r => r.id !== id); }
export function deleteLog(S: State, id: string) { S.logs = S.logs.filter(l => l.id !== id); }
