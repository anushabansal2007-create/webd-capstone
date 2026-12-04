import { useCallback, useEffect, useState } from 'react';
import { Search, Trash2, Eye } from 'lucide-react';
import api, { errMsg } from '../../api';
import { inr, fmtDate } from '../../constants';
import { Alert, ConfirmDialog, Empty, Loading, Modal, PageHeader } from '../../components/ui';

export default function ManageStudents() {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [view, setView] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const load = useCallback(() => api.get('/admin/students', { params: { q: q || undefined } }).then((r) => setRows(r.data)).catch((e) => setError(errMsg(e))), [q]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const del = async (s) => {
    setConfirm(null); setError(''); setMsg('');
    try { const r = await api.delete(`/admin/students/${s.id}`); setMsg(r.data.message); load(); } catch (e) { setError(errMsg(e)); }
  };

  return (
    <>
      <PageHeader title="Manage students" subtitle="Registered student accounts and their activity." />
      <Alert>{error}</Alert><Alert type="success">{msg}</Alert>
      <div className="filter-bar"><div className="search-input"><Search size={18} /><input placeholder="Search by name, student ID, email or course" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      {!rows && !error && <Loading />}
      {rows?.length === 0 && <Empty title="No students found" />}
      {rows?.length > 0 && (
        <div className="card table-card"><div className="table-scroll">
          <table>
            <thead><tr><th>Student ID</th><th>Name</th><th>Email</th><th>College</th><th>Course</th><th>Applications</th><th>Approved</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td><b>{s.student_id}</b></td><td>{s.full_name}</td><td>{s.email}</td><td>{s.college_name}</td><td>{s.course}, Y{s.year_of_study}</td><td>{s.applications}</td><td>{s.approved}</td>
                  <td className="actions">
                    <button className="icon-btn" title="View" onClick={() => setView(s)}><Eye size={16} /></button>
                    <button className="icon-btn danger" title="Delete" onClick={() => setConfirm(s)}><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      )}
      {confirm && <ConfirmDialog title="Delete student" message={`Delete ${confirm.full_name} and all of their applications and documents? This cannot be undone.`} confirmLabel="Delete student" danger onCancel={() => setConfirm(null)} onConfirm={() => del(confirm)} />}
      {view && (
        <Modal title={view.full_name} onClose={() => setView(null)}>
          <dl className="kv">
            <dt>Student ID</dt><dd>{view.student_id}</dd><dt>Email</dt><dd>{view.email}</dd><dt>Mobile</dt><dd>{view.mobile}</dd>
            <dt>College</dt><dd>{view.college_name}</dd><dt>Course</dt><dd>{view.course}, year {view.year_of_study}</dd>
            <dt>Academic percentage</dt><dd>{view.academic_percentage ?? <span className="muted">Not provided</span>}{view.academic_percentage !== null && '%'}</dd>
            <dt>Family income</dt><dd>{view.annual_family_income !== null ? inr(view.annual_family_income) : <span className="muted">Not provided</span>}</dd>
            <dt>Applications</dt><dd>{view.applications} ({view.approved} approved)</dd><dt>Registered</dt><dd>{fmtDate(view.created_at)}</dd>
          </dl>
        </Modal>
      )}
    </>
  );
}
