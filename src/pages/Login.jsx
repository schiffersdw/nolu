import { useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { Icon, Logo } from '../components/ui.jsx';

// Simulated login for the prototype. The Laravel API signs in by email instead.
const SAMPLE = { username: 'admin', password: 'admin123' };

/** Sign-in screen. `submit` is where POST /api/login goes once the API is connected. */
export default function Login() {
  const { signIn, say } = useStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState({});
  const userRef = useRef(null);
  const passRef = useRef(null);

  const submit = (e) => {
    e.preventDefault();
    const name = username.trim().toLowerCase();
    const next = {};
    if (!name) next.username = 'Enter your username';
    if (!password) next.password = 'Enter your password';
    if (!next.username && !next.password && (name !== SAMPLE.username || password !== SAMPLE.password)) {
      next.form = 'That username and password don’t match. Check both and try again.';
    }
    setErr(next);
    if (next.username) userRef.current.focus();
    else if (next.password || next.form) passRef.current.focus();
    else signIn();
  };
  const useSample = () => { setUsername(SAMPLE.username); setPassword(SAMPLE.password); setErr({}); };

  return (
    <div className="login">
      <header className="top"><span className="brand"><Logo /><b>Nolu</b></span></header>
      <main>
        <form className="card" onSubmit={submit} noValidate>
          <div className="login-logo"><Logo /></div>
          <div>
            <h1>Sign in</h1>
            <p className="muted">Use your clinic account to continue.</p>
          </div>
          {err.form && <div className="login-err" role="alert"><Icon n="alert" />{err.form}</div>}
          <div>
            <label className="f" htmlFor="login-username">Username</label>
            <input id="login-username" ref={userRef} type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus value={username}
              onChange={(e) => setUsername(e.target.value)} aria-invalid={!!err.username} aria-describedby={err.username ? 'login-username-err' : undefined} />
            {err.username && <p className="login-hint" id="login-username-err">{err.username}</p>}
          </div>
          <div>
            <div className="login-row">
              <label className="f" htmlFor="login-password">Password</label>
              <button type="button" className="link sm" onClick={() => say('Ask your clinic admin to reset your password')}>Forgot password?</button>
            </div>
            <div className="rel">
              <input id="login-password" ref={passRef} type={show ? 'text' : 'password'} autoComplete="current-password" value={password}
                onChange={(e) => setPassword(e.target.value)} aria-invalid={!!err.password} aria-describedby={err.password ? 'login-password-err' : undefined} />
              <button type="button" className={`ib sm login-eye ${show ? 'on' : ''}`} aria-label="Show password" aria-pressed={show} onClick={() => setShow((s) => !s)}><Icon n="eye" /></button>
            </div>
            {err.password && <p className="login-hint" id="login-password-err">{err.password}</p>}
          </div>
          <button className="btn pri">Sign in</button>
        </form>
        <p className="muted sm">Prototype with fictional data. <button type="button" className="link" onClick={useSample}>Fill in the sample login</button></p>
      </main>
    </div>
  );
}
