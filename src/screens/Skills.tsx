import { AskWeight } from '../ui/AskWeight';
import { useState } from 'react';
import { all, ask, riskOfEx, riskOfMove, riskOfSkill, agreed, missing } from '../engine/waivers';
import { RiskGate } from '../ui/Waiver';
import { restore, startNode, update, useS } from '../engine/store';
import { CATS, LEVELS, levelName, skillDef, skillsByDifficulty, type Cat, type Level } from '../engine/library';
import { findSkills } from '../engine/find';
import { markDone, pathSkills, resetNode, setPaused, skillTree, skipTo, type Node } from '../engine/training';
import { fmtShort } from '../engine/dates';
import { toast } from '../ui/toast';
import { confetti } from '../ui/confetti';
import { uid } from '../engine/dates';
import { applyBaseline } from '../engine/baseline';
import { KINDS, buildSteps, guessKind, levelsFrom, type Kind } from '../engine/skillbuild';
import { demoFor, stepDemo } from '../engine/demo';
import { loadCatalog, type Item } from '../engine/catalog';
import { Matches, ReferenceBox, useLookup } from '../ui/Matches';
import { auth } from '../cloud/auth';
import { NO_REFERENCE, sendMoveRequest, youtubeLink } from '../cloud/requests';
import { Btn, Choice, Empty, Field, Header, Icon, Sheet, go } from '../ui/kit';
import { DemoPlayer, HowToText, NoVideo, Thumb } from '../ui/Demo';
import { AddToWorkout } from './Build';
import { Photos } from '../ui/Photos';
import { HistorySheet } from '../ui/History';
import type { Skill, SkillLevel, State } from '../engine/types';

/** Steps typed by hand show a picture only when their name is exactly a move we have. */
const exactId = (d: { id: string; exact: boolean }) => (d.exact ? d.id : null);
const honest = (levels: SkillLevel[], skill: string): SkillLevel[] => levels.map(l => (l.ex?.length || l.pic !== undefined || demoFor(l.n, null, skill).exact ? l : { ...l, pic: '' }));

// One accent per category, used everywhere a path of that category appears.
const KIND_CAT: Record<Kind, Cat | 'flex'> = { pull: 'pull', push: 'push', core: 'core', legs: 'legs', balance: 'balance', stretch: 'flex', tricks: 'tricks' };
const catOf = (S: State, k: string): Cat | 'flex' => { const d = skillDef(S, k); return d?.cat || KIND_CAT[guessKind(d?.n || '') || 'core']; };
const pathClass = (S: State, k: string) => `path-${catOf(S, k)}`;

/** Where Back goes from a skill: the list it was opened from. */
let cameFrom = '/skills';
const openSkill = (k: string, from: string) => { cameFrom = from; go(`/skills/${k}`); };

const STATUS = { done: 'Done', current: 'Current', paused: 'Paused', skipped: 'Skipped', locked: 'Locked' } as const;
const undoable = (msg: string, fn: (s: State) => void) => { const prev = update(fn); toast(msg, { undo: () => restore(prev) }); };


const isCustom = (S: State, id: string) => (S.customSkills || []).some(c => c.id === id);

