import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../AuthContext';
import { Alert, Field } from '../components/ui';

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [f, setF] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/student'} replace />;

  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!f.email || !f.password) return setError('Enter your email and password');
    setBusy(true);
    try {
      const r = await api.post('/auth/login', f);
      login(r.data.token, r.data.user);
      const from = loc.state?.from;
      nav(from && from.startsWith('/student') ? from : '/student', { replace: true });
    } catch (er) { setError(errMsg(er)); } finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit} noValidate>
        <h1>Student login</h1>
        <p>Welcome back. Log in to see your applications.</p>
        <Alert>{error}</Alert>
        <Field label="Email address"><input type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Password"><input type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="auth-alt">New here? <Link to="/register">Create an account</Link></p>
        <p className="auth-alt">Administrator? <Link to="/admin/login">Use the admin login</Link></p>
      </form>
    </div>
  );
}
