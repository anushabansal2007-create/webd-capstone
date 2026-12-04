import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Search, FileText, UploadCloud, Bell, UserCircle, LogOut, Trophy, GraduationCap, Users, ClipboardList, ShieldCheck, BarChart3, Menu, X } from 'lucide-react';
import { useAuth } from '../AuthContext';
import api from '../api';
import Logo from './Logo';

const MENUS = {
  student: [
    ['/student', 'Dashboard', LayoutDashboard, true],
    ['/student/scholarships', 'Browse Scholarships', Search],
    ['/student/applications', 'My Applications', FileText],
    ['/student/results', 'My Results', Trophy],
    ['/student/documents', 'Upload Documents', UploadCloud],
    ['/student/notifications', 'Notifications', Bell],
    ['/student/profile', 'My Profile', UserCircle],
  ],
  admin: [
    ['/admin', 'Dashboard', LayoutDashboard, true],
    ['/admin/scholarships', 'Manage Scholarships', GraduationCap],
    ['/admin/students', 'Manage Students', Users],
    ['/admin/applications', 'Manage Applications', ClipboardList],
    ['/admin/documents', 'Verify Documents', ShieldCheck],
    ['/admin/reports', 'Reports and Analytics', BarChart3],
  ],
};

export default function DashboardLayout({ role }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  // Refresh the unread badge whenever the student moves between pages.
  useEffect(() => {
    setOpen(false);
    if (role === 'student') api.get('/notifications/unread-count').then((r) => setUnread(r.data.count)).catch(() => {});
  }, [loc.pathname, role]);

  const doLogout = () => { logout(); nav(role === 'admin' ? '/admin/login' : '/login'); };
  const initials = (user?.name || 'U').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-top">
          <Logo to={role === 'admin' ? '/admin' : '/student'} />
          <span className="role-chip">{role === 'admin' ? 'Administrator' : 'Student'}</span>
        </div>
        <nav>
          {MENUS[role].map(([to, label, Icon, end]) => (
            <NavLink key={to} to={to} end={end} className="side-link">
              <Icon size={18} /> <span>{label}</span>
              {to.endsWith('notifications') && unread > 0 && <b className="side-badge">{unread}</b>}
            </NavLink>
          ))}
        </nav>
        <button className="side-link side-logout" onClick={doLogout}><LogOut size={18} /> <span>Logout</span></button>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div className="app-main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(!open)} aria-label="Toggle navigation">{open ? <X /> : <Menu />}</button>
          <div className="topbar-right">
            {role === 'student' && (
              <button className="icon-btn bell" onClick={() => nav('/student/notifications')} aria-label="Notifications">
                <Bell size={19} />{unread > 0 && <i />}
              </button>
            )}
            <div className="user-chip"><span className="avatar">{initials}</span><div><b>{user?.name}</b><small>{user?.email}</small></div></div>
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
