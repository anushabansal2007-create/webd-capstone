import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../../api';
import { inr, fmtDate } from '../../constants';
import { Alert, Empty, Loading, Modal, PageHeader, StatusBadge } from '../../components/ui';
import ApplicationDetail from '../../components/ApplicationDetail';

export default function MyApplications() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);
  useEffect(() => { api.get('/applications/mine').then((r) => setRows(r.data)).catch((e) => setError(errMsg(e))); }, []);

  return (
    <>
      <PageHeader title="My applications" subtitle="Open an application to see its documents and full status history." />
      <Alert>{error}</Alert>
      {!rows && !error && <Loading />}
      {rows && rows.length === 0 && <Empty title="You have not applied yet" text="Applications you submit will appear here with their live status." action={<Link to="/student/scholarships" className="btn btn-primary">Browse scholarships</Link>} />}
      {rows && rows.length > 0 && (
        <div className="card table-card">
          <div className="table-scroll">
            <table>
              <thead><tr><th>Application ID</th><th>Scholarship</th><th>Submitted</th><th>Amount</th><th>Status</th><th>Admin remarks</th><th /></tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td><b>{a.app_code}</b></td><td>{a.scholarship_name}</td><td>{fmtDate(a.submitted_at)}</td><td>{inr(a.amount)}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td className="remarks-cell">{a.admin_remarks || <span className="muted">None</span>}</td>
                    <td><button className="btn btn-outline btn-sm" onClick={() => setOpen(a.id)}>Open</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {open && <Modal title="Application details" wide onClose={() => setOpen(null)}><ApplicationDetail id={open} /></Modal>}
    </>
  );
}
