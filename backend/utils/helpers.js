const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const DOC_TYPES = ['college_id', 'income_certificate', 'marksheet', 'identity_proof', 'caste_certificate'];
const STATUSES = ['Pending', 'Under Review', 'Approved', 'Rejected'];

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Delete an uploaded file (never the bundled sample document).
const removeFile = (name) => {
  if (!name || name === 'sample-document.pdf') return;
  fs.unlink(path.join(UPLOAD_DIR, name), () => {});
};

const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 150;
const isMobile = (v) => typeof v === 'string' && /^[0-9]{10,15}$/.test(v);
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));
const isId = (v) => typeof v === 'string' && mongoose.isValidObjectId(v) && /^[0-9a-fA-F]{24}$/.test(v);
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const num = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rx = (s) => new RegExp(escapeRegex(s), 'i');   // safe, case-insensitive "contains" search

// ---- dates -------------------------------------------------------------------------------
// Scholarship start date / deadline are stored as Date values at UTC midnight and sent to the
// client as plain "YYYY-MM-DD" strings.
const ymd = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);
const toDate = (s) => new Date(`${s}T00:00:00.000Z`);
const today = () => toDate(new Date().toISOString().slice(0, 10));
const daysLeft = (deadline) => Math.round((new Date(deadline) - today()) / 86400000);

const passwordProblem = (p) => {
  if (typeof p !== 'string' || p.length < 8) return 'Password must be at least 8 characters';
  if (!/[a-z]/.test(p) || !/[A-Z]/.test(p) || !/[0-9]/.test(p)) return 'Use upper-case, lower-case and a number';
  return null;
};

const fail = (errors, message = 'Please correct the highlighted fields') => {
  if (Object.keys(errors).length) throw new HttpError(422, message, errors);
};

module.exports = {
  UPLOAD_DIR, DOC_TYPES, STATUSES, HttpError, asyncHandler, removeFile,
  isEmail, isMobile, isDate, isId, str, num, rx, escapeRegex, passwordProblem, fail,
  ymd, toDate, today, daysLeft,
};
