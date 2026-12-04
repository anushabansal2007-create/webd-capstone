import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Hourglass, XCircle } from 'lucide-react';
import api, { errMsg } from '../../api';
import { inr, fmtDate } from '../../constants';
import { Alert, Empty, Loading, PageHeader, StatusBadge } from '../../components/ui';

export default function Results() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/applications/mine').then((r) => setRows(r.data)).catch((e) => setError(errMsg(e))); }, []);
  if (error) return <Alert>{error}</Alert>;
  if (!rows) return <Loading />;

  const won = rows.filter((a) => a.status === 'Approved');
  const waiting = rows.filter((a) => a.status === 'Pending' || a.status === 'Under Review');
  const declined = rows.filter((a) => a.status === 'Rejected');
  const total = won.reduce((n, a) => n + a.amount, 0);

  return (
    <>
      <PageHeader title="My results" subtitle="The outcome of every scholarship you have applied for." />
      {rows.length === 0 ? (
        <Empty title="No results yet" text="Apply for a scholarship and its result will appear here." action={<Link to="/student/scholarships" className="btn btn-primary">Browse scholarships</Link>} />
      ) : (
        <>
          <div className={`result-hero ${won.length ? 'won' : ''}`}>
            <Trophy size={34} />
            <div>
              {won.length ? (<><h2>Congratulations! You have been awarded {inr(total)}</h2><p>{won.length} scholarship{won.length > 1 ? 's' : ''} approved. The scholarship office will contact you about disbursement.</p></>)
                : (<><h2>No scholarship awarded yet</h2><p>{waiting.length ? `${waiting.length} application${waiting.length > 1 ? 's are' : ' is'} still being reviewed.` : 'Keep applying. Many scholarships are still open.'}</p></>)}
            </div>
          </div>

          {won.length > 0 && (
            <section className="result-section">
              <h3><Trophy size={18} /> Awarded</h3>
              <div className="result-grid">
                {won.map((a) => (
                  <article key={a.id} className="result-card won">
                    <span className="badge badge-approved">Approved</span>
                    <h4>{a.scholarship_name}</h4>
                    <div className="sch-amount">{inr(a.amount)}</div>
                    <small>{a.app_code} · decided {fmtDate(a.updated_at)}</small>
                    {a.admin_remarks && <p className="result-note">“{a.admin_remarks}”</p>}
                  </article>
                ))}
              </div>
            </section>
          )}

          {waiting.length > 0 && (
            <section className="result-section">
              <h3><Hourglass size={18} /> Awaiting decision</h3>
              <ul className="row-list card">
                {waiting.map((a) => (
                  <li key={a.id}><div><b>{a.scholarship_name}</b><small>{a.app_code} · submitted {fmtDate(a.submitted_at)} · {inr(a.amount)}</small></div><StatusBadge status={a.status} /></li>
                ))}
              </ul>
            </section>
          )}

          {declined.length > 0 && (
            <section className="result-section">
              <h3><XCircle size={18} /> Not selected</h3>
              <div className="result-grid">
                {declined.map((a) => (
                  <article key={a.id} className="result-card">
                    <span className="badge badge-rejected">Rejected</span>
                    <h4>{a.scholarship_name}</h4>
                    <small>{a.app_code} · decided {fmtDate(a.updated_at)}</small>
                    {a.admin_remarks && <p className="result-note">Reason: {a.admin_remarks}</p>}
                  </article>
                ))}
              </div>
              <p className="muted small top-gap">You can still apply for other open scholarships from <Link to="/student/scholarships">Browse Scholarships</Link>.</p>
            </section>
          )}
        </>
      )}
    </>
  );
}
