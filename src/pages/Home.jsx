import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Search, UserPlus, Compass, ListChecks, Send, Radar, ChevronDown, Clock, GraduationCap, Users, FileText, Award } from 'lucide-react';
import api from '../api';
import { inr, fmtDate } from '../constants';
import { Loading } from '../components/ui';
import { useCollege } from '../useCollege';

const STEPS = [
  [UserPlus, 'Register your account', 'Sign up with your student ID and college details.'],
  [Compass, 'Explore scholarships', 'Search and filter by category, amount and deadline.'],
  [ListChecks, 'Check eligibility', 'See the minimum score and income limit before you apply.'],
  [Send, 'Apply online', 'Fill one form and upload your documents securely.'],
  [Radar, 'Track your application', 'Follow every status change and read admin remarks.'],
];
const FAQ = [
  ['Who can apply for scholarships?', 'Any student currently enrolled at the college can register. Each scholarship lists its own minimum academic score and family income limit, and the system checks both before accepting your application.'],
  ['Which documents do I need?', 'Most scholarships ask for your college ID, latest marksheet, identity proof (such as Aadhaar) and an income certificate. Each scholarship page lists exactly what is required. Files must be PDF, JPG or PNG and up to 5 MB.'],
  ['Can I apply to the same scholarship twice?', 'No. Each student can submit one application per scholarship. You can apply to as many different scholarships as you qualify for.'],
  ['How will I know the result?', 'Your dashboard shows the live status (Pending, Under Review, Approved or Rejected), and you receive a notification every time the status changes or an administrator adds remarks.'],
  ['Can I change my documents after applying?', 'Yes, while your application is Pending or Under Review you can replace a document from the Upload Documents page. Once a final decision is made, documents are locked.'],
];

export default function Home() {
  const nav = useNavigate();
  const college = useCollege();
  const { hash } = useLocation();
  const [q, setQ] = useState('');
  const [featured, setFeatured] = useState(null);
  const [closing, setClosing] = useState(null);
  const [cats, setCats] = useState([]);
  const [stats, setStats] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    api.get('/scholarships', { params: { openOnly: 1, sort: 'amount_desc', limit: 3 } }).then((r) => setFeatured(r.data)).catch(() => setFeatured([]));
    api.get('/scholarships', { params: { openOnly: 1, sort: 'deadline', limit: 4 } }).then((r) => setClosing(r.data)).catch(() => setClosing([]));
    api.get('/scholarships/categories').then((r) => setCats(r.data)).catch(() => {});
    api.get('/scholarships/stats').then((r) => setStats(r.data)).catch(() => {});
  }, []);
  useEffect(() => { if (hash === '#faq') setTimeout(() => document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' }), 100); }, [hash]);

  const go = (e) => { e.preventDefault(); nav(`/scholarships${q ? `?q=${encodeURIComponent(q)}` : ''}`); };
  const statItems = stats && [
    [GraduationCap, stats.scholarships, 'Scholarships listed'], [Users, stats.students, 'Registered students'],
    [FileText, stats.applications, 'Applications received'], [Award, stats.awarded, 'Scholarships awarded'],
  ];

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            {college && <span className="hero-chip">{college} · Scholarship Portal</span>}
            <h1>Your Education Deserves Every Opportunity.</h1>
            <p className="hero-lead">Every scholarship offered by {college || 'your college'} in one portal. Find the ones you qualify for, apply with your documents in one place, and see exactly where your application stands with the scholarship office.</p>
            <form className="hero-search" onSubmit={go}>
              <Search size={20} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by scholarship name" aria-label="Search scholarships" />
              <button className="btn btn-light" type="submit">Search Scholarships</button>
            </form>
            <blockquote className="hero-quote">
              “Education is the most powerful weapon which you can use to change the world.”
              <cite>Nelson Mandela</cite>
            </blockquote>
            <div className="hero-links"><Link to="/register">Create a free account</Link><Link to="/login">I already have an account</Link></div>
          </div>
          <aside className="closing-panel" aria-label="Closing soon">
            <h2><Clock size={18} /> Closing soon</h2>
            {!closing && <Loading />}
            {closing?.length === 0 && <p className="muted-light">No open scholarships right now.</p>}
            {closing?.map((s) => (
              <Link key={s.id} to={`/scholarships?q=${encodeURIComponent(s.name)}`} className="closing-row">
                <div><b>{s.name}</b><small>{s.category} · {inr(s.amount)}</small></div>
                <span className={s.days_left <= 7 ? 'days urgent' : 'days'}><strong>{s.days_left}</strong> days</span>
              </Link>
            ))}
          </aside>
        </div>
      </section>

      <section className="section container">
        <div className="section-head"><h2>Featured scholarships</h2><Link to="/scholarships" className="link-more">View all scholarships</Link></div>
        {!featured && <Loading />}
        <div className="feature-grid">
          {featured?.map((s) => (
            <Link key={s.id} to={`/scholarships?q=${encodeURIComponent(s.name)}`} className="feature-card">
              <span className="chip">{s.category}</span>
              <h3>{s.name}</h3>
              <p>{s.description}</p>
              <div className="feature-foot"><strong>{inr(s.amount)}</strong><small>Deadline {fmtDate(s.deadline)}</small></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <div className="section-head"><h2>Browse by category</h2></div>
          <div className="cat-grid">
            {cats.map((c) => (
              <Link key={c.id} to={`/scholarships?category=${c.id}`} className="cat-card">
                <b>{c.name}</b><span>{c.description}</span><small>{c.scholarship_count} scholarship{c.scholarship_count === 1 ? '' : 's'}</small>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="section-head"><h2>How it works</h2></div>
        <ol className="steps">
          {STEPS.map(([Icon, t, d], i) => (
            <li key={t}><span className="step-no">{i + 1}</span><Icon size={22} /><h3>{t}</h3><p>{d}</p></li>
          ))}
        </ol>
      </section>

      <section className="stats-band">
        <div className="container stats-grid">
          {!stats && <Loading label="Loading statistics…" />}
          {statItems?.map(([Icon, v, l]) => <div key={l}><Icon size={22} /><strong>{v.toLocaleString('en-IN')}</strong><span>{l}</span></div>)}
        </div>
      </section>

      <section className="section container narrow" id="faq">
        <div className="section-head"><h2>Frequently asked questions</h2></div>
        {FAQ.map(([qn, a], i) => (
          <div key={qn} className={`faq ${openFaq === i ? 'open' : ''}`}>
            <button onClick={() => setOpenFaq(openFaq === i ? -1 : i)} aria-expanded={openFaq === i}>{qn}<ChevronDown size={18} /></button>
            {openFaq === i && <p>{a}</p>}
          </div>
        ))}
      </section>
    </>
  );
}
