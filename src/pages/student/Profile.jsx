import { useEffect, useState } from 'react';
import api, { errMsg, fieldErrors } from '../../api';
import { useAuth } from '../../AuthContext';
import { Alert, Field, Loading, PageHeader } from '../../components/ui';

export default function Profile() {
  const { setUser } = useAuth();
  const [p, setP] = useState(null);
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get('/students/me').then((r) => setP(r.data)).catch((e) => setError(errMsg(e))); }, []);
  if (!p) return error ? <Alert>{error}</Alert> : <Loading />;
  const set = (k) => (e) => setP({ ...p, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault(); setError(''); setOk(''); setErrs({}); setBusy(true);
    try {
      await api.put('/students/me', {
        fullName: p.full_name, course: p.course, yearOfStudy: p.year_of_study, mobile: p.mobile,
        academicPercentage: p.academic_percentage ?? '', annualFamilyIncome: p.annual_family_income ?? '',
      });
      setUser((u) => ({ ...u, name: p.full_name }));
      setOk('Profile saved. Eligibility is recalculated using your new details.');
    } catch (er) { setError(errMsg(er)); setErrs(fieldErrors(er)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="My profile" subtitle="Keep your details current. Percentage and income help us show scholarships you are eligible for." />
      <form className="card" onSubmit={save} noValidate>
        <Alert>{error}</Alert><Alert type="success">{ok}</Alert>
        <div className="form-grid">
          <Field label="Full name" error={errs.fullName}><input value={p.full_name} onChange={set('full_name')} /></Field>
          <Field label="Student ID" hint="Cannot be changed"><input value={p.student_id} disabled /></Field>
          <Field label="Email address" hint="Cannot be changed"><input value={p.email} disabled /></Field>
          <Field label="Mobile number" error={errs.mobile}><input inputMode="numeric" maxLength={10} value={p.mobile} onChange={set('mobile')} /></Field>
          <Field label="College" hint="Set by the scholarship office"><input value={p.college_name} disabled /></Field>
          <Field label="Course" error={errs.course}><input value={p.course} onChange={set('course')} /></Field>
          <Field label="Year of study" error={errs.yearOfStudy}>
            <select value={p.year_of_study} onChange={set('year_of_study')}>{[1, 2, 3, 4, 5, 6].map((y) => <option key={y} value={y}>Year {y}</option>)}</select>
          </Field>
          <span />
          <Field label="Current academic percentage" error={errs.academicPercentage}><input type="number" step="0.01" min="0" max="100" value={p.academic_percentage ?? ''} onChange={set('academic_percentage')} /></Field>
          <Field label="Annual family income (₹)" error={errs.annualFamilyIncome}><input type="number" min="0" value={p.annual_family_income ?? ''} onChange={set('annual_family_income')} /></Field>
        </div>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
      </form>
    </>
  );
}
