// One data model for the whole app. Every screen reads these entities from the store;
// nothing keeps its own copy. The shape stays compatible with saves from earlier versions.

export type ExType = 'reps' | 'time' | 'assist' | 'weight' | 'weighted';

export interface Exercise {
  id: string;
  n: string;            // name
  t: ExType;
  i?: string[];         // how to do it
  x?: string[];         // common mistakes
  h?: string[];         // harder variations
  opts?: string[];
  adv?: { sets: number; val: number };
  step?: number;
}

export interface SetLog {
  done?: boolean;
  reps?: number | string;
  sec?: number | string;
  kg?: number | string;
  assistKg?: number | string;
  rir?: number | null;
  tech?: string;
  rom?: string;
}

export interface Entry {
  exId: string;
  sets: SetLog[];
  skipped?: boolean;
  opt?: number;
  machineId?: string;
  pain?: { level: number }[];
  booster?: boolean;
}

/** Sessions (calisthenics): one logged workout. */
export interface Log {
  id: string;
  date: string;        // YYYY-MM-DD
  kind?: string;       // session key, or 'skill:<id>' for a single node logged from the tree
  title?: string;
  entries: Entry[];
  durSec?: number;
  partial?: boolean;   // exited early and saved
}

export interface Rx { sets: number; lo: number; hi: number; opt?: number; assistKg?: number; kg?: number }

export interface SessionItem { exId: string; rest?: number; sets?: number; booster?: boolean }
export interface Session { n: string; focus?: string; items: SessionItem[]; plan?: boolean; old?: boolean }

export interface SkillLevel { n: string; ex?: string[]; c?: Record<string, number>; note?: string }
export interface Skill { n: string; levels: SkillLevel[]; diff?: number }

/** Skill nodes (per-user status). Done comes from `manual` or from logged sets; `skipped` never counts as progress. */
export interface SkillState {
  active?: boolean;
  manual: Record<number, { date: string; note?: string }>;
  resetAt: string | null;
  skipped?: number[];
  paused?: boolean;
}

export type CardioType = 'run' | 'walk' | 'bike' | 'swim';

/** Cardio logs. Pace and speed are always computed from km and sec. */
export interface Cardio {
  id: string;
  date: string;
  km: number;
  sec: number | null;
  act?: string;        // CardioType; older saves may hold other activities
  note?: string;
  bests?: Record<string, number>;
  needsReview?: boolean;
}

/** `look` marks settings written since black became the default, so a later choice of "System" is kept. */
export interface Settings { theme: 'system' | 'light' | 'dark'; sound: boolean; vibrate: boolean; look?: number }

export interface State {
  v: number;
  updatedAt: number;
  setupDone?: boolean;
  profile: { name: string; heightCm: number | null; weightKg: number };
  settings: Settings;
  /** Schedule: the chosen calisthenics and cardio weekdays (0 = Sunday). `schedule` is derived from them by syncPlan. */
  schedule: Record<string, { cal: string | null }>;
  calDays: number[];
  cardioDays: number[];
  overrides: Record<string, { cal?: string | null }>;
  /** Days before this date are never shown as missed. */
  programStart?: string | null;
  sessions: Record<string, Session>;
  rx: Record<string, Rx>;
  planGen?: number;
  planSig?: string;
  skills: Record<string, SkillState>;
  /** Chosen skill paths. The first one is the primary goal. */
  skillOrder: string[];
  customSkills: (Skill & { id: string })[];
  customExercises: Exercise[];
  logs: Log[];
  running: { runs: Cardio[]; goalKm?: number; goal1kSec?: number };
  /** Body-weight entries, one per date. */
  bw: { date: string; kg: number }[];
  machines: { id: string; ratio?: number }[];
  /** Dates with a finished daily stretch. */
  stretch: string[];
  [k: string]: unknown;
}
