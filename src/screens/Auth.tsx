import { useEffect, useState, type FormEvent } from 'react';
import { LEGAL_VERSION, auth, sendReset, setPassword, signIn, signOut, signUp, weakPassword } from '../cloud/auth';
import { prefs, setGuest, setPrefs } from '../engine/store';
import { Btn, Field, Icon } from '../ui/kit';
import { Logo } from '../ui/Logo';
import { LegalLinks } from './Legal';

const validEmail = (s: string) => /^\S+@\S+\.\S+$/.test(s.trim());

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth">
      <div className="auth-brand">
        <Logo size={96} />
        <h1 className="display">Master your <span className="rainbow">movements</span></h1>
        <p className="sub">Weights, bodyweight skills, cardio and stretching in one tracker.</p>
        <p className="sub">Every built-in exercise on a moving 3D figure, with the muscles it works. Completely free, nothing to install.</p>
        <ul className="perks" aria-label="Inside"><li>Calisthenics</li><li>Cardio</li><li>Weights</li><li>Stretching</li><li>Skill trees</li></ul>
      </div>
      <div className="auth-card">{children}</div>
      <LegalLinks />
    </main>
  );
}

function Password({ id, describedBy, value, onChange, isNew }: { id: string; describedBy?: string; value: string; onChange: (v: string) => void; isNew: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input id={id} className="inp" aria-describedby={describedBy} type={show ? 'text' : 'password'} autoComplete={isNew ? 'new-password' : 'current-password'} value={value} onChange={e => onChange(e.target.value)} />
      <button type="button" className="iconbtn" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(s => !s)}><Icon n="eye" /></button>
    </div>
  );
}

/** What everyone confirms once, with an account or as a guest. No age is asked for or kept. */
const AGE = 'I am 18 or older, or I am at least 13 (or the minimum age where I live) and my parent or guardian agrees to the Terms for me.';

/** Guests agree to the Terms before they look around. Someone who was already a guest sees this once. */
function GuestEntry() {
  const { guest } = prefs.use();
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState(false);
  return (
    <div className="auth-guest">
      {guest && <p className="note info" role="status">Please agree to the Terms to keep looking around as a guest.</p>}
      <label className="check"><input type="checkbox" checked={ok} onChange={e => { setOk(e.target.checked); setErr(false); }} /><span>{AGE} I agree to the <a href="#/terms" target="_blank" rel="noopener">Terms</a>.</span></label>
      {err && <p className="err" role="alert">Tick the box to look around as a guest.</p>}
      <Btn block onClick={() => (ok ? setPrefs({ guest: true, terms: LEGAL_VERSION }) : setErr(true))}>Try as a guest</Btn>
      <p className="small muted">Look around as a guest: nothing is saved until you create an account. We count guest devices with a random ID, which you can turn off in Profile (<a href="#/privacy">privacy</a>).</p>
    </div>
  );
}

let wantSignUp = false;
/** Leaves guest mode and opens the create-account form. */
export const createAccount = () => { wantSignUp = true; setGuest(false); };

