import { useState } from 'react';
import { restore, startNode, update, useS } from '../engine/store';
import { skillDef, skillsByDifficulty } from '../engine/library';
import { markDone, pathSkills, resetNode, setPaused, skillTree, skipTo, type Node } from '../engine/training';
import { fmtShort } from '../engine/dates';
import { toast } from '../ui/toast';
import { confetti } from '../ui/confetti';
import { uid } from '../engine/dates';
import { Btn, Empty, Field, Header, Icon, Sheet, go } from '../ui/kit';
import type { Skill, State } from '../engine/types';

// One accent per kind of path, used everywhere that path appears.
const GROUP: Record<string, 'pull' | 'push' | 'balance' | 'core'> = {
  pullup: 'pull', muscleup: 'pull', frontlever: 'pull', backlever: 'pull', highpull: 'pull', oapullup: 'pull', humanflag: 'pull',
  pushupProg: 'push', planche: 'push', pbdip: 'push', planchepu: 'push', ninety: 'push', elbowlever: 'push', oael: 'push',
  handstand: 'balance', hspu: 'balance', hswalk: 'balance', press: 'balance', oahs: 'balance',
};
const pathClass = (k: string) => `path-${GROUP[k] || 'core'}`;

const STATUS = { done: 'Done', current: 'Current', paused: 'Paused', skipped: 'Skipped', locked: 'Locked' } as const;
const undoable = (msg: string, fn: (s: State) => void) => { const prev = update(fn); toast(msg, { undo: () => restore(prev) }); };


const isCustom = (S: State, id: string) => (S.customSkills || []).some(c => c.id === id);

/** Create or edit your own skill path. Each line is one step; steps are marked done by hand. */
function CustomSkillSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const S = useS();
  const cur = id ? (S.customSkills || []).find(c => c.id === id) : null;
  const [name, setName] = useState(cur?.n || '');
  const [steps, setSteps] = useState(cur ? cur.levels.map(l => l.n).join('\n') : '');
  const [errs, setErrs] = useState<{ name?: string; steps?: string }>({});
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const list = steps.split('\n').map(x => x.trim()).filter(Boolean);
    const n = name.trim();
    const bad = {
      name: !n ? 'Give the skill a name.' : n.length > 40 ? 'Keep the name under 40 characters.'
        : [...skillsByDifficulty(S)].some(k => k !== id && skillDef(S, k)!.n.toLowerCase() === n.toLowerCase()) ? 'You already have a skill with this name.' : undefined,
      steps: list.length < 2 ? 'Add at least two steps, one per line.' : list.length > 20 ? 'Twenty steps at most.' : list.some(x => x.length > 60) ? 'Keep each step under 60 characters.' : undefined,
    };
    setErrs(bad);
    if (bad.name || bad.steps) return;
    const skill: Skill & { id: string } = { id: id || `custom-${uid()}`, n, diff: cur?.diff ?? 5, levels: list.map(x => ({ n: x })) };
    update(s => {
      s.customSkills = (s.customSkills || []).filter(c => c.id !== skill.id).concat(skill);
      if (!id) s.skillOrder = [...pathSkills(s), skill.id];
    });
    onClose();
    if (!id) go(`/skills/${skill.id}`);
  };
  return (
    <Sheet open onClose={onClose} title={id ? 'Edit skill' : 'New skill'}>
      <form onSubmit={save} noValidate>
        <Field label="Skill name" error={errs.name}>{(i, d) => <input id={i} aria-describedby={d} className="inp" maxLength={40} placeholder="e.g. Dragon flag" value={name} onChange={e => setName(e.target.value)} />}</Field>
        <Field label="Steps, easiest first" hint="one per line" error={errs.steps}>{(i, d) => <textarea id={i} aria-describedby={d} className="inp" rows={6} placeholder={'Tuck hold\nOne leg out\nFull hold'} value={steps} onChange={e => setSteps(e.target.value)} />}</Field>
        <p className="small muted">Your own skills are tracked by hand: open a step and mark it done. They do not add workouts to your plan.{id ? ' Changing steps keeps progress by position.' : ''}</p>
        <Btn kind="pri" block type="submit">{id ? 'Save changes' : 'Add skill'}</Btn>
      </form>
    </Sheet>
  );
}

/** The single node component used by every skill path. */
function NodeRow({ node, onOpen, action }: { node: Node; onOpen: () => void; action?: React.ReactNode }) {
  const sub = node.status === 'done' ? `Done ${fmtShort(node.date!)}${node.note ? ` · ${node.note}` : ''}`
    : node.target;
  return (
    <li className={`node ${node.status}`}>
      <button type="button" onClick={onOpen} aria-label={`${node.n}: ${STATUS[node.status]}. ${sub}`}>
        <i className="dot" aria-hidden="true">{node.status === 'done' ? <Icon n="check" size={16} /> : node.status === 'locked' ? <Icon n="lock" size={16} /> : node.status === 'paused' ? <Icon n="pause" size={16} /> : node.i + 1}</i>
        <span className="grow">
          <b>{node.n}</b>
          <span className="small muted">{sub}</span>
        </span>
        <span className={`tagx ${node.status}`}>{STATUS[node.status]}</span>
      </button>
      {action && <div className="node-act">{action}</div>}
    </li>
  );
}

