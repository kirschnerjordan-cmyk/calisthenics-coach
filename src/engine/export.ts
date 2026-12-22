import { todayStr } from './dates';
import type { State } from './types';

/** Downloads everything the app holds as one JSON file. */
export function downloadState(S: State) {
  const blob = new Blob([JSON.stringify({ app: 'calisthenics-coach', v: 2, exportedAt: new Date().toISOString(), data: S }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `goalrep-${todayStr()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
