// One data model for the whole app. Every screen reads these entities from the store;
// nothing keeps its own copy. The shape stays compatible with saves from earlier versions.

export type ExType = 'reps' | 'time' | 'assist' | 'weight' | 'weighted';

import type { Routine, Stretch, StretchDone } from './stretch';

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
/** `plan`: built from the chosen skills, named in `goals`. `mine`: built by the person, and never changed by the plan. */
export interface Session { n: string; focus?: string; items: SessionItem[]; plan?: boolean; old?: boolean; mine?: boolean; goals?: string[] }

/** `pic` is set on steps of skills people add: the figure to show, or '' for none. `how` is the written how-to. */
export interface SkillLevel { n: string; ex?: string[]; c?: Record<string, number>; note?: string; pic?: string; how?: string[] }
/** `cat`, `sub`: where a built-in skill sits in the library. `also`: other names people search for. */
export interface Skill { n: string; levels: SkillLevel[]; diff?: number; cat?: 'push' | 'pull' | 'core' | 'legs' | 'balance' | 'flex' | 'tricks' | 'plyo' | 'rings'; sub?: string; also?: string[] }

/** Skill nodes (per-user status). Done comes from `manual` or from logged sets; `skipped` never counts as progress. */
export interface SkillState {
  active?: boolean;
  manual: Record<number, { date: string; note?: string }>;
  resetAt: string | null;
  skipped?: number[];
  paused?: boolean;
}

/** An id from CARDIO in stats.ts. */
export type CardioType = string;
export type Effort = 'easy' | 'moderate' | 'hard';

/** Cardio logs. Pace, speed and calories are always computed. km is 0 for activities without a distance. */
export interface Cardio {
  id: string;
  date: string;
  km: number;
  sec: number | null;
  act?: string;        // CardioType; older saves may hold other activities
  name?: string;       // what the person calls it, when act is 'other'
  effort?: Effort;     // used for the calorie estimate when pace alone can't tell
  note?: string;
  bests?: Record<string, number>;
  needsReview?: boolean;
}

/** Units only change what is shown and typed. Everything is stored in kilograms, centimeters and kilometers. */
export interface Units { w: 'kg' | 'lb'; h: 'cm' | 'ft'; d: 'km' | 'mi' }
/** `look` marks settings written since black became the default, so a later choice of "System" is kept. */
/** `volume` is how loud the sounds are, 0 to 100. Missing in older saves, which get the default. */
export interface Settings { theme: 'system' | 'light' | 'dark'; sound: boolean; volume?: number; vibrate: boolean; units: Units; look?: number }

export interface State {
  v: number;
  updatedAt: number;
  setupDone?: boolean;
  /** The version of the terms and privacy policy this account has seen. */
  legal?: string;
  /** `weightKg` is null until the person gives a body weight. */
  profile: { name: string; heightCm: number | null; weightKg: number | null };
  settings: Settings;
  /** Schedule: the chosen calisthenics and cardio weekdays (0 = Sunday). `schedule` is derived from them by syncPlan. */
  schedule: Record<string, { cal: string | null }>;
  calDays: number[];
  cardioDays: number[];
  overrides: Record<string, { cal?: string | null }>;
  /** Days before this date are never shown as missed. */
  programStart?: string | null;
  sessions: Record<string, Session>;
  /** Weekdays (0 = Sunday) the person gave to one of their own workouts. It replaces the planned session on that day. */
  myDays: Record<string, string>;
  rx: Record<string, Rx>;
  planGen?: number;
  planSig?: string;
  skills: Record<string, SkillState>;
  /** The quick starting check from setup: question id -> answer. */
  baseline?: { date: string; a: Record<string, number> };
  /** False when the person said no to running in setup. Undefined for older saves. */
  runOn?: boolean;
  /** Chosen skill paths. The first one is the main goal: it gets the first training day of the week. */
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
  /** Stretches the person added themselves, and the routines they built. */
  myStretches: Stretch[];
  myRoutines: Routine[];
  /** Weight used for a stretch, in kg, by stretch id. */
  stretchKg: Record<string, number>;
  stretchLog: StretchDone[];
  /** Gym sessions (weights). Loads are in kilograms. */
  weights: WeightLog[];
  /** Names of lifts the person added because the library didn't have them. */
  myLifts: string[];
  /** Workouts the person built for the Weights tab. */
  liftPlans: LiftPlan[];
  /** Rest after a set in seconds, by lift name in lower case. */
  liftRest: Record<string, number>;
  [k: string]: unknown;
}

/** One set: reps and/or kilograms. Either can be left empty. */
export interface WeightSet { reps: number | null; kg: number | null }
/** One lift in a gym session. */
export interface WeightEntry { id: string; name: string; sets: WeightSet[]; note?: string }
/** A workout the person built: its name and the lifts in order. */
export interface LiftPlan { id: string; name: string; lifts: string[] }
/** One logged gym session. */
export interface WeightLog { id: string; date: string; title: string; entries: WeightEntry[]; durSec?: number }
