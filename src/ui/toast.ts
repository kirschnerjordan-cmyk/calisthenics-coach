import { createStore } from '../engine/tiny';

export interface Toast { id: number; msg: string; undo?: () => void; error?: boolean }
export const toasts = createStore<Toast[]>([]);
let seq = 0;

/** Shows a short message for 5 seconds. Pass `undo` to offer an Undo button. */
export function toast(msg: string, opts: { undo?: () => void; error?: boolean } = {}) {
  const id = ++seq;
  // Only the newest change can be undone, so older toasts lose their Undo button.
  toasts.set(t => [...t.slice(-2).map(x => (opts.undo ? { ...x, undo: undefined } : x)), { id, msg, ...opts }]);
  setTimeout(() => dismiss(id), 5000);
}
export const dismiss = (id: number) => toasts.set(t => t.filter(x => x.id !== id));