/** Add a skill by name. The app works out the steps, and they can be changed before or after adding. */
function NewSkillSheet({ onClose, start = '' }: { onClose: () => void; start?: string }) {
  const S = useS();
  const [name, setName] = useState(start);
  const [kind, setKind] = useState<Kind | null>(null);
  const [edited, setEdited] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [picked, setPicked] = useState<Item | 'none' | null>(null);
  const ready = name.trim().length >= 3;
  const built = ready ? buildSteps(name, kind) : null;
  const taken = built && built.from !== 'ask' ? [...skillsByDifficulty(S)].find(k => skillDef(S, k)!.n.toLowerCase() === built.n.toLowerCase()) : undefined;
  const path = built?.from === 'path' ? built.id : taken;
  const levels = built && built.from !== 'ask' ? (path ? skillDef(S, path)!.levels : edited != null ? levelsFrom(edited.split('\n').map(x => x.trim()).filter(Boolean), built.levels) : built.levels) : [];
  const type = (v: string) => { setName(v); setKind(null); setEdited(null); setPicked(null); setErr(''); };
  // A name the app has no path for is checked against the exercise list.
  const unknown = !!built && built.from !== 'known' && built.from !== 'path' && !path;
  const look = useLookup(unknown ? name : '', false);
  // The steps of a flip or a heavy lift are shown and added only once the person has agreed.
  const risk = !built ? [] : path ? riskOfSkill(S, path) : built.from === 'ask' ? [] : all(riskOfMove(name), built.from === 'type' && built.kind === 'tricks' ? ['tricks'] : [], ...built.levels.map(l => riskOfEx(l.ex?.[0])));
  const locked = missing(risk, agreed.use()).length > 0;
  const [busy, setBusy] = useState(false); // the exercise list can take a while to arrive on a slow connection
  // For a move we have no picture for, a person can ask for a video. A link or a screenshot is optional. Accounts only: it is sent to us.
  const signedIn = auth.use().status === 'in';
  const [ref, setRef] = useState(NO_REFERENCE);
  const [refErr, setRefErr] = useState('');
  const [want, setWant] = useState(false);
  const noPicture = unknown && !!look && !look.found && (picked === 'none' || !look.options.length);
  const save = (e: React.FormEvent) => { e.preventDefault(); if (busy) return; if (built && built.from !== 'ask') ask(risk, () => void add()); else void add(); };
  const add = async () => {
    if (!ready) { setErr('Type the name of a skill.'); return; }
    if (!built || built.from === 'ask') { setErr('Pick what kind of move it is.'); return; }
    if (path) { update(s => { if (!pathSkills(s).includes(path)) s.skillOrder = [...pathSkills(s), path]; }); onClose(); go(`/skills/${path}`); return; }
    const bad = stepErr(levels.map(l => l.n)); if (bad) { setErr(bad); return; }
    let item: Item | null = null;
    if (unknown) {
      setBusy(true);
      const res = (await loadCatalog())(name, false);
      setBusy(false);
      item = res.found || (picked && picked !== 'none' ? picked : null);
      if (!item && res.options.length && picked !== 'none') { setErr('Pick what you meant above, or choose “None of these”.'); return; }
    }
    const show = signedIn && !item && want ? ref : null;
    if (show && show.link.trim() && !youtubeLink(show.link)) { setRefErr('That isn’t a YouTube video link. Paste the link to one video, or clear the box.'); return; }
    if (show) void sendMoveRequest(built.n, built.from === 'type' && built.kind !== 'tricks' ? built.kind ?? null : null, show).then(r => toast(r.ok ? 'Request sent. We’ll work on a video for this move.' : `Your skill is saved, but we couldn’t send your request. ${r.error}`, { error: !r.ok }));
    // Steps about the new move itself show its picture when we have one, and nothing when we don't.
    const made = built.from === 'type' ? structuredClone(levels).map(l => (l.ex?.length || demoFor(l.n, null).exact ? l : { ...l, pic: item?.fig || '', how: item?.how })) : structuredClone(levels);
    const skill: Skill & { id: string } = { id: `custom-${uid()}`, n: built.n, diff: 5, levels: honest(made, built.n) };
    update(s => { s.customSkills = [...(s.customSkills || []), skill]; s.skillOrder = [...pathSkills(s), skill.id]; if (s.baseline) applyBaseline(s, s.baseline.a); });
    onClose(); go(`/skills/${skill.id}`);
  };
  return (
    <Sheet open onClose={onClose} title="New skill">
      <form onSubmit={save} noValidate>
        <Field label="Skill name">{i => <input id={i} className="inp" maxLength={40} autoComplete="off" placeholder="e.g. Dragon flag" value={name} onChange={e => type(e.target.value)} />}</Field>
        {unknown && <Matches look={look} picked={picked} onPick={p => { setErr(''); if (p === 'none') setPicked(p); else { type(p.n.slice(0, 40)); setPicked(p); } }} />}
        {noPicture && signedIn && <ReferenceBox want={want} onWant={v => { setWant(v); setRefErr(''); }} value={ref} onChange={r => { setRef(r); setRefErr(''); }} error={refErr} />}
        {built && (built.from === 'ask' || (built.from === 'type' && kind)) && <Choice label="We don’t know this one yet. What kind of move is it?" value={kind ?? undefined} options={KINDS} onChange={k => { setKind(k); setEdited(null); setErr(''); }} />}
        {locked && built?.from !== 'ask' && <p className="small muted">You’ll see its steps after a short safety question.</p>}
        {levels.length > 0 && !locked && built && built.from !== 'ask' && <>
          <div className="row between"><h3 className="steps-h">Steps to {path ? skillDef(S, path)!.n : built.n}</h3>{!path && <Btn small onClick={() => setEdited(edited == null ? built.levels.map(l => l.n).join('\n') : null)}>{edited == null ? 'Edit' : 'Undo edits'}</Btn>}</div>
          {built.from === 'type' && <p className="small muted">This one isn’t in our list, so these steps are a starting point for {KINDS.find(k => k[0] === built.kind)![1].toLowerCase()} moves. Edit them to fit.</p>}
          {edited != null && !path && <Field label="Steps, easiest first" hint="one per line">{i => <textarea id={i} className="inp" rows={8} value={edited} onChange={e => { setEdited(e.target.value); setErr(''); }} />}</Field>}
          <ol className="list steplist">{levels.map((l, i) => <li key={i} className="exrow"><b className="num">{i + 1}</b><span className="grow">{l.n}</span><Thumb id={l.ex?.length || built.from !== 'type' ? exactId(demoFor(l.n, l.ex?.[0], path ? skillDef(S, path)!.n : built.n)) : picked && picked !== 'none' ? picked.fig : look?.found?.fig} /></li>)}</ol>
        </>}
        {err && <p className="err" role="alert">{err}</p>}
        <Btn kind="pri" block type="submit" disabled={busy}>{busy ? 'Checking the exercise list…' : path && pathSkills(S).includes(path) ? 'Open this skill' : 'Add skill'}</Btn>
      </form>
    </Sheet>
  );
}
const stepErr = (list: string[]) => (list.length < 2 ? 'Add at least two steps, one per line.' : list.length > 20 ? 'Twenty steps at most.' : list.some(x => x.length > 60) ? 'Keep each step under 60 characters.' : null);

