import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Library, BadgeCheck, Send, CheckCircle2, Hourglass, XCircle } from 'lucide-react';
import api, { errMsg } from '../../api';
import { STATUS_COLORS, inr, fmtDate } from '../../constants';
import { Alert, Empty, Loading, PageHeader, StatCard, StatusBadge } from '../../components/ui';

export default function StudentDashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/students/me/dashboard').then((r) => setD(r.data)).catch((e) => setError(errMsg(e))); }, []);
  if (error) return <Alert>{error}</Alert>;
  if (!d) return <Loading />;
  const s = d.stats;
  const hasApps = d.statusBreakdown.some((x) => x.value > 0);

  return (
    <>
      <PageHeader title={`Welcome back, ${d.student.name.split(' ')[0]}`} subtitle="Here is where your scholarship applications stand today." />
      {!d.profileComplete && (
        <Alert type="error">Add your academic percentage and family income in <Link to="/student/profile">My Profile</Link> to see which scholarships you are eligible for.</Alert>
      )}
      <div className="stat-grid">
        <StatCard icon={Library} label="Available scholarships" value={s.available} />
        <StatCard icon={BadgeCheck} label="Eligible for you" value={d.profileComplete ? s.eligible : '–'} tone="sky" />
        <StatCard icon={Send} label="Applications submitted" value={s.submitted} tone="navy" />
        <StatCard icon={CheckCircle2} label="Approved" value={s.approved} tone="green" />
        <StatCard icon={Hourglass} label="Pending" value={s.pending} tone="amber" hint="Includes under review" />
        <StatCard icon={XCircle} label="Rejected" value={s.rejected} tone="red" />
      </div>
      <div className="two-col">
        <section className="card">
          <div className="card-head"><h2>Recent applications</h2><Link to="/student/applications" className="link-more">View all</Link></div>
          {d.recent.length === 0 ? <Empty title="No applications yet" text="Find a scholarship you qualify for and apply in a few minutes." action={<Link to="/student/scholarships" className="btn btn-primary">Browse scholarships</Link>} /> : (
            <ul className="row-list">
              {d.recent.map((a) => (
                <li key={a.id}><div><b>{a.scholarship_name}</b><small>{a.app_code} · {fmtDate(a.submitted_at)} · {inr(a.amount)}</small></div><StatusBadge status={a.status} /></li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <div className="card-head"><h2>Application status</h2></div>
          {hasApps ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={d.statusBreakdown.filter((x) => x.value)} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                  {d.statusBreakdown.filter((x) => x.value).map((x) => <Cell key={x.name} fill={STATUS_COLORS[x.name]} />)}
                </Pie>
                <Tooltip /><Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="muted">Your chart appears after your first application.</p>}
        </section>
      </div>
      <section className="card">
        <div className="card-head"><h2>Closing soon, not yet applied</h2><Link to="/student/scholarships" className="link-more">Browse all</Link></div>
        {d.closingSoon.length === 0 ? <p className="muted">You have applied to everything currently open.</p> : (
          <ul className="row-list">
            {d.closingSoon.map((c) => (
              <li key={c.id}>
                <div><b>{c.name}</b><small>{c.category} · {inr(c.amount)} · closes {fmtDate(c.deadline)}</small></div>
                <Link className="btn btn-outline btn-sm" to={`/student/apply/${c.id}`}>{c.days_left} days left · Apply</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
