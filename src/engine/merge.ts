import type { Session, SkillState, State } from './types';

// Joins two copies of one account's data that were changed apart. `base` is the copy both started from (the last one this
// device and the cloud agreed on). Something is only treated as deleted when it is in `base` and gone from one of the two,
// and then it stays deleted. Without a base nothing is dropped.

type Dict = Record<string, any>;
/** The same text for the same content, whatever the order of the keys. Missing and undefined are the same. */
const canon = (x: unknown): string => {
  if (Array.isArray(x)) return `[${x.map(canon).join(',')}]`;
  if (x && typeof x === 'object') return `{${Object.keys(x).filter(k => (x as Dict)[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${canon((x as Dict)[k])}`).join(',')}}`;
  return JSON.stringify(x) ?? 'null';
};
const same = (a: unknown, b: unknown) => a === b || canon(a) === canon(b);

/** Which copy was saved last. It decides when both changed the same single thing. */
type Newest = 'l' | 'r';

/** One value: the side that changed it wins, and the newest when both did. */
function one<T>(b: T | undefined, l: T, r: T, hasBase: boolean, newest: Newest): T {
  if (same(l, r)) return l;
  if (hasBase && same(l, b)) return r;
  if (hasBase && same(r, b)) return l;
  return newest === 'l' ? l : r;
}

/** Values under keys: exercise targets, saved weights, days off plan. Each key is joined by itself. */
function dict<T>(b: Record<string, T> | undefined, l: Record<string, T> = {}, r: Record<string, T> = {}, newest: Newest, join?: (b: T | undefined, l: T, r: T) => T): Record<string, T> {
  const out: Record<string, T> = {};
  for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
    const inL = Object.hasOwn(l, k), inR = Object.hasOwn(r, k), inB = !!b && Object.hasOwn(b, k);
    if (inL && inR) out[k] = join ? join(inB ? b[k] : undefined, l[k], r[k]) : one(inB ? b[k] : undefined, l[k], r[k], inB, newest);
    else if (!inB) out[k] = inL ? l[k] : r[k];
    // In the base and gone from one side: deleted there, so it stays deleted.
  }
  return out;
}

/** A list whose items have an id (or a date). Two items that share an id by accident are both kept. */
function list<T>(b: T[] | undefined, l: T[] = [], r: T[] = [], idOf: (x: T) => string, newest: Newest): T[] {
  const keyed = (a: T[]) => {
    const seen: Record<string, number> = {}, out: Record<string, T> = {};
    for (const x of a) { const id = idOf(x), n = (seen[`#${id}`] = (seen[`#${id}`] || 0) + 1); out[`${n}#${id}`] = x; }
    return out;
  };
  return Object.values(dict(b && keyed(b), keyed(l), keyed(r), newest));
}

/** Plain names or dates, each at most once: stretch days, own lifts, chosen skills. The newest copy decides the order. */
function set(b: string[] | undefined, l: string[] = [], r: string[] = [], newest: Newest): string[] {
  const [first, second] = newest === 'l' ? [l, r] : [r, l];
  const L = new Set(l), R = new Set(r), B = new Set(b || []);
  return [...new Set([...first, ...second])].filter(x => (L.has(x) && R.has(x)) || !B.has(x));
}

/**
 * Entries without an id. The same stretch really can be done twice, so equal entries are counted rather than merged:
 * what was there before, plus what each device added, minus what each took away.
 */
function counted<T>(b: T[] | undefined, l: T[] = [], r: T[] = []): T[] {
  const tally = (a: T[]) => { const m = new Map<string, number>(); for (const x of a) { const k = canon(x); m.set(k, (m.get(k) || 0) + 1); } return m; };
  const L = tally(l), R = tally(r), B = b && tally(b), out: T[] = [], given = new Map<string, number>();
  for (const x of [...l, ...r]) {
    const k = canon(x), nl = L.get(k) || 0, nr = R.get(k) || 0;
    const want = B ? nl + nr - (B.get(k) || 0) : Math.max(nl, nr), n = given.get(k) || 0;
    if (n < want) { out.push(x); given.set(k, n + 1); }
  }
  return out;
}