/** Rename one of your own skills or change its steps. Steps that aren't reworded keep their exercise and target. */
function EditSkillSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const S = useS();
  const cur = S.customSkills.find(c => c.id === id)!;
  const [name, setName] = useState(cur.n);
  const [steps, setSteps] = useState(cur.levels.map(l => l.n).join('\n'));
  const [errs, setErrs] = useState<{ name?: string; steps?: string | null }>({});
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const list = steps.split('\n').map(x => x.trim()).filter(Boolean), n = name.trim();
    const bad = { name: !n ? 'Give the skill a name.' : skillsByDifficulty(S).some(k => k !== id && skillDef(S, k)!.n.toLowerCase() === n.toLowerCase()) ? 'You already have a skill with this name.' : undefined, steps: stepErr(list) };
    setErrs(bad);
    if (bad.name || bad.steps) return;
    update(s => { s.customSkills = s.customSkills.map(c => (c.id === id ? { ...c, n, levels: honest(levelsFrom(list, c.levels), n) } : c)); });
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title="Edit skill">
      <form onSubmit={save} noValidate>
        <Field label="Skill name" error={errs.name}>{(i, d) => <input id={i} aria-describedby={d} className="inp" maxLength={40} value={name} onChange={e => setName(e.target.value)} />}</Field>
        <Field label="Steps, easiest first" hint="one per line" error={errs.steps}>{(i, d) => <textarea id={i} aria-describedby={d} className="inp" rows={9} value={steps} onChange={e => setSteps(e.target.value)} />}</Field>
        <p className="small muted">Progress stays with each step’s position in the list.</p>
        <Btn kind="pri" block type="submit">Save changes</Btn>
      </form>
    </Sheet>
  );
}

