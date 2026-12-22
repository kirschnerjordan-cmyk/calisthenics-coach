import { useEffect, useState } from 'react';
import { auth, rpc } from '../cloud/auth';
import { Header } from '../ui/kit';

/** Totals only. The server returns these counts and nothing about any one person. */
interface Stats {
  users: number; newUsers7d: number; newUsers30d: number; activeUsers7d: number;
  calLogsAll: number; calLogs7d: number; cardioLogsAll: number; cardioLogs7d: number; goalsReached: number;
}

const Row = ({ label, value }: { label: string; value: number }) => (
  <div className="row between"><span>{label}</span><b className="display num">{value.toLocaleString()}</b></div>
);

export default function Admin() {
  const { id } = auth.use();
  const [stats, setStats] = useState<Stats | null>(null);
  const [state, setState] = useState<'loading' | 'denied' | 'error' | 'ready'>('loading');

  useEffect(() => {
    let live = true;
    if (!id) return;
    void rpc<Stats | null>('admin_stats').then(r => {
      if (!live) return;
      if (!r.ok) setState('error');
      else if (!r.data) setState('denied');
      else { setStats(r.data); setState('ready'); }
    });
    return () => { live = false; };
  }, [id]);

  return (
    <main className="screen">
      <Header title="Admin" sub="Totals only. You can’t see what any one person logged." />
      {state === 'loading' && <p className="muted">Loading totals…</p>}
      {state === 'denied' && <p className="muted">This page is only for the admin account.</p>}
      {state === 'error' && <p className="muted">Couldn’t load the totals. Check your connection and reload.</p>}
      {state === 'ready' && stats && <>
        <section className="card">
          <h2>Users</h2>
          <Row label="Total accounts" value={stats.users} />
          <Row label="New in the last 7 days" value={stats.newUsers7d} />
          <Row label="New in the last 30 days" value={stats.newUsers30d} />
          <Row label="Signed in during the last 7 days" value={stats.activeUsers7d} />
        </section>
        <section className="card">
          <h2>Training, all time</h2>
          <Row label="Calisthenics workouts logged" value={stats.calLogsAll} />
          <Row label="Cardio sessions logged" value={stats.cardioLogsAll} />
          <Row label="Skill nodes marked done" value={stats.goalsReached} />
        </section>
        <section className="card">
          <h2>Training, last 7 days</h2>
          <Row label="Calisthenics workouts logged" value={stats.calLogs7d} />
          <Row label="Cardio sessions logged" value={stats.cardioLogs7d} />
        </section>
      </>}
    </main>
  );
}