function NodeSheet({ skill, node, onClose }: { skill: string; node: Node | null; onClose: () => void }) {
  const [note, setNote] = useState('');
  const tree = skillTree(useS(), skill);
  if (!node) return null;
  const earlierOpen = tree.nodes.some(n => n.i < node.i && n.status !== 'done' && n.status !== 'skipped');
  const act = (msg: string, fn: (s: State) => void) => { undoable(msg, fn); setNote(''); onClose(); };
  return (
    <Sheet open onClose={onClose} title={node.n}>
      <p className="muted">{node.target}</p>
      {node.status === 'done' ? <>
        <p className="note ok">{node.manual ? `You marked this done on ${fmtShort(node.date!)}.` : `Done from your logged sets on ${fmtShort(node.date!)}.`}</p>
        {node.manual && <Btn block onClick={() => act('Node reset.', s => resetNode(s, skill, node.i))}>Reset this node</Btn>}
      </> : <>
        {node.status === 'locked' && node.prereq && <p className="note info">Usually comes after “{node.prereq}”. That is a hint, not a rule.</p>}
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
    </Sheet>
  );
}

/** One skill path as a vertical tree. Any node can be opened; nothing is ever blocked. */
export function SkillTree({ id }: { id: string }) {
  const S = useS();
  const [open, setOpen] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const def = skillDef(S, id);
  if (!def) return <main className="screen"><Header title="Skills" back={() => go('/skills')} /><Empty text="That skill is no longer in the library." action="Back to skills" onAction={() => go('/skills')} /></main>;
  const tree = skillTree(S, id), cur = tree.cur;
  const mine = pathSkills(S), on = mine.includes(id);
  return (
    <main className={`screen ${pathClass(id)}`}>
      <Header title={def.n} back={() => go('/skills')} sub="Tap any node to mark it done, skip to it or reset it." />
      {!cur && <section className="hero done"><span className="tag">Path complete</span><h2 className="display">Every node is done</h2></section>}
      <ol className="tree">{tree.nodes.map(n => <NodeRow key={n.i} node={n} onOpen={() => setOpen(n.i)} action={cur && n.i === cur.i ? (tree.paused
        ? <Btn kind="pri" block onClick={() => update(s => setPaused(s, id, false))}>Resume this path</Btn>
        : cur.exId
          ? <Btn kind="pri" block onClick={() => { startNode(id, cur.exId!); go('/workout'); }}>Log it now</Btn>
          : <Btn kind="pri" block onClick={() => setOpen(cur.i)}>Mark done</Btn>) : undefined} />)}</ol>
      <div className="actions col">
        {on && cur && !tree.paused && <Btn block onClick={() => update(s => setPaused(s, id, true))}>Pause this path</Btn>}
        {on && mine[0] !== id && <Btn block onClick={() => update(s => { s.skillOrder = [id, ...pathSkills(s).filter(k => k !== id)]; })}>Make this my primary goal</Btn>}
        {isCustom(S, id) && <Btn block onClick={() => setEditing(true)}>Edit this skill</Btn>}
        {isCustom(S, id) && <Btn kind="danger" block onClick={() => { const prev = update(s => { s.customSkills = s.customSkills.filter(c => c.id !== id); s.skillOrder = (s.skillOrder || []).filter(k => k !== id); delete s.skills[id]; }); toast(`${def.n} deleted.`, { undo: () => restore(prev) }); go('/skills'); }}>Delete this skill</Btn>}
        {on
          ? <Btn kind="ghost" block onClick={() => { undoable(`${def.n} removed from your paths.`, s => { s.skillOrder = pathSkills(s).filter(k => k !== id); }); go('/skills'); }}>Remove from my paths</Btn>
          : <Btn block onClick={() => update(s => { s.skillOrder = [...pathSkills(s), id]; })}>Add to my paths</Btn>}
      </div>
      {editing && <CustomSkillSheet id={id} onClose={() => setEditing(false)} />}
      <NodeSheet skill={id} node={open == null ? null : tree.nodes[open]} onClose={() => setOpen(null)} />
    </main>
  );
}

export default function Skills() {
  const S = useS();
  const [adding, setAdding] = useState(false);
  const mine = pathSkills(S);
  const rest = skillsByDifficulty(S).filter(k => !mine.includes(k));
  return (
    <main className="screen">
      <Header title="Skills" sub="Open a path to see its tree." />
      <Btn block onClick={() => setAdding(true)}><Icon n="plus" />New skill</Btn>
      <h2>My paths</h2>
      {mine.length ? mine.map((k, i) => {
        const t = skillTree(S, k);
        return (
          <button key={k} type="button" className={`card pathcard ${pathClass(k)}`} onClick={() => go(`/skills/${k}`)}>
            <span className="grow">
              <b>{skillDef(S, k)!.n}</b>{i === 0 && <span className="tagx current">Primary goal</span>}
              <span className="small muted">{t.cur ? `${t.paused ? 'Paused at' : 'Next up'}: ${t.cur.n}` : 'Every node is done'}</span>
            </span>
            <Icon n="chev" />
          </button>
        );
      }) : <div className="card"><Empty text="No paths yet. Add one from the list below to start your tree." /></div>}
      <h2>More paths</h2>
      <ul className="list">
        {rest.map(k => (
          <li key={k} className={pathClass(k)}><button type="button" onClick={() => go(`/skills/${k}`)}><i className="swatch" aria-hidden="true" /><span className="grow">{skillDef(S, k)!.n}</span><Icon n="chev" /></button></li>
        ))}
      </ul>
      {adding && <CustomSkillSheet id={null} onClose={() => setAdding(false)} />}
    </main>
  );
}
