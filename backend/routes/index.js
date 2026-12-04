const router = require('express').Router();
const { isId, HttpError } = require('../utils/helpers');
const { authenticate, optionalAuth, requireRole, loadStudent } = require('../middleware/auth');
const { applicationUpload, singleUpload } = require('../middleware/upload');
const auth = require('../controllers/authController');
const student = require('../controllers/studentController');
const sch = require('../controllers/scholarshipController');
const app = require('../controllers/applicationController');
const doc = require('../controllers/documentController');
const notif = require('../controllers/notificationController');
const admin = require('../controllers/adminController');

const isStudent = [authenticate, requireRole('student'), loadStudent];
const isAdmin = [authenticate, requireRole('admin')];

// Any :id in a URL must be a valid MongoDB ObjectId, otherwise respond 404 right away.
router.param('id', (req, res, next, id) => (isId(id) ? next() : next(new HttpError(404, 'Record not found'))));

router.get('/college', (req, res) => res.json({ name: process.env.COLLEGE_NAME || 'ScholarEase College' }));
router.get('/health', (req, res) => res.json({ status: 'ok' }));

// Authentication
router.post('/auth/register', auth.register);
router.post('/auth/login', auth.studentLogin);
router.post('/auth/admin/login', auth.adminLogin);
router.get('/auth/me', authenticate, auth.me);

// Student profile + dashboard
router.get('/students/me', authenticate, requireRole('student'), student.getProfile);
router.put('/students/me', authenticate, requireRole('student'), student.updateProfile);
router.get('/students/me/dashboard', ...isStudent, student.dashboard);

// Scholarships (public read, admin write)
router.get('/scholarships', optionalAuth, sch.list);
router.get('/scholarships/categories', sch.categories);
router.get('/scholarships/stats', sch.publicStats);
router.get('/scholarships/:id', optionalAuth, sch.getOne);
router.post('/scholarships', ...isAdmin, sch.create);
router.put('/scholarships/:id', ...isAdmin, sch.update);
router.patch('/scholarships/:id/toggle', ...isAdmin, sch.toggle);
router.delete('/scholarships/:id', ...isAdmin, sch.remove);

// Applications
router.post('/applications', ...isStudent, applicationUpload, app.create);
router.get('/applications/mine', ...isStudent, app.mine);
router.get('/applications', ...isAdmin, app.adminList);
router.get('/applications/:id', authenticate, app.getOne);
router.patch('/applications/:id/status', ...isAdmin, app.updateStatus);
router.post('/applications/:id/documents', ...isStudent, singleUpload, app.uploadDocument);

// Documents
router.get('/documents', ...isAdmin, doc.adminList);
router.get('/documents/:id/file', authenticate, doc.file);
router.patch('/documents/:id/verify', ...isAdmin, doc.verify);

// Notifications
router.get('/notifications', authenticate, notif.list);
router.get('/notifications/unread-count', authenticate, notif.unreadCount);
router.patch('/notifications/read-all', authenticate, notif.markAllRead);
router.patch('/notifications/:id/read', authenticate, notif.markRead);

// Admin
router.get('/admin/stats', ...isAdmin, admin.stats);
router.get('/admin/students', ...isAdmin, admin.students);
router.delete('/admin/students/:id', ...isAdmin, admin.deleteStudent);
router.get('/admin/reports', ...isAdmin, admin.reports);

module.exports = router;
