import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Printer } from 'lucide-react';
import api, { errMsg } from '../../api';
import { inr } from '../../constants';
import { Alert, Loading, PageHeader, StatCard } from '../../components/ui';
import { FileText, CheckCircle2, Percent, Wallet } from 'lucide-react';

export default function Reports() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/admin/reports').then((r) => setD(r.data)).catch((e) => setError(errMsg(e))); }, []);
  if (error) return <Alert>{error}</Alert>;
  if (!d) return <Loading />;
  const s = d.summary;

  return (
    <>
      <PageHeader title="Reports and analytics" subtitle="Aggregated from the applications, scholarships and students tables."
        actions={<button className="btn btn-outline" onClick={() => window.print()}><Printer size={16} /> Print report</button>} />
      <div className="stat-grid four">
        <StatCard icon={FileText} label="Applications received" value={s.total} tone="sky" />
        <StatCard icon={CheckCircle2} label="Approved" value={s.approved} tone="green" />
        <StatCard icon={Percent} label="Approval rate" value={`${s.approvalRate}%`} tone="navy" />
        <StatCard icon={Wallet} label="Amount awarded" value={inr(s.amountAwarded)} tone="blue" />
      </div>
      <div className="chart-grid">
        <section className="card">
          <div className="card-head"><h2>Applications by category</h2></div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={d.byCategory}>
              <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={60} /><YAxis allowDecimals={false} />
              <Tooltip /><Legend />
              <Bar dataKey="applications" name="Applications" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="approved" name="Approved" fill="#16a34a" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </section>
        <section className="card">
          <div className="card-head"><h2>Applications by course</h2></div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={d.byCourse} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={190} tick={{ fontSize: 11 }} />
              <Tooltip /><Bar dataKey="applications" name="Applications" fill="#7fb0ff" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>
      <section className="card table-card">
        <div className="card-head pad"><h2>Scholarship performance</h2></div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>Scholarship</th><th>Category</th><th>Award</th><th>Applications</th><th>Approved</th><th>Amount awarded</th></tr></thead>
            <tbody>{d.topScholarships.map((r) => <tr key={r.name}><td><b>{r.name}</b></td><td>{r.category}</td><td>{inr(r.amount)}</td><td>{r.applications}</td><td>{r.approved || 0}</td><td>{inr(r.awarded)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="card table-card">
        <div className="card-head pad"><h2>Funds awarded by category</h2></div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>Category</th><th>Applications</th><th>Approved</th><th>Amount awarded</th></tr></thead>
            <tbody>{d.byCategory.map((r) => <tr key={r.name}><td><b>{r.name}</b></td><td>{r.applications}</td><td>{r.approved || 0}</td><td>{inr(r.awarded)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="card">
        <div className="card-head"><h2>Document verification</h2></div>
        <div className="pill-row">{d.documents.map((x) => <span key={x.name} className={`badge badge-doc-${x.name.toLowerCase()}`}>{x.name}: {x.value}</span>)}</div>
      </section>
    </>
  );
}
