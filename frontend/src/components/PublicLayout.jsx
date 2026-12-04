import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, Mail, Phone, MapPin } from 'lucide-react';
import { useAuth } from '../AuthContext';
import Logo from './Logo';
import { useCollege } from '../useCollege';

const links = [['/', 'Home'], ['/scholarships', 'Scholarships']];

export default function PublicLayout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const college = useCollege();
  const dash = user?.role === 'admin' ? '/admin' : '/student';
  return (
    <div className="public">
      <header className="navbar">
        <div className="container navbar-inner">
          <Logo />
          <button className="icon-btn nav-toggle" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X /> : <Menu />}</button>
          <nav className={`nav-links ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
            {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
            <span className="nav-spacer" />
            {user ? (
              <button className="btn btn-primary" onClick={() => nav(dash)}>Go to dashboard</button>
            ) : (
              <>
                <NavLink to="/login">Login</NavLink>
                <Link to="/register" className="btn btn-primary">Register</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <Logo />
            <p>Official scholarship portal of {college || 'our college'}. Find scholarships, apply online and follow every decision.</p>
          </div>
          <div>
            <h4>Explore</h4>
            <Link to="/scholarships">Browse scholarships</Link>
            <Link to="/register">Create an account</Link>
            <Link to="/login">Student login</Link>
            <Link to="/admin/login">Administrator login</Link>
          </div>
          <div>
            <h4>Help</h4>
            <Link to="/#faq">FAQ</Link>
          </div>
          <div>
            <h4>Contact</h4>
            <span><Mail size={15} /> scholarships@college.edu</span>
            <span><Phone size={15} /> Office extension 214</span>
            <span><MapPin size={15} /> Scholarship Office, Administrative Block, {college || 'College'} Campus</span>
          </div>
        </div>
        <div className="container footer-bottom">© {new Date().getFullYear()} {college || 'College'} · Scholarship Office</div>
      </footer>
    </div>
  );
}
