import { useRef, useState } from 'react';
import { useStore, normalize } from '../engine/store';
import { LB_PER_KG, r1, showHeight } from '../engine/units';
import { useCloud, signInWithEmail, signOut, supabase } from '../cloud/sync';
import { Btn, Header, Seg, toast } from '../ui/kit';

export default function Profile() {
  const S = useStore(s => s.S), update = useStore(s => s.update), replace = useStore(s => s.replace), setPrefs = useStore(s => s.setPrefs);
  const cloud = useCloud(); const [email, setEmail] = useState(''); const [sent, setSent] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const p = S.profile, wU = p.wUnit || 'kg', hU = p.hUnit || 'cm';
  const tot = p.heightCm / 2.54, ft = Math.floor(tot / 12), inch = r1(tot - ft * 12);

  const importText = (txt: string) => {
    try {
      // Accepts a backup from this site, or the save inside the Claude version (the JSON in its app-data block).
      const m = txt.match(/<script id="app-data" type="application\/json">([\s\S]*?)<\/script>/);
      const data = JSON.parse(m ? m[1] : txt);
      const st = normalize(data); if (!st.logs) throw new Error();
      replace({ ...st, updatedAt: Date.now() }); toast(`Imported ${st.logs.length} workouts and ${st.running.runs.length} runs`);
    } catch { toast('That file isn’t a Calisthenics Coach save.'); }
  };
  const exportFile = () => {
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `calisthenics-coach-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };

  return (
    <div>
      <Header title="Profile" purpose="Your details, units, account and data." />
      <div className="card">
        <div className="field"><label htmlFor="pn">Name</label><input id="pn" className="inp" value={p.name || ''} onChange={e => update(s => { s.profile.name = e.target.value; })} placeholder="Your name" /></div>
        <div className="grid2">
          {hU === 'ft'
            ? <div className="field"><label>Height (ft / in)</label><div className="row" style={{ gap: 6 }}>
              <input className="inp num" aria-label="Feet" inputMode="numeric" defaultValue={ft} onBlur={e => update(s => { s.profile.heightCm = r1(((+e.target.value || 0) * 12 + inch) * 2.54); })} />
              <input className="inp num" aria-label="Inches" inputMode="decimal" defaultValue={inch} onBlur={e => update(s => { s.profile.heightCm = r1((ft * 12 + (+e.target.value || 0)) * 2.54); })} /></div></div>
            : <div className="field"><label htmlFor="ph">Height (cm)</label><input id="ph" className="inp num" inputMode="decimal" defaultValue={p.heightCm} onBlur={e => update(s => { s.profile.heightCm = +e.target.value || s.profile.heightCm; })} /></div>}
          <div className="field"><label htmlFor="pw">Body weight ({wU})</label><input id="pw" key={wU} className="inp num" inputMode="decimal" defaultValue={wU === 'lb' ? r1(p.weightKg * LB_PER_KG) : p.weightKg} onBlur={e => { const v = +e.target.value; if (v > 0) update(s => { s.profile.weightKg = wU === 'lb' ? Math.round(v / LB_PER_KG * 100) / 100 : v; }); }} /></div>
        </div>
        <div className="xs dim">{showHeight(p.heightCm, 'ft')} · {Math.round(p.heightCm)} cm · {p.weightKg} kg ≈ {r1(p.weightKg * LB_PER_KG)} lb</div>
      </div>

      <div className="eyebrow">Units · used on every screen</div>
      <div className="card">
        {([['Distance', ['mi', 'km'], S.running.unit || 'km', (v: string) => { update(s => { s.running.unit = v as any; }); setPrefs({ runView: null }); }],
          ['Height', ['ft', 'cm'], hU, (v: string) => update(s => { s.profile.hUnit = v as any; })],
          ['Body weight', ['lb', 'kg'], wU, (v: string) => update(s => { s.profile.wUnit = v as any; })]] as [string, string[], string, (v: string) => void][])
          .map(([l, opts, cur, fn]) => (
            <div key={l} className="row between" style={{ padding: '6px 0' }}><span>{l}</span>
              <div style={{ width: 150 }}><Seg value={cur} options={opts.map(o => [o, o === 'ft' ? 'ft / in' : o] as [string, string])} onChange={fn} label={l} /></div></div>
          ))}
      </div>

      <div className="eyebrow">Assisted machines</div>
      <div className="card">
        {(S.machines || []).map((m, i) => (
          <div key={m.id} className="row between" style={{ padding: '6px 0' }}>
            <span className="small">{m.name}<div className="xs dim">Pulley ratio: real help per kg on the stack</div></span>
            <input className="inp num" style={{ width: 90 }} aria-label={`${m.name} pulley ratio`} inputMode="decimal" defaultValue={m.ratio || 1} onBlur={e => update(s => { s.machines[i].ratio = +e.target.value > 0 ? +e.target.value : 1; })} />
          </div>
        ))}
        <div className="xs dim">Always 1:1 unless you change it.</div>
      </div>

      <div className="eyebrow">Account and sync</div>
      <div className="card">
        {cloud.status === 'off' && <p className="small muted" style={{ margin: 0 }}>Accounts aren’t switched on yet. Your data is saved on this device.</p>}
        {cloud.status !== 'off' && !cloud.email && (sent
          ? <p className="small">Check your email for a sign-in link.</p>
          : <><div className="field"><label htmlFor="em">Email</label><input id="em" className="inp" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></div>
            <Btn kind="cy block" onClick={async () => { const r = await signInWithEmail(email); if (r.error) toast(r.error); else setSent(true); }}>Email me a sign-in link</Btn>
            <p className="xs dim">No password. Signing in syncs your data across your phone and laptop.</p></>)}
        {cloud.email && <div className="row between"><span className="small">{cloud.email}<div className="xs muted">{cloud.status === 'synced' ? 'Synced' : cloud.status === 'syncing' ? 'Syncing…' : cloud.status === 'error' ? `Sync problem: ${cloud.msg}` : ''}</div></span><Btn kind="sm" onClick={signOut}>Sign out</Btn></div>}
        {supabase && null}
      </div>

      <div className="eyebrow">Data</div>
      <div className="card">
        <p className="small muted" style={{ marginTop: 0 }}>Bring over your workouts from the Claude version: in it, open Profile → Data &amp; backup → Export full backup (JSON), then import that file here.</p>
        <div className="grid2">
          <Btn kind="sm" onClick={() => file.current?.click()}>Import a save</Btn>
          <Btn kind="sm" onClick={exportFile}>Export backup</Btn>
        </div>
        <input ref={file} type="file" accept=".json,.html,application/json,text/html" hidden onChange={async e => { const f = e.target.files?.[0]; if (f) importText(await f.text()); e.target.value = ''; }} />
        <div className="xs dim" style={{ marginTop: 10 }}>{S.logs.length} workouts · {S.running.runs.length} runs on this device</div>
      </div>

      <div className="eyebrow">Install</div>
      <div className="card small muted">On iPhone: tap Share, then Add to Home Screen. It opens full screen like an app and works offline.</div>
      <p className="xs dim" style={{ textAlign: 'center' }}>Coach Max’s chat returns once an AI key is added.</p>
    </div>
  );
}
