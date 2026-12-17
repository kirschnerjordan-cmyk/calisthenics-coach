import { useState, type FormEvent } from 'react';
import { auth, sendReset, setPassword, signIn, signOut, signUp } from '../cloud/auth';
import { setGuest } from '../engine/store';
import { Btn, Field, Icon } from '../ui/kit';

const validEmail = (s: string) => /^\S+@\S+\.\S+$/.test(s.trim());

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth">
      <div className="auth-brand">
        <div className="logo" aria-hidden="true"><Icon n="home" size={32} /></div>
        <h1 className="display">Master your <span className="rainbow">movements</span></h1>
        <p className="sub">Short calisthenics sessions, a skill tree and cardio in one tracker.</p>
      </div>
      <div className="auth-card">{children}</div>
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

/** Sign in, create an account, or ask for a password-reset link. */
export function AuthScreen() {
  const { notice } = auth.use();
  const [mode, setMode] = useState<'in' | 'up' | 'forgot'>('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<{ email?: string; pw?: string; form?: string }>({});
  const [sent, setSent] = useState('');

  const swap = (m: typeof mode) => { setMode(m); setErrs({}); setSent(''); };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const bad: typeof errs = {};
    if (!validEmail(email)) bad.email = 'Enter a valid email address.';
    if (mode !== 'forgot' && pw.length < 8) bad.pw = 'Passwords have at least 8 characters.';
    setErrs(bad);
    if (bad.email || bad.pw) return;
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
      <div className="auth-guest">
        <Btn block onClick={() => setGuest(true)}>Try as a guest</Btn>
        <p className="small muted">Accounts are invite-only for now. Guest data stays on this device.</p>
      </div>
    </Shell>
  );
}

/** Shown after opening a password-reset link. */
export function NewPassword() {
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) { setErr('Passwords have at least 8 characters.'); return; }
    setBusy(true);
    const r = await setPassword(pw);
    if (!r.ok) setErr(r.error);
    setBusy(false);
  };
  return (
    <Shell>
      <form onSubmit={submit} noValidate>
        <h2>Choose a new password</h2>
        <Field label="New password" error={err} hint="at least 8 characters">{(id, d) => <Password id={id} describedBy={d} value={pw} onChange={setPw} isNew />}</Field>
        <Btn kind="pri" block type="submit" disabled={busy}>{busy ? 'One moment…' : 'Save password'}</Btn>
        <div className="auth-links"><button type="button" className="link" onClick={() => void signOut()}>Cancel</button></div>
      </form>
    </Shell>
  );
}
