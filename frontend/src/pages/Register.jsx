import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { Notice } from '../components/Bits.jsx';
import { ThemeToggle } from '../Theme.jsx';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.register(form);
      navigate('/login', { state: { success: 'Account created. Log in to continue.' } });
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
      <p className="lead">Create a student account to start booking equipment.</p>
      {error && <Notice notice={{ type: 'err', text: error }} />}
      <form className="panel" onSubmit={submit}>
        <div className="field">
          <label htmlFor="name">Full name</label>
          <input id="name" required autoFocus autoComplete="name" value={form.name} onChange={set('name')} />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" required minLength={6} autoComplete="new-password"
                 value={form.password} onChange={set('password')} />
          <p className="hint">At least 6 characters.</p>
        </div>
        <button className="btn" type="submit" disabled={busy}>{busy ? 'Creating account' : 'Create account'}</button>
      </form>
      <p className="switch">Already registered? <Link to="/login">Log in</Link></p>
    </main>
  );
}