/** The single node component used by every skill path. */
function NodeRow({ node, demo, onOpen, action }: { node: Node; demo: string | null | undefined; onOpen: () => void; action?: React.ReactNode }) {
  const sub = node.status === 'done' ? `Done ${fmtShort(node.date!)}${node.note ? ` · ${node.note}` : ''}`
    : node.target;
  return (
    <li className={`node ${node.status}`}>
      <button type="button" onClick={onOpen} aria-label={`${node.n}: ${STATUS[node.status]}. ${sub}`}>
        <i className="dot" aria-hidden="true">{node.status === 'done' ? <Icon n="check" size={16} /> : node.status === 'locked' ? <Icon n="lock" size={16} /> : node.status === 'paused' ? <Icon n="pause" size={16} /> : node.i + 1}</i>
        <span className="grow">
          <b>{node.n.replace(/ s$/, '\u00a0s')}</b>
          <span className="small muted">{sub}</span>
          {(node.status === 'current' || node.status === 'paused' || node.status === 'skipped') && <span className={`tagx ${node.status}`}>{STATUS[node.status]}</span>}
        </span>
        <Thumb id={demo} />
      </button>
      {action && <div className="node-act">{action}</div>}
    </li>
  );
}

function NodeSheet({ skill, node, onClose }: { skill: string; node: Node | null; onClose: () => void }) {
  const [note, setNote] = useState('');
  const [adding, setAdding] = useState(false);
  const S = useS(), tree = skillTree(S, skill);
  if (!node) return null;
  const demo = stepDemo(S, skill, node.i), how = skillDef(S, skill)?.levels[node.i]?.how;
  const earlierOpen = tree.nodes.some(n => n.i < node.i && n.status !== 'done' && n.status !== 'skipped');
  const act = (msg: string, fn: (s: State) => void) => { undoable(msg, fn); setNote(''); onClose(); };
  return (
    <Sheet open onClose={onClose} title={node.n}><RiskGate kinds={riskOfEx(node.exId || demo?.id)} onBack={onClose}>
      {demo ? <DemoPlayer id={demo.id} label={node.n} /> : <NoVideo />}
      <p className="target">{node.target}</p>
      {node.pct && <AskWeight why="needed for this target" />}
      {(node.exId || demo?.exact) && <HowToText id={node.exId || demo!.id} />}
      {how?.length ? <details open={!demo}><summary>How to do it</summary><ol>{how.map((t, i) => <li key={i}>{t}</li>)}</ol></details> : null}
      {node.exId && <Btn block onClick={() => setAdding(true)}><Icon n="plus" />Add to one of my workouts</Btn>}
      <AddToWorkout exId={adding ? node.exId : null} onClose={() => setAdding(false)} />
      {node.status === 'done' ? <>
        <p className="note ok">{node.manual ? `You marked this done on ${fmtShort(node.date!)}.` : `Done from your logged sets on ${fmtShort(node.date!)}.`}</p>
        {node.manual && <Btn block onClick={() => act('Node reset.', s => resetNode(s, skill, node.i))}>Reset this node</Btn>}
      </> : <>
        {node.status === 'locked' && node.prereq && (catOf(S, skill) === 'tricks' ? <p className="note warn">Do “{node.prereq}” first.</p> : <p className="note info">Usually comes after “{node.prereq}”. That is a hint, not a rule.</p>)}
        <div className="field">
          <label htmlFor="nn">Level or reps note<span className="hint"> · optional</span></label>
          <input id="nn" className="inp" maxLength={80} placeholder="e.g. 3 clean reps" value={note} onChange={e => setNote(e.target.value)} />
        </div>
        <div className="actions col">
          <Btn kind="pri" block onClick={() => { act('Marked done.', s => markDone(s, skill, node.i, note)); confetti(110); }}>Mark done</Btn>
          {earlierOpen && <Btn block onClick={() => act('Skipped ahead. Earlier nodes are marked skipped, not done.', s => skipTo(s, skill, node.i))}>Skip to this node</Btn>}
          {node.status === 'skipped' && <Btn block onClick={() => act('Node unskipped.', s => resetNode(s, skill, node.i))}>Unskip this node</Btn>}
        </div>
      </>}
    </RiskGate></Sheet>
  );
}

