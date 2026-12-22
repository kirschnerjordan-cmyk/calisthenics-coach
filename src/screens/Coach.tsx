import { Icon } from '../ui/kit';

/** What Coach Max is meant to do. None of it is built, so there is no chat box. */
const IDEAS = [
  ['Answer your training questions', 'Ask why a move feels stuck or what to do on a sore day.'],
  ['Find what is holding you back', 'Read your logs and point to the weak link behind a skill.'],
  ['Spot plateaus', 'Notice when your reps or holds stop moving and suggest a change.'],
  ['Suggest other routes', 'Offer an easier step or a different exercise when one is too hard or your equipment is missing.'],
  ['Build your plan with you', 'Adjust your week around your goals, schedule and equipment.'],
];

export default function Coach() {
  return (
    <main className="screen coach">
      <h1 className="display">Coach Max</h1>
      <p className="sub">Your AI training coach.</p>

      <section className="card soon" aria-label="Status">
        <Icon n="bot" />
        <span className="grow"><b>Not ready yet</b><span className="small muted">You can’t chat with Coach Max for now. Here is the idea.</span></span>
      </section>

      <section className="card">
        <h2>What Coach Max will do</h2>
        <ul className="ideas">
          {IDEAS.map(([title, text]) => <li key={title}><b>{title}</b><span className="small muted">{text}</span></li>)}
        </ul>
      </section>
    </main>
  );
}
