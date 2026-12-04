import { useCallback, useEffect, useState } from 'react';
import { FileText, Eye } from 'lucide-react';
import api, { errMsg, fieldErrors, openDocument } from '../api';
import { DOC_LABELS, STATUSES, inr, fmtDate, fmtDateTime, fmtSize } from '../constants';
import { Alert, Field, Loading, StatusBadge } from './ui';

// Shared by the student ("My Applications") and the admin ("Manage Applications").
export default function ApplicationDetail({ id, admin, onChanged }) {
  const [app, setApp] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [decision, setDecision] = useState({ status: '', remarks: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get(`/applications/${id}`).then((r) => { setApp(r.data); setDecision({ status: '', remarks: r.data.admin_remarks || '' }); }).catch((e) => setError(errMsg(e))), [id]);
  useEffect(() => { load(); }, [load]);

  const view = (docId) => openDocument(docId).catch((e) => setError(errMsg(e)));

  const submit = async () => {
    setBusy(true); setError(''); setMsg(''); setErrs({});
    try {
      const r = await api.patch(`/applications/${id}/status`, decision);
      setMsg(r.data.message);
      await load();
      onChanged?.();
    } catch (e) { setError(errMsg(e)); setErrs(fieldErrors(e)); } finally { setBusy(false); }
  };

  if (error && !app) return <Alert>{error}</Alert>;
  if (!app) return <Loading />;
  const missing = app.required_documents.filter((t) => !app.documents.some((d) => d.doc_type === t));

  return (
    <div className="app-detail">
      <div className="detail-head">
        <div><small>Application ID</small><h3>{app.app_code}</h3></div>
        <StatusBadge status={app.status} />
      </div>
      <dl className="kv">
        <dt>Scholarship</dt><dd>{app.scholarship_name} ({app.category})</dd>
        <dt>Amount</dt><dd>{inr(app.amount)}</dd>
        <dt>Submitted</dt><dd>{fmtDateTime(app.submitted_at)}</dd>
        <dt>Applicant</dt><dd>{app.full_name} ({app.student_id})</dd>
        {admin && <><dt>Contact</dt><dd>{app.email} · {app.mobile}</dd></>}
        <dt>College</dt><dd>{app.college_name} · {app.course}, year {app.year_of_study}</dd>
        <dt>Academic score</dt><dd>{app.current_percentage}%</dd>
        <dt>Family income</dt><dd>{inr(app.annual_income)} per year</dd>
        {app.previous_records && <><dt>Previous records</dt><dd>{app.previous_records}</dd></>}
        <dt>Reason for applying</dt><dd>{app.reason}</dd>
        <dt>Admin remarks</dt><dd>{app.admin_remarks || <span className="muted">No remarks yet</span>}</dd>
      </dl>

      <h4 className="mini-title">Documents</h4>
      {app.documents.length === 0 ? <p className="muted">No documents uploaded.</p> : (
        <ul className="file-list">
          {app.documents.map((d) => (
            <li key={d.id}>
              <FileText size={18} />
              <div><b>{DOC_LABELS[d.doc_type]}</b><small>{d.original_name} · {fmtSize(d.file_size)}</small>
                {d.verifier_remarks && <small className="danger-text">{d.verifier_remarks}</small>}</div>
              <span className={`badge badge-doc-${d.verification_status.toLowerCase()}`}>{d.verification_status}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => view(d.id)}><Eye size={15} /> View</button>
            </li>
          ))}
        </ul>
      )}
      {missing.length > 0 && <Alert>Missing: {missing.map((t) => DOC_LABELS[t]).join(', ')}</Alert>}

      <h4 className="mini-title">Status history</h4>
      <ol className="timeline">
        {app.history.map((h) => (
          <li key={h.id}>
            <i />
            <div>
              <b>{h.old_status && h.old_status !== h.new_status ? `${h.old_status} → ${h.new_status}` : h.new_status}</b>
              <small>{fmtDateTime(h.changed_at)} · {h.changed_by_role === 'admin' ? 'Administrator' : 'Student'}</small>
              {h.remarks && <p>{h.remarks}</p>}
            </div>
          </li>
        ))}
      </ol>

      {admin && (
        <div className="decision">
          <h4 className="mini-title">Review decision</h4>
          <Alert>{error}</Alert><Alert type="success">{msg}</Alert>
          <div className="decision-actions">
            {['Under Review', 'Approved', 'Rejected'].filter((s) => STATUSES.includes(s)).map((s) => (
              <button key={s} type="button" disabled={s === app.status}
                className={`btn ${decision.status === s ? 'btn-primary' : 'btn-outline'}`} onClick={() => setDecision({ ...decision, status: s })}>
                {s === 'Under Review' ? 'Mark Under Review' : s === 'Approved' ? 'Approve' : 'Reject'}
              </button>
            ))}
          </div>
          <Field label="Remarks (shown to the student)" error={errs.remarks}>
            <textarea rows={3} maxLength={500} value={decision.remarks} onChange={(e) => setDecision({ ...decision, remarks: e.target.value })} placeholder="Explain your decision or request a correction" />
          </Field>
          <button className="btn btn-primary" disabled={busy} onClick={submit}>{busy ? 'Saving…' : decision.status ? `Save as ${decision.status}` : 'Save remarks'}</button>
          <p className="muted small">Created {fmtDate(app.submitted_at)}. Every change is logged in the status history and sent to the student as a notification.</p>
        </div>
      )}
    </div>
  );
}
