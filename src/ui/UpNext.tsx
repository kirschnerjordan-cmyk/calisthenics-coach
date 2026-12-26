/**
 * What comes after the exercise on screen: the first few in order, the rest behind "Show all".
 * `after` is how many of the rows are already named elsewhere on the screen; those are left out, so nothing is shown twice.
 */
export function UpNext({ rows, after = 0 }: { rows: { name: string; sub: string }[]; after?: number }) {
  if (!rows.length) return <p className="muted small center">This is the last one.</p>;
  const rest = rows.length - after;
  if (rest <= 0) return null;
  const list = (from: number, to?: number) => (
    <ol className="nextlist" start={from + 1}>
      {rows.slice(from, to).map((r, i) => <li key={from + i}><b>{r.name}</b><span className="small muted">{r.sub}</span></li>)}
    </ol>
  );
  return (
    <section className="card upcoming" aria-label={after ? 'After that' : 'Up next'}>
      <h3>{after ? 'After that' : 'Up next'}</h3>
      {list(after, after + 3)}
      {rest > 3 && <details><summary>Show all {rest}</summary>{list(after + 3)}</details>}
    </section>
  );
}