/** One skill path as a vertical tree. Any node can be opened; nothing is ever blocked. */
export function SkillTree({ id }: { id: string }) {
  const S = useS(), said = agreed.use();
  const [open, setOpen] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const def = skillDef(S, id);
  if (!def) return <main className="screen"><Header title="Skills" back={() => go('/skills')} /><Empty text="That skill is no longer in the library." action="Back to skills" onAction={() => go('/skills')} /></main>;
  const tree = skillTree(S, id), cur = tree.cur;
  const mine = pathSkills(S), on = mine.includes(id), risk = riskOfSkill(S, id);
  if (missing(risk, said).length) return (
    <main className={`screen ${pathClass(S, id)}`}>
      <Header title={def.n} back={() => go(cameFrom)} />
      <section className="card"><RiskGate kinds={risk} onBack={() => go(cameFrom)}>{null}</RiskGate></section>
    </main>
  );
  return (
    <main className={`screen ${pathClass(S, id)}`}>
      <Header title={def.n} back={() => go(cameFrom)} sub="Tap a step to see how to do it, mark it done or skip to it." />
      {catOf(S, id) === 'tricks' && <p className="note warn">Flips and tricks can cause serious injuries. Learn them with a coach or an experienced spotter, on soft mats, and take the steps in order.</p>}
      {!cur && <section className="hero done"><span className="tag">Path complete</span><h2 className="display">Every node is done</h2></section>}
      <ol className="tree">{tree.nodes.map(n => <NodeRow key={n.i} node={n} demo={stepDemo(S, id, n.i)?.id} onOpen={() => setOpen(n.i)} action={cur && n.i === cur.i ? (tree.paused
        ? <Btn kind="pri" block onClick={() => update(s => setPaused(s, id, false))}>Resume this path</Btn>
        : cur.exId
          ? <Btn kind="pri" block onClick={() => { startNode(id, cur.exId!); go('/workout'); }}>Log it now</Btn>
          : <Btn kind="pri" block onClick={() => setOpen(cur.i)}>Mark done</Btn>) : undefined} />)}</ol>
      <Photos title="Your progress photos" key={id} group={`skill-${id}`} end={cur ? 'Now' : 'Finished'} />
      <div className="actions col">
        {on && cur && !tree.paused && <Btn block onClick={() => update(s => setPaused(s, id, true))}>Pause this path</Btn>}
        {on && mine[0] !== id && <Btn block onClick={() => update(s => { s.skillOrder = [id, ...pathSkills(s).filter(k => k !== id)]; })}>Make this my main goal</Btn>}
        {isCustom(S, id) && <Btn block onClick={() => setEditing(true)}>Edit this skill</Btn>}
        {isCustom(S, id) && <Btn kind="danger" block onClick={() => { const prev = update(s => { s.customSkills = s.customSkills.filter(c => c.id !== id); s.skillOrder = (s.skillOrder || []).filter(k => k !== id); delete s.skills[id]; }); toast(`${def.n} deleted.`, { undo: () => restore(prev) }); go('/skills'); }}>Delete this skill</Btn>}
        {on
          ? <Btn kind="ghost" block onClick={() => { undoable(`${def.n} removed from your paths.`, s => { s.skillOrder = pathSkills(s).filter(k => k !== id); }); go('/skills'); }}>Remove from my paths</Btn>
          : <Btn block onClick={() => update(s => { s.skillOrder = [...pathSkills(s), id]; })}>Add to my paths</Btn>}
      </div>
      {editing && <EditSkillSheet id={id} onClose={() => setEditing(false)} />}
      <NodeSheet skill={id} node={open == null ? null : tree.nodes[open]} onClose={() => setOpen(null)} />
    </main>
  );
}

