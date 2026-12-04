import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import api, { errMsg } from '../api';
import { useAuth } from '../AuthContext';
import { Alert, Field } from '../components/ui';

export default function AdminLogin() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/student'} replace />;

  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!f.email || !f.password) return setError('Enter your email and password');
    setBusy(true);
    try {
      const r = await api.post('/auth/admin/login', f);
      login(r.data.token, r.data.user);
      nav('/admin', { replace: true });
    } catch (er) { setError(errMsg(er)); } finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card auth-admin" onSubmit={submit} noValidate>
        <ShieldCheck size={30} />
        <h1>Administrator login</h1>
        <p>For scholarship office staff only.</p>
        <Alert>{error}</Alert>
        <Field label="Admin email"><input type="email" autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Password"><input type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Logging in…' : 'Log in as administrator'}</button>
        <p className="auth-alt"><Link to="/login">Back to student login</Link></p>
      </form>
    </div>
  );
}
