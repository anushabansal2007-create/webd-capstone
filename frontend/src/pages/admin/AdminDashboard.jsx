import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from 'recharts';
import { Users, GraduationCap, FileText, Hourglass, CheckCircle2, XCircle } from 'lucide-react';
import api, { errMsg } from '../../api';
import { STATUS_COLORS, fmtDate, fmtMonth } from '../../constants';
import { Alert, Loading, PageHeader, StatCard, StatusBadge } from '../../components/ui';

export default function AdminDashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/admin/stats').then((r) => setD(r.data)).catch((e) => setError(errMsg(e))); }, []);
  if (error) return <Alert>{error}</Alert>;
  if (!d) return <Loading />;
  const t = d.totals;

  return (
    <>
      <PageHeader title="Administrator dashboard" subtitle="A live summary of the scholarship programme." />
      <div className="stat-grid">
        <StatCard icon={Users} label="Registered students" value={t.students} />
        <StatCard icon={GraduationCap} label="Total scholarships" value={t.scholarships} tone="navy" />
        <StatCard icon={FileText} label="Total applications" value={t.applications} tone="sky" />
        <StatCard icon={Hourglass} label="Pending applications" value={t.pending} tone="amber" hint={`${t.under_review} under review`} />
        <StatCard icon={CheckCircle2} label="Approved applications" value={t.approved} tone="green" />
        <StatCard icon={XCircle} label="Rejected applications" value={t.rejected} tone="red" />
      </div>
      <div className="chart-grid">
        <section className="card">
          <div className="card-head"><h2>Applications by status</h2></div>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={d.byStatus.filter((x) => x.value)} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                {d.byStatus.filter((x) => x.value).map((x) => <Cell key={x.name} fill={STATUS_COLORS[x.name]} />)}
              </Pie>
              <Tooltip /><Legend />
            </PieChart>
          </ResponsiveContainer>
        </section>
        <section className="card">
          <div className="card-head"><h2>Scholarships by category</h2></div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={d.byCategory} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
              <Tooltip /><Bar dataKey="value" name="Scholarships" fill="#3b82f6" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </section>
        <section className="card span-2">
          <div className="card-head"><h2>Monthly applications</h2></div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={d.monthly.map((m) => ({ ...m, label: fmtMonth(m.month) }))}>
              <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis allowDecimals={false} />
              <Tooltip /><Legend />
              <Line type="monotone" dataKey="total" name="Submitted" stroke="#7fb0ff" strokeWidth={2.5} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="approved" name="Approved" stroke="#16a34a" strokeWidth={2} />
              <Line type="monotone" dataKey="rejected" name="Rejected" stroke="#dc2626" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </section>
      </div>
      <div className="two-col">
        <section className="card">
          <div className="card-head"><h2>Pending applications</h2><Link to="/admin/applications?status=Pending" className="link-more">Review all ({t.pending})</Link></div>
          {d.pendingQueue.length === 0 ? <p className="muted">Nothing is waiting for review.</p> : (
            <ul className="row-list">
              {d.pendingQueue.map((a) => (
                <li key={a.id}><div><b>{a.full_name}</b><small>{a.app_code} · {a.scholarship_name} · {fmtDate(a.submitted_at)}</small></div><Link className="btn btn-outline btn-sm" to="/admin/applications?status=Pending">Review</Link></li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <div className="card-head"><h2>Scholarships awaiting decisions</h2><Link to="/admin/scholarships" className="link-more">Manage</Link></div>
          {d.pendingScholarships.length === 0 ? <p className="muted">All scholarships are up to date.</p> : (
            <ul className="row-list">
              {d.pendingScholarships.map((s) => (
                <li key={s.id}><div><b>{s.name}</b><small>Closes {fmtDate(s.deadline)}</small></div><span className="badge badge-pending">{s.pending} pending{s.under_review ? ` · ${s.under_review} in review` : ''}</span></li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <section className="card">
        <div className="card-head"><h2>Latest applications</h2><Link to="/admin/applications" className="link-more">Manage applications</Link></div>
        <ul className="row-list">
          {d.recent.map((a) => (
            <li key={a.id}><div><b>{a.full_name}</b><small>{a.app_code} · {a.scholarship_name} · {fmtDate(a.submitted_at)}</small></div><StatusBadge status={a.status} /></li>
          ))}
        </ul>
        {t.docs_pending > 0 && <p className="muted small top-gap">{t.docs_pending} documents are waiting for verification. <Link to="/admin/documents">Verify documents</Link></p>}
      </section>
    </>
  );
}
