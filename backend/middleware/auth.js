const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { HttpError, asyncHandler } = require('../utils/helpers');

const tokenFrom = (req) => {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7) : null;
};

// Requires a valid JWT. Sets req.user = { id, role }.
function authenticate(req, res, next) {
  const token = tokenFrom(req);
  if (!token) return next(new HttpError(401, 'Authentication required'));
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new HttpError(401, 'Your session has expired. Please log in again.'));
  }
}

// Attaches req.user when a valid token is present, but never blocks the request.
function optionalAuth(req, res, next) {
  const token = tokenFrom(req);
  if (token) {
    try { req.user = jwt.verify(token, process.env.JWT_SECRET); } catch { /* ignore */ }
  }
  next();
}

// Role-based authorisation.
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : next(new HttpError(403, 'You do not have permission to perform this action'));

// Loads the logged-in student's document into req.student.
const loadStudent = asyncHandler(async (req, res, next) => {
  const student = await User.findOne({ _id: req.user.id, role: 'student' });
  if (!student) throw new HttpError(404, 'Student profile not found');
  req.student = student;
  next();
});

module.exports = { authenticate, optionalAuth, requireRole, loadStudent };
