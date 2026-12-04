import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api, { errMsg, fieldErrors } from '../api';
import { useAuth } from '../AuthContext';
import { Alert, Field } from '../components/ui';
import { useCollege } from '../useCollege';

const blank = { fullName: '', studentId: '', email: '', password: '', confirmPassword: '', course: '', yearOfStudy: '', mobile: '' };

function check(f) {
  const e = {};
  if (f.fullName.trim().length < 3) e.fullName = 'Enter your full name';
  if (!/^[A-Za-z0-9\-/]{3,30}$/.test(f.studentId.trim())) e.studentId = 'Use 3-30 letters, numbers, - or /';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email address';
  if (f.password.length < 8 || !/[a-z]/.test(f.password) || !/[A-Z]/.test(f.password) || !/[0-9]/.test(f.password)) e.password = 'At least 8 characters with upper-case, lower-case and a number';
  if (f.confirmPassword !== f.password) e.confirmPassword = 'Passwords do not match';
  if (!f.course.trim()) e.course = 'Course is required';
  if (!f.yearOfStudy) e.yearOfStudy = 'Choose your year of study';
  if (!/^[0-9]{10}$/.test(f.mobile.trim())) e.mobile = 'Enter a 10-digit mobile number';
  return e;
}

export default function Register() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const college = useCollege();
  const [f, setF] = useState(blank);
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/student'} replace />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setError('');
    const v = check(f); setErrs(v);
    if (Object.keys(v).length) return setError('Please correct the highlighted fields');
    setBusy(true);
    try {
      const r = await api.post('/auth/register', f);
      login(r.data.token, r.data.user);
      nav('/student', { replace: true });
    } catch (er) { setError(errMsg(er)); setErrs(fieldErrors(er)); } finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card auth-wide" onSubmit={submit} noValidate>
        <h1>Create your student account</h1>
        <p>For students of <b>{college || 'the college'}</b>. It takes a minute, and you can complete your academic profile later.</p>
        <Alert>{error}</Alert>
        <div className="form-grid">
          <Field label="Full name" error={errs.fullName}><input value={f.fullName} onChange={set('fullName')} autoComplete="name" /></Field>
          <Field label="Student ID" error={errs.studentId}><input value={f.studentId} onChange={set('studentId')} /></Field>
          <Field label="Email address" error={errs.email}><input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></Field>
          <Field label="Mobile number" error={errs.mobile}><input inputMode="numeric" maxLength={10} value={f.mobile} onChange={set('mobile')} /></Field>
          <Field label="College"><input value={college} disabled /></Field>
          <Field label="Course" error={errs.course}><input value={f.course} onChange={set('course')} placeholder="e.g. B.Tech Computer Science" /></Field>
          <Field label="Year of study" error={errs.yearOfStudy}>
            <select value={f.yearOfStudy} onChange={set('yearOfStudy')}><option value="">Select year</option>{[1, 2, 3, 4, 5, 6].map((y) => <option key={y} value={y}>Year {y}</option>)}</select>
          </Field>
          <span />
          <Field label="Password" error={errs.password}><input type="password" value={f.password} onChange={set('password')} autoComplete="new-password" /></Field>
          <Field label="Confirm password" error={errs.confirmPassword}><input type="password" value={f.confirmPassword} onChange={set('confirmPassword')} autoComplete="new-password" /></Field>
        </div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <p className="auth-alt">Already registered? <Link to="/login">Log in</Link></p>
      </form>
    </div>
  );
}
