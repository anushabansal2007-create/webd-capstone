import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Power, Search } from 'lucide-react';
import api, { errMsg, fieldErrors } from '../../api';
import { DOC_LABELS, DOC_TYPES, inr, fmtDate } from '../../constants';
import { Alert, ConfirmDialog, Empty, Field, Loading, Modal, PageHeader } from '../../components/ui';

const blank = { name: '', description: '', categoryId: '', amount: '', eligibilityCriteria: '', minPercentage: '', maxFamilyIncome: '', startDate: '', deadline: '', isActive: true, requiredDocuments: ['college_id', 'marksheet', 'identity_proof'] };

function ScholarshipForm({ initial, cats, onSaved, onCancel }) {
  const [f, setF] = useState(initial);
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggleDoc = (t) => setF({ ...f, requiredDocuments: f.requiredDocuments.includes(t) ? f.requiredDocuments.filter((x) => x !== t) : [...f.requiredDocuments, t] });

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setError(''); setErrs({});
    try {
      if (f.id) await api.put(`/scholarships/${f.id}`, f); else await api.post('/scholarships', f);
      onSaved(f.id ? 'Scholarship updated' : 'Scholarship created');
    } catch (er) { setError(errMsg(er)); setErrs(fieldErrors(er)); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={save} noValidate>
      <Alert>{error}</Alert>
      <div className="form-grid">
        <Field label="Scholarship name" error={errs.name} className="span-2"><input value={f.name} onChange={set('name')} /></Field>
        <Field label="Description" error={errs.description} className="span-2"><textarea rows={3} value={f.description} onChange={set('description')} /></Field>
        <Field label="Category" error={errs.categoryId}>
          <select value={f.categoryId} onChange={set('categoryId')}><option value="">Select category</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </Field>
        <Field label="Amount (₹)" error={errs.amount}><input type="number" min="1" value={f.amount} onChange={set('amount')} /></Field>
        <Field label="Eligibility criteria" error={errs.eligibilityCriteria} className="span-2"><textarea rows={2} value={f.eligibilityCriteria} onChange={set('eligibilityCriteria')} /></Field>
        <Field label="Minimum academic percentage" error={errs.minPercentage}><input type="number" min="0" max="100" step="0.01" value={f.minPercentage} onChange={set('minPercentage')} /></Field>
        <Field label="Maximum family income (₹)" error={errs.maxFamilyIncome}><input type="number" min="1" value={f.maxFamilyIncome} onChange={set('maxFamilyIncome')} /></Field>
        <Field label="Applications open on" error={errs.startDate}><input type="date" value={f.startDate} onChange={set('startDate')} /></Field>
        <Field label="Application deadline" error={errs.deadline}><input type="date" value={f.deadline} onChange={set('deadline')} /></Field>
      </div>
      <fieldset className={`doc-check ${errs.requiredDocuments ? 'has-error' : ''}`}>
        <legend>Required documents</legend>
        {DOC_TYPES.map((t) => <label key={t}><input type="checkbox" checked={f.requiredDocuments.includes(t)} onChange={() => toggleDoc(t)} /> {DOC_LABELS[t]}</label>)}
        {errs.requiredDocuments && <span className="field-error">{errs.requiredDocuments}</span>}
      </fieldset>
      <label className="check top-gap"><input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Active (visible to students)</label>
      <div className="modal-foot inline">
        <button type="button" className="btn btn-outline" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : f.id ? 'Save changes' : 'Create scholarship'}</button>
      </div>
    </form>
  );
}

export default function ManageScholarships() {
  const [rows, setRows] = useState(null);
  const [cats, setCats] = useState([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const load = useCallback(() => api.get('/scholarships', { params: { all: 1, sort: 'newest', q: q || undefined } }).then((r) => setRows(r.data)).catch((e) => setError(errMsg(e))), [q]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => { api.get('/scholarships/categories').then((r) => setCats(r.data)); }, []);

  const act = async (fn, okMsg) => { setError(''); setMsg(''); try { const r = await fn(); setMsg(okMsg || r?.data?.message); await load(); } catch (e) { setError(errMsg(e)); } };
  const edit = (s) => setForm({ id: s.id, name: s.name, description: s.description, categoryId: s.category_id, amount: s.amount, eligibilityCriteria: s.eligibility_criteria, minPercentage: s.min_percentage, maxFamilyIncome: s.max_family_income, startDate: s.start_date, deadline: s.deadline, isActive: s.is_active, requiredDocuments: s.required_documents });
  const del = (s) => setConfirm({ title: 'Delete scholarship', message: `Delete “${s.name}”? This cannot be undone.`, run: () => act(() => api.delete(`/scholarships/${s.id}`)) });

  return (
    <>
      <PageHeader title="Manage scholarships" subtitle="Changes appear in the student portal immediately."
        actions={<button className="btn btn-primary" onClick={() => setForm(blank)}><Plus size={16} /> Add scholarship</button>} />
      <Alert>{error}</Alert><Alert type="success">{msg}</Alert>
      <div className="filter-bar"><div className="search-input"><Search size={18} /><input placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      {!rows && !error && <Loading />}
      {rows?.length === 0 && <Empty title="No scholarships found" text="Add your first scholarship to get started." />}
      {rows?.length > 0 && (
        <div className="card table-card"><div className="table-scroll">
          <table>
            <thead><tr><th>Scholarship</th><th>Category</th><th>Amount</th><th>Min %</th><th>Max income</th><th>Deadline</th><th>Status</th><th>Apps</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td><b>{s.name}</b></td><td>{s.category}</td><td>{inr(s.amount)}</td><td>{s.min_percentage}%</td><td>{inr(s.max_family_income)}</td><td>{fmtDate(s.deadline)}</td>
                  <td><span className={`badge badge-s-${s.status.toLowerCase()}`}>{s.status}</span></td><td>{s.application_count}</td>
                  <td className="actions">
                    <button className="icon-btn" title="Edit" onClick={() => edit(s)}><Pencil size={16} /></button>
                    <button className="icon-btn" title={s.is_active ? 'Deactivate' : 'Activate'} onClick={() => act(() => api.patch(`/scholarships/${s.id}/toggle`))}><Power size={16} /></button>
                    <button className="icon-btn danger" title="Delete" onClick={() => del(s)}><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      )}
      {confirm && <ConfirmDialog title={confirm.title} message={confirm.message} confirmLabel="Delete" danger onCancel={() => setConfirm(null)} onConfirm={() => { const r = confirm.run; setConfirm(null); r(); }} />}
      {form && (
        <Modal title={form.id ? 'Edit scholarship' : 'Add scholarship'} wide onClose={() => setForm(null)}>
          <ScholarshipForm initial={form} cats={cats} onCancel={() => setForm(null)} onSaved={(m) => { setForm(null); setMsg(m); load(); }} />
        </Modal>
      )}
    </>
  );
}
