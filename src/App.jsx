import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from './AuthContext';
import { Loading } from './components/ui';
import PublicLayout from './components/PublicLayout';
import DashboardLayout from './components/DashboardLayout';
import Home from './pages/Home';
import Scholarships from './pages/Scholarships';
import Results from './pages/student/Results';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminLogin from './pages/AdminLogin';
import StudentDashboard from './pages/student/StudentDashboard';
import BrowseScholarships from './pages/student/BrowseScholarships';
import Apply from './pages/student/Apply';
import MyApplications from './pages/student/MyApplications';
import UploadDocuments from './pages/student/UploadDocuments';
import Notifications from './pages/student/Notifications';
import Profile from './pages/student/Profile';
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageScholarships from './pages/admin/ManageScholarships';
import ManageStudents from './pages/admin/ManageStudents';
import ManageApplications from './pages/admin/ManageApplications';
import VerifyDocuments from './pages/admin/VerifyDocuments';
import Reports from './pages/admin/Reports';

function Protected({ role, children }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Loading label="Checking your session…" />;
  if (!user) return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} state={{ from: loc.pathname }} replace />;
  if (user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/student'} replace />;
  return children;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/scholarships" element={<Scholarships />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin/login" element={<AdminLogin />} />
        </Route>

        <Route path="/student" element={<Protected role="student"><DashboardLayout role="student" /></Protected>}>
          <Route index element={<StudentDashboard />} />
          <Route path="scholarships" element={<BrowseScholarships />} />
          <Route path="apply/:id" element={<Apply />} />
          <Route path="applications" element={<MyApplications />} />
          <Route path="results" element={<Results />} />
          <Route path="documents" element={<UploadDocuments />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        <Route path="/admin" element={<Protected role="admin"><DashboardLayout role="admin" /></Protected>}>
          <Route index element={<AdminDashboard />} />
          <Route path="scholarships" element={<ManageScholarships />} />
          <Route path="students" element={<ManageStudents />} />
          <Route path="applications" element={<ManageApplications />} />
          <Route path="documents" element={<VerifyDocuments />} />
          <Route path="reports" element={<Reports />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
