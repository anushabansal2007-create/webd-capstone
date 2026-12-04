import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, CalendarDays, Percent, Wallet, CheckCircle2, FileCheck2, Clock } from 'lucide-react';
import api, { errMsg } from '../api';
import { useAuth } from '../AuthContext';
import { DOC_LABELS, inr, fmtDate } from '../constants';
import { Alert, Empty, Loading, Modal } from './ui';

const statusClass = (s) => `badge badge-s-${s.toLowerCase()}`;

function Card({ s, onView, onApply, canApply }) {
  const closed = s.status !== 'Open';
  const label = s.has_applied ? 'Applied' : s.status === 'Open' ? 'Apply Now' : s.status;
  return (
    <article className="sch-card">
      <div className="sch-card-top">
        <span className="chip">{s.category}</span>
        <span className={statusClass(s.status)}>{s.status}</span>
      </div>
      <h3>{s.name}</h3>
      <p className="sch-desc">{s.description}</p>
      <div className="sch-amount">{inr(s.amount)}<small>award</small></div>
      <ul className="sch-meta">
        <li><Percent size={15} /> Minimum {s.min_percentage}% academic score</li>
        <li><Wallet size={15} /> Family income up to {inr(s.max_family_income)}</li>
        <li><CalendarDays size={15} /> {fmtDate(s.start_date)} to {fmtDate(s.deadline)}</li>
        {s.status === 'Open' && <li className={s.days_left <= 7 ? 'urgent' : ''}><Clock size={15} /> {s.days_left === 0 ? 'Closes today' : `${s.days_left} days left`}</li>}
      </ul>
      {s.eligible === true && s.status === 'Open' && <div className="eligible-tag"><CheckCircle2 size={15} /> You meet the criteria</div>}
      {s.eligible === false && <div className="ineligible-tag">Does not match your profile</div>}
      <div className="sch-actions">
        <button className="btn btn-outline" onClick={() => onView(s)}>View Details</button>
        <button className="btn btn-primary" disabled={closed || s.has_applied || !canApply} onClick={() => onApply(s)}>{label}</button>
      </div>
    </article>
  );
}

export default function ScholarshipBrowser({ mode = 'public' }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ q: params.get('q') || '', category: params.get('category') || '', minAmount: '', maxAmount: '', percentage: '', deadlineBefore: '', openOnly: false, sort: 'deadline' });
  const [showMore, setShowMore] = useState(false);
  const [items, setItems] = useState(null);
  const [cats, setCats] = useState([]);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState(null);

  useEffect(() => { api.get('/scholarships/categories').then((r) => setCats(r.data)).catch(() => {}); }, []);

  // Re-query the database (debounced) whenever a filter changes.
  useEffect(() => {
    const t = setTimeout(() => {
      const p = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '' && v !== false));
      if (p.openOnly) p.openOnly = '1';
      api.get('/scholarships', { params: p })
        .then((r) => { setItems(r.data); setError(''); })
        .catch((e) => setError(errMsg(e)));
    }, 250);
    return () => clearTimeout(t);
  }, [filters]);

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const canApply = user?.role !== 'admin';
  const apply = (s) => {
    if (!user) return nav('/login', { state: { from: `/student/apply/${s.id}` } });
    nav(`/student/apply/${s.id}`);
  };
  const reset = () => setFilters({ q: '', category: '', minAmount: '', maxAmount: '', percentage: '', deadlineBefore: '', openOnly: false, sort: 'deadline' });

  return (
    <div>
      <div className="filter-bar">
        <div className="search-input"><Search size={18} /><input placeholder="Search scholarships by name" value={filters.q} onChange={set('q')} aria-label="Search scholarships" /></div>
        <select value={filters.category} onChange={set('category')} aria-label="Category">
          <option value="">All categories</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filters.sort} onChange={set('sort')} aria-label="Sort">
          <option value="deadline">Closing soonest</option>
          <option value="amount_desc">Highest amount</option>
          <option value="amount_asc">Lowest amount</option>
          <option value="newest">Newest first</option>
        </select>
        <button className="btn btn-outline" onClick={() => setShowMore(!showMore)}><SlidersHorizontal size={16} /> More filters</button>
      </div>
      {showMore && (
        <div className="filter-more">
          <label>Min amount (₹)<input type="number" min="0" value={filters.minAmount} onChange={set('minAmount')} /></label>
          <label>Max amount (₹)<input type="number" min="0" value={filters.maxAmount} onChange={set('maxAmount')} /></label>
          <label>My academic score (%)<input type="number" min="0" max="100" value={filters.percentage} onChange={set('percentage')} placeholder="Show ones I qualify for" /></label>
          <label>Deadline before<input type="date" value={filters.deadlineBefore} onChange={set('deadlineBefore')} /></label>
          <label className="check"><input type="checkbox" checked={filters.openOnly} onChange={set('openOnly')} /> Open for applications only</label>
          <button className="btn btn-ghost" onClick={reset}>Clear filters</button>
        </div>
      )}
      <Alert>{error}</Alert>
      {!items && !error && <Loading label="Loading scholarships…" />}
      {items && !items.length && <Empty title="No scholarships match your filters" text="Try a different search or clear the filters." action={<button className="btn btn-outline" onClick={reset}>Clear filters</button>} />}
      {items && <p className="result-count">{items.length} scholarship{items.length === 1 ? '' : 's'} found</p>}
      <div className="sch-grid">
        {items?.map((s) => <Card key={s.id} s={s} onView={setDetail} onApply={apply} canApply={canApply} />)}
      </div>

      {detail && (
        <Modal title={detail.name} onClose={() => setDetail(null)} wide
          footer={<>
            <button className="btn btn-outline" onClick={() => setDetail(null)}>Close</button>
            <button className="btn btn-primary" disabled={detail.status !== 'Open' || detail.has_applied || !canApply} onClick={() => apply(detail)}>
              {detail.has_applied ? 'Already applied' : detail.status === 'Open' ? 'Apply Now' : `Applications ${detail.status.toLowerCase()}`}
            </button>
          </>}>
          <div className="detail-top">
            <span className="chip">{detail.category}</span><span className={statusClass(detail.status)}>{detail.status}</span>
            <div className="sch-amount">{inr(detail.amount)}<small>award</small></div>
          </div>
          <p>{detail.description}</p>
          <dl className="kv">
            <dt>Eligibility</dt><dd>{detail.eligibility_criteria}</dd>
            <dt>Minimum percentage</dt><dd>{detail.min_percentage}%</dd>
            <dt>Maximum family income</dt><dd>{inr(detail.max_family_income)} per year</dd>
            <dt>Applications open</dt><dd>{fmtDate(detail.start_date)}</dd>
            <dt>Deadline</dt><dd>{fmtDate(detail.deadline)}{detail.status === 'Open' && ` (${detail.days_left} days left)`}</dd>
            <dt>Applications so far</dt><dd>{detail.application_count}</dd>
          </dl>
          <h4 className="mini-title"><FileCheck2 size={16} /> Required documents</h4>
          <ul className="doc-list">{detail.required_documents.map((d) => <li key={d}>{DOC_LABELS[d]}</li>)}</ul>
          {detail.eligible === true && <Alert type="success">Your saved profile meets the criteria for this scholarship.</Alert>}
        </Modal>
      )}
    </div>
  );
}
