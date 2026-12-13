// Data model. It matches the save format of the original Calisthenics Coach,
// so a save exported from the Claude version imports here unchanged.

export type ExType = 'reps' | 'time' | 'assist' | 'weight' | 'weighted';

export interface Exercise {
  id: string;
  n: string;            // name
  t: ExType;
  d?: number;           // difficulty 1-10
  cat?: string;         // 'gym' for gym-only lifts
  eq?: string[];        // equipment needed (all)
  eqAny?: string[];     // equipment needed (any one)
  m?: string[];         // muscles
  sk?: string[];        // skills it builds
  i?: string[];         // instructions
  x?: string[];         // common mistakes
  s?: string[];         // safety notes
  e?: string[];         // easier variations
  h?: string[];         // harder variations
  opts?: string[];
  rest?: number;
  start?: { sets: number; lo: number; hi: number };
}

export interface SetLog {
  done?: boolean;
  reps?: number | string;
  sec?: number | string;
  kg?: number | string;
  assistKg?: number | string;
  rir?: number | null;
  tech?: 'poor' | string;
  rom?: 'partial' | string;
}

export interface Entry {
  exId: string;
  sets: SetLog[];
  skipped?: boolean;
  opt?: number;
  machineId?: string;
  note?: string;
  pain?: { level: number }[];
  booster?: boolean;
}

export interface Log {
  id: string;
  date: string;        // YYYY-MM-DD
  kind?: string;       // session key or 'manual'
  entries: Entry[];
  bw?: number;
  note?: string;
  reduced?: boolean;
}

export interface Rx { sets: number; lo: number; hi: number; opt?: number; assistKg?: number; kg?: number; machineId?: string }

export interface SessionItem { exId: string; rest?: number; sets?: number; booster?: boolean; second?: boolean }
export interface Session { n: string; short?: string; focus?: string; note?: string; warmup?: [string, number][]; items: SessionItem[] }

export interface SkillLevel { n: string; ex?: string[]; c?: Record<string, number>; note?: string }
export interface Skill { n: string; icon?: string; diff?: number; levels: SkillLevel[]; active?: boolean; primary?: boolean; custom?: boolean }

export interface RunSplit { km: number; sec: number; partial?: boolean; gap?: boolean }
export interface Run {
  id: string;
  date: string;
  km: number;
  sec: number | null;
  src: 'gps' | 'gpx' | 'manual';
  env?: 'outdoor' | 'treadmill';
  note?: string;
  vis?: 'private' | 'friends' | 'public';
  splitsKm?: RunSplit[];
  splitsMi?: RunSplit[];
  bests?: Record<string, number>;
  mw?: { runKm: number; runSec: number | null; walkKm: number; walkSec: number | null };
  needsReview?: boolean;
  moving?: number;
  elevGain?: number;
}

export interface State {
  v?: number;
  updatedAt?: number;
  profile: { name?: string; heightCm: number; weightKg: number; wUnit?: 'kg' | 'lb'; hUnit?: 'cm' | 'ft'; theme?: string };
  settings: { where?: string[]; autoApply?: boolean };
  schedule: Record<string, { cal: string | null; gymLabel?: string }>;
  restDays: number[];
  overrides: Record<string, { cal?: string | null; skip?: boolean; from?: string }>;
  sessions: Record<string, Session>;
  rx: Record<string, Rx>;
  skills: Record<string, { active: boolean; manual: Record<number, { date: string; note?: string }>; resetAt: string | null }>;
  skillOrder: string[];
  customSkills: (Skill & { id: string })[];
  customExercises: Exercise[];
  logs: Log[];
  running: { runs: Run[]; unit?: 'km' | 'mi'; weekGoalKm?: number };
  machines: { id: string; name: string; inc?: number; ratio?: number }[];
  equipment: Record<string, boolean>;
  placeEq?: Record<string, Record<string, boolean>>;
  programStart?: string | null;
  coachName?: string;
  community?: { hideRun?: boolean };
  [k: string]: unknown;
}