/** The exercise that stands for a whole path: its hardest step that has a picture. */
const goalEx = (S: State, k: string) => {
  for (let i = skillDef(S, k)!.levels.length - 1; i >= 0; i--) { const d = stepDemo(S, k, i); if (d) return d.id; }
  return null;
};

/** Which types and levels are picked in each category. Kept while the app is open, so Back returns to the same list. */
const picks: Partial<Record<Cat, { sub: string; level: Level | '' }>> = {};
let typed = '';

/** One skill as a picture card. */
function SkillCard({ id, from, where }: { id: string; from: string; where?: boolean }) {
  const S = useS();
  const d = skillDef(S, id)!, on = pathSkills(S).includes(id), c = CATS.find(x => x.id === catOf(S, id));
  return (
    <li className={pathClass(S, id)}>
      <button type="button" className="skillcard" onClick={() => openSkill(id, from)}>
        <Thumb id={goalEx(S, id)} />
        <b>{d.n}</b>
        <span className="small muted">{where && c ? `${c.n} · ` : ''}{levelName(d.diff)}</span>
        {on && <span className="tagx current">On my paths</span>}
      </button>
    </li>
  );
}

/** Built-in skills, easiest first. One the person already added under the same name is left out. */
const library = (S: State) => {
  const own = new Set((S.customSkills || []).map(c => c.n.toLowerCase()));
  return skillsByDifficulty(S).filter(k => { const d = skillDef(S, k)!; return d.cat && !own.has(d.n.toLowerCase()); });
};

/** One category: pick a type of move and a level, then a skill. */
export function SkillCategory({ id }: { id: string }) {
  const S = useS();
  const cat = CATS.find(c => c.id === id);
  const [pick, setPick] = useState(cat && picks[cat.id] || { sub: '', level: '' as Level | '' });
  if (!cat) return <main className="screen"><Header title="Skills" back={() => go('/skills')} /><Empty text="That category doesn’t exist." action="Back to skills" onAction={() => go('/skills')} /></main>;
  const set = (p: Partial<typeof pick>) => { const n = { ...pick, ...p }; picks[cat.id] = n; setPick(n); };
  const inCat = library(S).filter(k => skillDef(S, k)!.cat === cat.id);
  const shown = inCat.filter(k => { const d = skillDef(S, k)!; return (!pick.sub || d.sub === pick.sub) && (!pick.level || levelName(d.diff) === pick.level); });
  const subs = cat.subs.filter(sub => shown.some(k => skillDef(S, k)!.sub === sub));
  return (
    <main className={`screen path-${cat.id}`}>
      <Header title={cat.n} back={() => go('/skills')} sub={`${inCat.length} skills. ${cat.about}.`} />
      <Choice label="Type" value={pick.sub} options={[['', 'All'], ...cat.subs.map(x => [x, x] as [string, string])]} onChange={sub => set({ sub })} />
      <Choice label="Level" value={pick.level} options={[['', 'All'], ...LEVELS.filter(l => inCat.some(k => levelName(skillDef(S, k)!.diff) === l)).map(l => [l, l] as [Level, string])]} onChange={level => set({ level })} />
      {subs.map(sub => { const list = shown.filter(k => skillDef(S, k)!.sub === sub); return (
        <section key={sub} className="skillsec" aria-label={sub}>
          <h2>{sub}<span className="count">{list.length}</span></h2>
          <ul className="skillgrid">{list.map(k => <SkillCard key={k} id={k} from={`/skills/in/${cat.id}`} />)}</ul>
        </section>
      ); })}
      {!subs.length && <div className="card"><Empty text="No skills of this type at this level." action="Show all levels" onAction={() => set({ level: '' })} /></div>}
    </main>
  );
}

