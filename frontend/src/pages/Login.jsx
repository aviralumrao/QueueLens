import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Notice } from '../components/Bits.jsx';
import { ThemeToggle } from '../Theme.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const success = location.state?.success;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const me = await login(email, password);
      const from = location.state?.from?.pathname;
      navigate(from && from !== '/login' ? from : me.role === 'ADMIN' ? '/admin' : '/equipment', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <div className="auth-header">
        <span className="wordmark">QueueLess</span>
        <ThemeToggle />
      </div>
      <p className="lead">Reserve lab equipment without clashing with anyone else's booking.</p>
      {success && <Notice notice={{ type: 'ok', text: success }} />}
      {error && <Notice notice={{ type: 'err', text: error }} />}
      <form className="panel" onSubmit={submit}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="username" required autoFocus value={email}
                 onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" required value={password}
                 onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn" type="submit" disabled={busy}>{busy ? 'Logging in' : 'Log in'}</button>
      </form>
      <p className="switch">New here? <Link to="/register">Create a student account</Link></p>
    </main>
  );
}
