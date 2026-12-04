import { useEffect } from 'react';
import { X, Loader2, AlertCircle, CheckCircle2, Inbox } from 'lucide-react';

export const StatusBadge = ({ status }) => (
  <span className={`badge badge-${String(status).toLowerCase().replace(/\s+/g, '-')}`}>{status}</span>
);

export function StatCard({ icon: Icon, label, value, tone = 'blue', hint }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon tone-${tone}`}><Icon size={20} /></div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
    </div>
  );
}

export function Modal({ title, onClose, children, wide, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export const Loading = ({ label = 'Loading…' }) => (
  <div className="loading"><Loader2 className="spin" size={22} /> <span>{label}</span></div>
);

export const Alert = ({ type = 'error', children }) => children ? (
  <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>
    {type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}<div>{children}</div>
  </div>
) : null;

export const Field = ({ label, error, hint, children, className = '' }) => (
  <label className={`field ${error ? 'has-error' : ''} ${className}`}>
    <span className="field-label">{label}</span>
    {children}
    {hint && !error && <span className="field-hint">{hint}</span>}
    {error && <span className="field-error">{error}</span>}
  </label>
);

export const Empty = ({ title, text, action }) => (
  <div className="empty">
    <Inbox size={34} />
    <h3>{title}</h3>
    {text && <p>{text}</p>}
    {action}
  </div>
);

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="page-header">
    <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
    {actions && <div className="page-actions">{actions}</div>}
  </div>
);

export function ConfirmDialog({ title, message, confirmLabel = 'Confirm', danger, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel}
      footer={<>
        <button className="btn btn-outline" onClick={onCancel}>Cancel</button>
        <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>{confirmLabel}</button>
      </>}>
      <p>{message}</p>
    </Modal>
  );
}
