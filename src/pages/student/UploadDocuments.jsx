import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, UploadCloud } from 'lucide-react';
import api, { errMsg, openDocument } from '../../api';
import { DOC_LABELS, DOC_TYPES, fmtSize, fmtDate } from '../../constants';
import { Alert, Empty, Field, Loading, PageHeader } from '../../components/ui';

export default function UploadDocuments() {
  const [apps, setApps] = useState(null);
  const [sel, setSel] = useState('');
  const [app, setApp] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    api.get('/applications/mine').then((r) => { setApps(r.data); if (r.data[0]) setSel(String(r.data[0].id)); }).catch((e) => setError(errMsg(e)));
  }, []);
  const load = useCallback(() => sel && api.get(`/applications/${sel}`).then((r) => setApp(r.data)).catch((e) => setError(errMsg(e))), [sel]);
  useEffect(() => { setApp(null); setMsg(''); load(); }, [load]);

  const upload = async (type, file) => {
    setError(''); setMsg('');
    if (!file) return;
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) return setError('Only PDF, JPG or PNG files are allowed');
    if (file.size > 5 * 1024 * 1024) return setError('File must be 5 MB or smaller');
    const fd = new FormData();
    fd.append('docType', type); fd.append('file', file);
    setBusy(type);
    try { await api.post(`/applications/${sel}/documents`, fd); setMsg(`${DOC_LABELS[type]} uploaded. It will be re-verified by the administrator.`); await load(); }
    catch (e) { setError(errMsg(e)); } finally { setBusy(''); }
  };

  if (!apps && !error) return <Loading />;
  const locked = app && !['Pending', 'Under Review'].includes(app.status);
  const types = app ? [...new Set([...app.required_documents, ...DOC_TYPES.filter((t) => app.documents.some((d) => d.doc_type === t))])] : [];

  return (
    <>
      <PageHeader title="Upload documents" subtitle="Add or replace supporting documents while your application is still open." />
      <Alert>{error}</Alert><Alert type="success">{msg}</Alert>
      {apps?.length === 0 && <Empty title="No applications yet" text="Documents are attached to an application. Apply for a scholarship first." action={<Link to="/student/scholarships" className="btn btn-primary">Browse scholarships</Link>} />}
      {apps?.length > 0 && (
        <div className="card">
          <Field label="Application">
            <select value={sel} onChange={(e) => setSel(e.target.value)}>{apps.map((a) => <option key={a.id} value={a.id}>{a.app_code} · {a.scholarship_name} ({a.status})</option>)}</select>
          </Field>
          {!app ? <Loading /> : (
            <>
              {locked && <Alert>This application is {app.status.toLowerCase()}, so its documents are locked.</Alert>}
              <ul className="file-list spaced">
                {types.map((t) => {
                  const d = app.documents.find((x) => x.doc_type === t);
                  return (
                    <li key={t}>
                      <FileText size={18} />
                      <div><b>{DOC_LABELS[t]}</b>
                        {d ? <small>{d.original_name} · {fmtSize(d.file_size)} · uploaded {fmtDate(d.uploaded_at)}</small> : <small className="danger-text">Not uploaded yet</small>}
                        {d?.verifier_remarks && <small className="danger-text">{d.verifier_remarks}</small>}</div>
                      {d && <span className={`badge badge-doc-${d.verification_status.toLowerCase()}`}>{d.verification_status}</span>}
                      {d && <button className="btn btn-ghost btn-sm" onClick={() => openDocument(d.id).catch((e) => setError(errMsg(e)))}>View</button>}
                      {!locked && (
                        <label className={`btn btn-outline btn-sm file-btn ${busy === t ? 'disabled' : ''}`}>
                          <UploadCloud size={15} /> {busy === t ? 'Uploading…' : d ? 'Replace' : 'Upload'}
                          <input type="file" accept=".pdf,.jpg,.jpeg,.png" hidden disabled={!!busy} onChange={(e) => { upload(t, e.target.files[0]); e.target.value = ''; }} />
                        </label>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      )}
    </>
  );
}
