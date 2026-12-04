import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Paperclip } from 'lucide-react';
import api, { errMsg, fieldErrors } from '../../api';
import { DOC_LABELS, inr, fmtDate, fmtSize } from '../../constants';
import { Alert, Field, Loading, PageHeader } from '../../components/ui';

const OK_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export default function Apply() {
  const { id } = useParams();
  const [sch, setSch] = useState(null);
  const [me, setMe] = useState(null);
  const [f, setF] = useState({ currentPercentage: '', annualIncome: '', previousRecords: '', reason: '' });
  const [files, setFiles] = useState({});
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    Promise.all([api.get(`/scholarships/${id}`), api.get('/students/me')])
      .then(([s, m]) => {
        setSch(s.data); setMe(m.data);
        setF((x) => ({ ...x, currentPercentage: m.data.academic_percentage ?? '', annualIncome: m.data.annual_family_income ?? '' }));
      })
      .catch((e) => setError(errMsg(e)));
  }, [id]);

  const pick = (type) => (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!OK_TYPES.includes(file.type)) { setErrs({ ...errs, [type]: 'Only PDF, JPG or PNG files are allowed' }); e.target.value = ''; return; }
    if (file.size > 5 * 1024 * 1024) { setErrs({ ...errs, [type]: 'File must be 5 MB or smaller' }); e.target.value = ''; return; }
    setErrs({ ...errs, [type]: undefined });
    setFiles({ ...files, [type]: file });
  };

  const submit = async (e) => {
    e.preventDefault(); setError('');
    const v = {};
    const pct = Number(f.currentPercentage), inc = Number(f.annualIncome);
    if (f.currentPercentage === '' || pct < 0 || pct > 100) v.currentPercentage = 'Enter a percentage between 0 and 100';
    else if (pct < sch.min_percentage) v.currentPercentage = `This scholarship needs at least ${sch.min_percentage}%`;
    if (f.annualIncome === '' || inc < 0) v.annualIncome = 'Enter your annual family income';
    else if (inc > sch.max_family_income) v.annualIncome = `Income must be ${inr(sch.max_family_income)} or less`;
    if (f.reason.trim().length < 20) v.reason = 'Write at least 20 characters';
    sch.required_documents.forEach((t) => { if (!files[t]) v[t] = `${DOC_LABELS[t]} is required`; });
    setErrs(v);
    if (Object.keys(v).length) return setError('Please fix the highlighted fields');

    const fd = new FormData();
    fd.append('scholarshipId', sch.id);
    Object.entries(f).forEach(([k, val]) => fd.append(k, val));
    Object.entries(files).forEach(([k, file]) => fd.append(k, file));
    setBusy(true);
    try { const r = await api.post('/applications', fd); setDone(r.data); }
    catch (er) { setError(errMsg(er)); setErrs(fieldErrors(er)); } finally { setBusy(false); }
  };

  if (error && !sch) return <Alert>{error}</Alert>;
  if (!sch || !me) return <Loading />;

  if (done) return (
    <div className="card success-card">
      <CheckCircle2 size={48} />
      <h1>Application submitted</h1>
      <p>Your application ID is</p>
      <div className="app-id">{done.applicationId}</div>
      <p>Status: <b>Pending</b>. We will notify you as soon as an administrator reviews it.</p>
      <div className="btn-row"><Link className="btn btn-primary" to="/student/applications">View my applications</Link><Link className="btn btn-outline" to="/student/scholarships">Browse more</Link></div>
    </div>
  );

  const optional = ['caste_certificate'].filter((t) => !sch.required_documents.includes(t));
  const blocked = sch.status !== 'Open' ? `Applications for this scholarship are ${sch.status.toLowerCase()}.` : sch.has_applied ? 'You have already applied for this scholarship.' : '';

  return (
    <>
      <PageHeader title="Apply for scholarship" subtitle={sch.name} />
      {blocked && <Alert>{blocked} <Link to="/student/applications">View my applications</Link></Alert>}
      <div className="apply-grid">
        <form className="card" onSubmit={submit} noValidate>
          <Alert>{error}</Alert>
          <h3 className="form-section">Student information</h3>
          <div className="form-grid">
            <Field label="Full name"><input value={me.full_name} disabled /></Field>
            <Field label="Student ID"><input value={me.student_id} disabled /></Field>
            <Field label="College"><input value={me.college_name} disabled /></Field>
            <Field label="Course and year"><input value={`${me.course}, year ${me.year_of_study}`} disabled /></Field>
          </div>
          <h3 className="form-section">Academic details</h3>
          <div className="form-grid">
            <Field label="Selected scholarship" className="span-2"><input value={sch.name} disabled /></Field>
            <Field label="Current CGPA as percentage" error={errs.currentPercentage} hint={`Minimum ${sch.min_percentage}%`}>
              <input type="number" step="0.01" min="0" max="100" value={f.currentPercentage} onChange={(e) => setF({ ...f, currentPercentage: e.target.value })} disabled={!!blocked} />
            </Field>
            <Field label="Annual family income (₹)" error={errs.annualIncome} hint={`Up to ${inr(sch.max_family_income)}`}>
              <input type="number" min="0" value={f.annualIncome} onChange={(e) => setF({ ...f, annualIncome: e.target.value })} disabled={!!blocked} />
            </Field>
            <Field label="Previous academic records" className="span-2" hint="Optional. Semester results, backlogs, honours.">
              <textarea rows={3} value={f.previousRecords} onChange={(e) => setF({ ...f, previousRecords: e.target.value })} disabled={!!blocked} />
            </Field>
            <Field label="Reason for applying" className="span-2" error={errs.reason}>
              <textarea rows={4} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} disabled={!!blocked} />
            </Field>
          </div>
          <h3 className="form-section">Supporting documents</h3>
          <p className="muted small">PDF, JPG or PNG, up to 5 MB each.</p>
          <div className="upload-list">
            {[...sch.required_documents, ...optional].map((t) => (
              <div key={t} className={`upload-row ${errs[t] ? 'has-error' : ''}`}>
                <div><b>{DOC_LABELS[t]}</b><small>{sch.required_documents.includes(t) ? 'Required' : 'Optional'}</small>
                  {files[t] && <small className="ok-text"><Paperclip size={12} /> {files[t].name} · {fmtSize(files[t].size)}</small>}
                  {errs[t] && <small className="field-error">{errs[t]}</small>}</div>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={pick(t)} disabled={!!blocked} aria-label={DOC_LABELS[t]} />
              </div>
            ))}
          </div>
          <button className="btn btn-primary" disabled={busy || !!blocked}>{busy ? 'Submitting…' : 'Submit application'}</button>
        </form>
        <aside className="card summary-card">
          <h3>{sch.name}</h3>
          <div className="sch-amount">{inr(sch.amount)}<small>award</small></div>
          <dl className="kv">
            <dt>Category</dt><dd>{sch.category}</dd>
            <dt>Eligibility</dt><dd>{sch.eligibility_criteria}</dd>
            <dt>Deadline</dt><dd>{fmtDate(sch.deadline)} ({sch.days_left} days left)</dd>
          </dl>
        </aside>
      </div>
    </>
  );
}