export default function Skills() {
  const S = useS();
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState(typed);
  const [allMine, setAllMine] = useState(false);
  const [calendar, setCalendar] = useState(false);
  const mine = pathSkills(S), lib = library(S), found = q.trim() ? findSkills(S, q) : null;
  const type = (v: string) => { typed = v; setQ(v); };
  const add = <Btn block onClick={() => setAdding(true)}><Icon n="plus" />New skill</Btn>;
  return (
    <main className="screen">
      <Header title="Skills" sub={`${lib.length} skills, each with its own path.`} />
      <div className="searchbox">
        <Icon n="search" />
        <input className="inp" type="search" aria-label="Search skills" placeholder="Search skills" autoComplete="off" maxLength={40} value={q} onChange={e => type(e.target.value)} />
      </div>
      {found ? <>
        <h2>Results<span className="count">{found.length}</span></h2>
        {found.length ? <ul className="skillgrid">{found.map(k => <SkillCard key={k} id={k} from="/skills" where />)}</ul>
          : <div className="card"><Empty text={`Nothing called “${q.trim()}”. You can add it yourself.`} /></div>}
        {add}
      </> : <>
        <Btn block onClick={() => setCalendar(true)}><Icon n="chart" size={16} />Workout calendar</Btn>
        <h2>My paths</h2>
        {mine.length ? (allMine || mine.length <= 4 ? mine : mine.slice(0, 3)).map((k, i) => {
          const t = skillTree(S, k);
          return (
            <button key={k} type="button" className={`card pathcard ${pathClass(S, k)}`} onClick={() => openSkill(k, '/skills')}>
              <Thumb id={t.cur ? stepDemo(S, k, t.cur.i)?.id : goalEx(S, k)} />
              <span className="grow">
                <b>{skillDef(S, k)!.n}</b>{i === 0 && <span className="tagx current">Main goal</span>}
                <span className="small muted">{t.cur ? `${t.paused ? 'Paused at' : 'Next up'}: ${t.cur.n}` : 'Every node is done'}</span>
              </span>
              <Icon n="chev" />
            </button>
          );
        }) : <div className="card"><Empty text="No paths yet. Pick a category below and add a skill to start your tree." /></div>}
        {!allMine && mine.length > 4 && <Btn block onClick={() => setAllMine(true)}>Show all {mine.length} paths</Btn>}
        <h2>Find a skill</h2>
        <ul className="catgrid">
          {CATS.map(c => (
            <li key={c.id} className={`path-${c.id}`}>
              <button type="button" className="catcard" onClick={() => go(`/skills/in/${c.id}`)}>
                <Thumb id={c.pic} />
                <b>{c.n}</b>
                <span className="small muted">{c.about}</span>
                <span className="catn">{lib.filter(k => skillDef(S, k)!.cat === c.id).length} skills</span>
              </button>
            </li>
          ))}
        </ul>
        {S.customSkills.some(c => !mine.includes(c.id)) && <>
          <h2>Skills I added</h2>
          <ul className="skillgrid">{S.customSkills.filter(c => !mine.includes(c.id)).map(c => <SkillCard key={c.id} id={c.id} from="/skills" />)}</ul>
        </>}
        <h2>Can’t find a move?</h2>
        {add}
      </>}
      {calendar && <HistorySheet open only="cal" onClose={() => setCalendar(false)} />}
      {adding && <NewSkillSheet start={found && !found.length ? q.trim() : ''} onClose={() => setAdding(false)} />}
    </main>
  );
}
