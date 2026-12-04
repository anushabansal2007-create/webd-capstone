import { useCallback, useEffect, useState } from 'react';
import { Search, Check } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import api, { errMsg } from '../../api';
import { STATUSES, inr, fmtDate } from '../../constants';
import { Alert, ConfirmDialog, Empty, Loading, Modal, PageHeader, StatusBadge } from '../../components/ui';
import ApplicationDetail from '../../components/ApplicationDetail';

export default function ManageApplications() {
  const [rows, setRows] = useState(null);
  const [schs, setSchs] = useState([]);
  const [params] = useSearchParams();
  const [f, setF] = useState({ q: '', status: params.get('status') || '', scholarshipId: '' });
  const [msg, setMsg] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);

  useEffect(() => { api.get('/scholarships', { params: { all: 1, sort: 'newest' } }).then((r) => setSchs(r.data)); }, []);
  const load = useCallback(() => {
    const p = Object.fromEntries(Object.entries(f).filter(([, v]) => v));
    return api.get('/applications', { params: p }).then((r) => { setRows(r.data); setError(''); }).catch((e) => setError(errMsg(e)));
  }, [f]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  const quickApprove = async (a) => {
    setConfirm(null); setError(''); setMsg('');
    try { const r = await api.patch(`/applications/${a.id}/status`, { status: 'Approved' }); setMsg(`${a.app_code}: ${r.data.message}`); load(); }
    catch (e) { setError(errMsg(e)); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <PageHeader title="Manage applications" subtitle="Search by application ID or student ID, then review and decide." />
      <Alert>{error}</Alert><Alert type="success">{msg}</Alert>
      <div className="filter-bar">
        <div className="search-input"><Search size={18} /><input placeholder="Application ID, student ID or name" value={f.q} onChange={set('q')} /></div>
        <select value={f.status} onChange={set('status')} aria-label="Status"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.scholarshipId} onChange={set('scholarshipId')} aria-label="Scholarship"><option value="">All scholarships</option>{schs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </div>
      {!rows && !error && <Loading />}
      {rows?.length === 0 && <Empty title="No applications match" text="Try clearing the filters." />}
      {rows?.length > 0 && (
        <div className="card table-card"><div className="table-scroll">
          <table>
            <thead><tr><th>Application ID</th><th>Student</th><th>Scholarship</th><th>Amount</th><th>Submitted</th><th>Docs verified</th><th>Status</th><th /></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td><b>{a.app_code}</b></td><td>{a.full_name}<small className="sub">{a.student_id}</small></td><td>{a.scholarship_name}</td><td>{inr(a.amount)}</td><td>{fmtDate(a.submitted_at)}</td>
                  <td>{a.verified_count}/{a.doc_count}</td><td><StatusBadge status={a.status} /></td>
                  <td className="actions">
                    {['Pending', 'Under Review'].includes(a.status) && <button className="btn btn-primary btn-sm" onClick={() => setConfirm(a)}><Check size={15} /> Approve</button>}
                    <button className="btn btn-outline btn-sm" onClick={() => setOpen(a.id)}>Review</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      )}
      {confirm && <ConfirmDialog title="Approve application" message={`Approve ${confirm.full_name}'s application for ${confirm.scholarship_name}? The student will be notified.`} confirmLabel="Approve" onCancel={() => setConfirm(null)} onConfirm={() => quickApprove(confirm)} />}
      {open && <Modal title="Review application" wide onClose={() => setOpen(null)}><ApplicationDetail id={open} admin onChanged={load} /></Modal>}
    </>
  );
}
