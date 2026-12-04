export const DOC_LABELS = {
  college_id: 'College ID Card',
  income_certificate: 'Income Certificate',
  marksheet: 'Academic Marksheet',
  identity_proof: 'Aadhaar / Identity Proof',
  caste_certificate: 'Caste Certificate (if applicable)',
};
export const DOC_TYPES = Object.keys(DOC_LABELS);
export const STATUSES = ['Pending', 'Under Review', 'Approved', 'Rejected'];
export const STATUS_COLORS = { Pending: '#d97706', 'Under Review': '#2563eb', Approved: '#16a34a', Rejected: '#dc2626' };

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const parse = (d) => new Date(String(d).replace(' ', 'T'));
export const fmtDate = (d) => (d ? parse(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
export const fmtDateTime = (d) => (d ? parse(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
export const fmtMonth = (m) => { const [y, mo] = m.split('-'); return new Date(y, mo - 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }); };
export const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