/** Sign in, create an account, or ask for a password-reset link. */
export function AuthScreen() {
  const { notice } = auth.use();
  const [mode, setMode] = useState<'in' | 'up' | 'forgot'>(wantSignUp ? 'up' : 'in');
  useEffect(() => { wantSignUp = false; }, []);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<{ email?: string; pw?: string; agree?: string; form?: string }>({});
  const [terms, setTerms] = useState(false);
  const [health, setHealth] = useState(false);
  const [sent, setSent] = useState('');

  const swap = (m: typeof mode) => { setMode(m); setErrs({}); setSent(''); };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const bad: typeof errs = {};
    if (!validEmail(email)) bad.email = 'Enter a valid email address.';
    if (mode === 'in' && pw.length < 8) bad.pw = 'Passwords have at least 8 characters.';
    if (mode === 'up') { bad.pw = weakPassword(pw, email.trim()) || undefined; if (!terms || !health) bad.agree = 'Tick both boxes to create an account.'; }
    setErrs(bad);
    if (bad.email || bad.pw || bad.agree) return;
    setBusy(true);
    const addr = email.trim();
    if (mode === 'forgot') {
      const r = await sendReset(addr);
      if (r.ok) setSent(`If ${addr} has an account, a reset link is on its way. Open it on this device.`); else setErrs({ form: r.error });
    } else if (mode === 'in') {
      const r = await signIn(addr, pw);
      if (!r.ok) setErrs({ form: r.error });
    } else {
      const r = await signUp(addr, pw);
      if (!r.ok) setErrs({ form: r.error });
      else if (r.data.confirm) setSent(`Check ${addr} to confirm your account, then sign in here.`);
    }
    setBusy(false);
  };

  return (
    <Shell>
      <form onSubmit={submit} noValidate>
        <h2>{mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create your account' : 'Reset your password'}</h2>
        {notice && !errs.form && !sent && <p className="note info" role="status">{notice}</p>}
        {sent ? <p className="note ok" role="status">{sent}</p> : <>
          <Field label="Email" error={errs.email}>{(id, d) => <input id={id} aria-describedby={d} className="inp" type="email" autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} />}</Field>
          {mode !== 'forgot' && <Field label="Password" error={errs.pw} hint={mode === 'up' ? 'at least 8 characters' : undefined}>{(id, d) => <Password id={id} describedBy={d} value={pw} onChange={setPw} isNew={mode === 'up'} />}</Field>}
          {mode === 'up' && <div className="agree">
            <label className="check"><input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} /><span>{AGE} I agree to the <a href="#/terms" target="_blank" rel="noopener">Terms</a> and <a href="#/privacy" target="_blank" rel="noopener">Privacy policy</a>.</span></label>
            <label className="check"><input type="checkbox" checked={health} onChange={e => setHealth(e.target.checked)} /><span>I agree that FlexIQ may store my <a href="#/health-data" target="_blank" rel="noopener">body and training data</a> to run my tracker.</span></label>
            {errs.agree && !(terms && health) && <p className="err" role="alert">{errs.agree}</p>}
          </div>}
          {errs.form && <p className="note bad" role="alert">{errs.form}</p>}
          <Btn kind="pri" block type="submit" disabled={busy}>{busy ? 'One moment…' : mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create account' : 'Email me a reset link'}</Btn>
        </>}
        <div className="auth-links">
          {mode === 'in' ? <>
            <button type="button" className="link" onClick={() => swap('forgot')}>Forgot password?</button>
            <button type="button" className="link" onClick={() => swap('up')}>Create account</button>
          </> : <button type="button" className="link" onClick={() => swap('in')}>Back to sign in</button>}
        </div>
      </form>
      <GuestEntry />
    </Shell>
  );
}

/** Shown after opening a password-reset link. */
export function NewPassword() {
  const { email } = auth.use();
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const weak = weakPassword(pw, email || '');
    if (weak) { setErr(weak); return; }
    setBusy(true);
    const r = await setPassword(pw);
    if (!r.ok) setErr(r.error);
    setBusy(false);
  };
  return (
    <Shell>
      <form onSubmit={submit} noValidate>
        <h2>Choose a new password</h2>
        <p className="small muted">{email ? <>For the account <b>{email}</b>. If that isn’t yours, choose Cancel.</> : 'Checking your link…'}</p>
        <Field label="New password" error={err} hint="at least 8 characters">{(id, d) => <Password id={id} describedBy={d} value={pw} onChange={setPw} isNew />}</Field>
        <Btn kind="pri" block type="submit" disabled={busy || !email}>{busy ? 'One moment…' : 'Save password'}</Btn>
        <div className="auth-links"><button type="button" className="link" onClick={() => void signOut()}>Cancel</button></div>
      </form>
    </Shell>
  );
}
