import { createStore } from '../engine/tiny';

export interface Toast { id: number; msg: string; undo?: () => void; error?: boolean }
export const toasts = createStore<Toast[]>([]);
let seq = 0;

/** Shows a short message for 5 seconds. Pass `undo` to offer an Undo button. */
export function toast(msg: string, opts: { undo?: () => void; error?: boolean } = {}) {
  const id = ++seq;
  toasts.set(t => [...t.slice(-2), { id, msg, ...opts }]);
  setTimeout(() => dismiss(id), 5000);
}
export const dismiss = (id: number) => toasts.set(t => t.filter(x => x.id !== id));
