/** What comes after the exercise on screen: the first few in order, the rest behind "Show all". */
export function UpNext({ rows }: { rows: { name: string; sub: string }[] }) {
  if (!rows.length) return <p className="muted small center">This is the last one.</p>;
  const list = (from: number, to?: number) => (
    <ol className="nextlist" start={from + 1}>
      {rows.slice(from, to).map((r, i) => <li key={from + i}><b>{r.name}</b><span className="small muted">{r.sub}</span></li>)}
    </ol>
  );
  return (
    <section className="card upcoming" aria-label="Up next">
      <h3>Up next</h3>
      {list(0, 3)}
      {rows.length > 3 && <details><summary>Show all {rows.length}</summary>{list(3)}</details>}
    </section>
  );
}
