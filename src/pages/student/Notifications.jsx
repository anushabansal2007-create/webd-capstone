import { useEffect, useState } from 'react';
import { Bell, CheckCheck, Send, Search, ThumbsUp, ThumbsDown, MessageSquare, FileWarning } from 'lucide-react';
import api, { errMsg } from '../../api';
import { fmtDateTime } from '../../constants';
import { Alert, Empty, Loading, PageHeader } from '../../components/ui';

const ICONS = { submitted: Send, under_review: Search, approved: ThumbsUp, rejected: ThumbsDown, remarks: MessageSquare, document: FileWarning };

export default function Notifications() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const load = () => api.get('/notifications').then((r) => setRows(r.data)).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const read = async (n) => { if (n.is_read) return; try { await api.patch(`/notifications/${n.id}/read`); setRows(rows.map((x) => (x.id === n.id ? { ...x, is_read: true } : x))); } catch (e) { setError(errMsg(e)); } };
  const readAll = async () => { try { await api.patch('/notifications/read-all'); setRows(rows.map((x) => ({ ...x, is_read: true }))); } catch (e) { setError(errMsg(e)); } };
  const unread = rows?.filter((r) => !r.is_read).length || 0;

  return (
    <>
      <PageHeader title="Notifications" subtitle={unread ? `${unread} unread` : 'You are all caught up'}
        actions={unread > 0 && <button className="btn btn-outline" onClick={readAll}><CheckCheck size={16} /> Mark all as read</button>} />
      <Alert>{error}</Alert>
      {!rows && !error && <Loading />}
      {rows?.length === 0 && <Empty title="No notifications yet" text="You will be notified when you submit an application and when its status changes." />}
      <ul className="notif-list">
        {rows?.map((n) => {
          const Icon = ICONS[n.type] || Bell;
          return (
            <li key={n.id} className={`notif notif-${n.type} ${n.is_read ? '' : 'unread'}`} onClick={() => read(n)}>
              <span className="notif-icon"><Icon size={18} /></span>
              <div><p>{n.message}</p><small>{fmtDateTime(n.created_at)}</small></div>
              {!n.is_read && <i className="dot" aria-label="Unread" />}
            </li>
          );
        })}
      </ul>
    </>
  );
}
