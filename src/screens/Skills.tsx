import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useStore } from '../engine/store';
import { allSkillKeys, skillDef, skillDiff } from '../engine/library';
import { pathSkills, skillCurrent } from '../engine/training';
import { fmtShort } from '../engine/dates';
import { Btn, Header, Icon, Ring } from '../ui/kit';

export function Skills() {
  const S = useStore(s => s.S), update = useStore(s => s.update);
  const nav = useNavigate();
  const [hardFirst, setHardFirst] = useState(false);
  const path = pathSkills(S);
  const rest = allSkillKeys(S).filter(k => !path.includes(k)).sort((a, b) => (hardFirst ? -1 : 1) * (skillDiff(S, a) - skillDiff(S, b)));
  const milestones = allSkillKeys(S).reduce((t, k) => t + skillCurrent(S, k).done, 0);

  return (
    <div>
      <Header title="Skills" purpose="Your skill path and the next level to work on." />
      <div className="grid3" style={{ marginBottom: 6 }}>
        <div className="card" style={{ margin: 0, padding: 12 }}><div className="num" style={{ fontSize: 24, fontWeight: 700 }}>{path.length}</div><div className="xs muted">In my path</div></div>
        <div className="card" style={{ margin: 0, padding: 12 }}><div className="num lime" style={{ fontSize: 24, fontWeight: 700 }}>{milestones}</div><div className="xs muted">Levels reached</div></div>
        <div className="card" style={{ margin: 0, padding: 12 }}><div className="num" style={{ fontSize: 24, fontWeight: 700 }}>{allSkillKeys(S).length}</div><div className="xs muted">Skills</div></div>
      </div>

      <div className="eyebrow">My path</div>
      {!path.length && <div className="card empty">Add skills below, then arrange them in the order you want to chase them.</div>}
      {path.map((k, i) => {
        const def = skillDef(S, k)!, c = skillCurrent(S, k);
        return (
          <motion.button key={k} className="li" style={{ padding: 14, gap: 14 }} whileTap={{ scale: 0.98 }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} onClick={() => nav('/skills/' + k)}>
            <Ring pct={c.pct} size={58} stroke={5} color={i === 0 ? 'var(--lime)' : 'var(--cyan)'} label={`${c.done} of ${c.total} levels`}><span className="num xs" style={{ fontWeight: 700 }}>{c.done}/{c.total}</span></Ring>
            <span className="grow">
              <div className="t" style={{ fontSize: 17 }}>{def.n}{i === 0 && <span className="chip on" style={{ marginLeft: 8, padding: '2px 8px' }}>Focus</span>}</div>
              <div className="s">{c.cur ? `Next: ${c.cur.n}` : 'All levels reached'}</div>
            </span>
            <Icon n="chev" size={18} cls="muted" />
          </motion.button>
        );
      })}

      <div className="row between" style={{ marginTop: 22 }}>
        <div className="eyebrow" style={{ margin: 0 }}>More skills</div>
        <Btn kind="sm" onClick={() => setHardFirst(h => !h)} aria-label={`Sorted ${hardFirst ? 'hardest' : 'easiest'} first. Tap to flip.`}>{hardFirst ? 'Hardest first' : 'Easiest first'} ⇅</Btn>
      </div>
      <div style={{ marginTop: 10 }}>
        {rest.map(k => {
          const def = skillDef(S, k)!, c = skillCurrent(S, k);
          return (
            <div key={k} className="li">
              <button className="grow" style={{ background: 'none', border: 0, textAlign: 'left', padding: 0 }} onClick={() => nav('/skills/' + k)}>
                <div className="t">{def.n}</div><div className="s">Difficulty {skillDiff(S, k)}/10 · {c.done}/{c.total} levels</div>
              </button>
              <Btn kind="sm" onClick={() => update(s => { s.skillOrder = [...pathSkills(s), k]; (s.skills[k] ||= { active: true, manual: {}, resetAt: null }).active = true; })}>+ Path</Btn>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SkillDetail() {
  const { id = '' } = useParams();
  const S = useStore(s => s.S), update = useStore(s => s.update);
  const nav = useNavigate();
  const def = skillDef(S, id);
  if (!def) return <div className="empty">Skill not found. <Btn onClick={() => nav('/skills')}>Back to Skills</Btn></div>;
  const c = skillCurrent(S, id), inPath = pathSkills(S).includes(id);

  return (
    <div>
      <Header title={def.n} back={() => nav('/skills')} purpose={`${c.done} of ${c.total} levels · difficulty ${skillDiff(S, id)}/10`} />
      <div className="card glow row" style={{ gap: 16 }}>
        <Ring pct={c.pct} size={96} stroke={8}><div><div className="num" style={{ fontSize: 22, fontWeight: 700 }}>{Math.round(c.pct * 100)}%</div></div></Ring>
        <div className="grow"><div className="xs muted">Next level</div><div style={{ fontWeight: 700, fontSize: 17 }}>{c.cur?.n || 'All levels reached'}</div>{c.cur?.note && <div className="xs muted" style={{ marginTop: 4 }}>{c.cur.note}</div>}</div>
      </div>

      <div className="eyebrow">Skill tree</div>
      <div className="tree card">
        {c.levels.map((l, i) => {
          const cur = c.cur?.i === l.i;
          return (
            <motion.div key={i} className={`node ${l.done ? 'done' : ''} ${cur ? 'cur' : ''}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}>
              <span className="dot">{l.done ? <Icon n="check" size={14} /> : i + 1}</span>
              <div className="grow" style={{ paddingTop: 3 }}>
                <div style={{ fontWeight: cur ? 700 : 550, color: l.done ? 'var(--text)' : cur ? 'var(--cyan)' : 'var(--muted)' }}>{l.n}</div>
                <div className="xs dim">{l.done ? `Reached ${fmtShort(l.date!)}${l.manual ? ' · marked by you' : ''}` : cur ? (l.note || 'Working on this now') : l.note || ''}</div>
              </div>
            </motion.div>
          );
        })}
      </div>
      {!inPath
        ? <Btn kind="pri block" onClick={() => update(s => { s.skillOrder = [...pathSkills(s), id]; (s.skills[id] ||= { active: true, manual: {}, resetAt: null }).active = true; })}>Add to my path</Btn>
        : <Btn kind="ghost block" onClick={() => update(s => { s.skillOrder = pathSkills(s).filter(k => k !== id); })}>Remove from my path</Btn>}
      <p className="xs dim" style={{ marginTop: 10 }}>Levels tick off on their own when a logged set meets the target.</p>
    </div>
  );
}
