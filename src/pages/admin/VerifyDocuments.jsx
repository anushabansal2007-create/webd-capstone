import { useCallback, useEffect, useState } from 'react';
import { Search, Eye, Check, X } from 'lucide-react';
import api, { errMsg, openDocument } from '../../api';
import { DOC_LABELS, fmtDate, fmtSize } from '../../constants';
import { Alert, Empty, Field, Loading, Modal, PageHeader } from '../../components/ui';

export default function VerifyDocuments() {
  const [rows, setRows] = useState(null);
  const [f, setF] = useState({ q: '', status: 'Pending' });
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [rej, setRej] = useState(null);
  const [reason, setReason] = useState('');

  const load = useCallback(() => {
    const p = Object.fromEntries(Object.entries(f).filter(([, v]) => v));
    return api.get('/documents', { params: p }).then((r) => { setRows(r.data); setError(''); }).catch((e) => setError(errMsg(e)));
  }, [f]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const decide = async (d, status, remarks) => {
    setError(''); setMsg('');
    try { const r = await api.patch(`/documents/${d.id}/verify`, { status, remarks }); setMsg(r.data.message); setRej(null); setReason(''); load(); }
    catch (e) { setError(errMsg(e)); }
  };

  return (
    <>
      <PageHeader title="Verify documents" subtitle="Open each file, then verify it or tell the student what to fix." />
      <Alert>{error}</Alert><Alert type="success">{msg}</Alert>
      <div className="filter-bar">
        <div className="search-input"><Search size={18} /><input placeholder="Application ID, student ID or name" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
        <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} aria-label="Verification status">
          <option value="">All documents</option><option>Pending</option><option>Verified</option><option>Rejected</option>
        </select>
      </div>
      {!rows && !error && <Loading />}
      {rows?.length === 0 && <Empty title="Nothing to verify" text="No documents match this filter." />}
      {rows?.length > 0 && (
        <div className="card table-card"><div className="table-scroll">
          <table>
            <thead><tr><th>Document</th><th>Student</th><th>Application</th><th>Uploaded</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id}>
                  <td><b>{DOC_LABELS[d.doc_type]}</b><small className="sub">{d.original_name} · {fmtSize(d.file_size)}</small></td>
                  <td>{d.full_name}<small className="sub">{d.student_id}</small></td>
                  <td>{d.app_code}<small className="sub">{d.scholarship_name}</small></td>
                  <td>{fmtDate(d.uploaded_at)}</td>
                  <td><span className={`badge badge-doc-${d.verification_status.toLowerCase()}`}>{d.verification_status}</span>{d.verifier_remarks && <small className="sub danger-text">{d.verifier_remarks}</small>}</td>
                  <td className="actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => openDocument(d.id).catch((e) => setError(errMsg(e)))}><Eye size={15} /> View</button>
                    {d.verification_status !== 'Verified' && <button className="btn btn-outline btn-sm" onClick={() => decide(d, 'Verified')}><Check size={15} /> Verify</button>}
                    {d.verification_status !== 'Rejected' && <button className="btn btn-outline btn-sm danger" onClick={() => setRej(d)}><X size={15} /> Reject</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      )}
      {rej && (
        <Modal title="Reject document" onClose={() => setRej(null)}
          footer={<><button className="btn btn-outline" onClick={() => setRej(null)}>Cancel</button><button className="btn btn-danger" disabled={!reason.trim()} onClick={() => decide(rej, 'Rejected', reason)}>Reject document</button></>}>
          <p><b>{DOC_LABELS[rej.doc_type]}</b> from {rej.full_name} ({rej.app_code})</p>
          <Field label="Reason (sent to the student)"><textarea rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. The scan is blurry. Please upload a clear copy." /></Field>
        </Modal>
      )}
    </>
  );
}