const byId = (x: { id: string }) => x.id;
const oldestFirst = <T extends { date: string }>(a: T[]) => a.slice().sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0));

function skill(b: SkillState | undefined, l: SkillState, r: SkillState, newest: Newest): SkillState {
  const has = !!b, manual = dict(b?.manual, l.manual, r.manual, newest) as SkillState['manual'];
  const nums = (a?: number[]) => (a || []).map(String);
  return {
    ...one<Dict>(b, l, r, has, newest) as SkillState,
    active: one(b?.active, l.active, r.active, has, newest), paused: one(b?.paused, l.paused, r.paused, has, newest), resetAt: one(b?.resetAt, l.resetAt, r.resetAt, has, newest),
    manual,
    // A step ticked on one device is no longer skipped.
    skipped: set(b && nums(b.skipped), nums(l.skipped), nums(r.skipped), newest).map(Number).filter(i => !manual[i]),
  };
}

/** Joins `l` (this device) and `r` (the cloud). Both, and `b`, must already be repaired by `normalize`. */
export function mergeStates(b: State | null, l: State, r: State): State {
  const newest: Newest = l.updatedAt >= r.updatedAt ? 'l' : 'r', has = !!b;
  const top = newest === 'l' ? l : r;
  const fields = (k: string): Dict => dict<any>((b as Dict | null)?.[k], (l as Dict)[k], (r as Dict)[k], newest);
  const ids = <T extends { id: string }>(k: string): T[] => list<T>((b as Dict | null)?.[k], (l as Dict)[k], (r as Dict)[k], byId, newest);

  // Anything without a rule of its own is a single setting.
  const out = {} as Dict;
  for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) out[k] = one((b as Dict | null)?.[k], (l as Dict)[k], (r as Dict)[k], has, newest);

  for (const k of ['rx', 'overrides', 'myDays', 'stretchKg', 'liftRest', 'profile']) out[k] = fields(k);
  out.settings = { ...fields('settings'), units: dict<any>(b?.settings.units, l.settings.units as any, r.settings.units as any, newest) };
  out.skills = dict(b?.skills, l.skills, r.skills, newest, (x, y, z) => skill(x, y, z, newest));

  for (const k of ['customSkills', 'customExercises', 'myStretches', 'myRoutines', 'liftPlans', 'machines']) out[k] = ids(k);
  out.logs = oldestFirst(ids<State['logs'][number]>('logs'));
  out.weights = oldestFirst(ids<State['weights'][number]>('weights'));
  out.running = { ...fields('running'), runs: oldestFirst(list(b?.running.runs, l.running.runs, r.running.runs, byId, newest)).reverse() };
  out.bw = oldestFirst(list(b?.bw, l.bw, r.bw, x => x.date, newest));
  if (out.bw.length) out.profile.weightKg = out.bw[out.bw.length - 1].kg; // the profile always follows the latest weigh-in

  out.stretch = set(b?.stretch, l.stretch, r.stretch, newest).sort();
  out.stretchLog = oldestFirst(counted(b?.stretchLog, l.stretchLog, r.stretchLog));
  out.myLifts = set(b?.myLifts, l.myLifts, r.myLifts, newest);
  out.skillOrder = set(b?.skillOrder, l.skillOrder, r.skillOrder, newest);

  // The person's own workouts are joined one by one. The planned ones belong together, so they come from one copy, and
  // the plan is rebuilt after this when it no longer fits the joined goals.
  const pick = (s: State | null, mine: boolean) => (s ? Object.fromEntries(Object.entries(s.sessions).filter(([, x]) => !!x.mine === mine)) : undefined) as Record<string, Session>;
  out.sessions = { ...pick(top, false), ...dict(b ? pick(b, true) : undefined, pick(l, true), pick(r, true), newest) };
  out.planSig = top.planSig; out.schedule = top.schedule;
  out.planGen = Math.max(l.planGen || 0, r.planGen || 0) || undefined;

  out.updatedAt = Math.max(l.updatedAt, r.updatedAt) + 1;
  return out as State;
}
