const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { HttpError, asyncHandler, isEmail, isMobile, str, num, passwordProblem, fail } = require('../utils/helpers');

const sign = (user) => jwt.sign({ id: String(user._id), role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const publicUser = (u) => ({ id: String(u._id), role: u.role, email: u.email, name: u.fullName || 'Administrator' });

exports.register = asyncHandler(async (req, res) => {
  const b = req.body;
  const d = {
    fullName: str(b.fullName), studentId: str(b.studentId), email: str(b.email).toLowerCase(),
    collegeName: process.env.COLLEGE_NAME || 'ScholarEase College', course: str(b.course), mobile: str(b.mobile), yearOfStudy: num(b.yearOfStudy),
  };
  const errors = {};
  if (d.fullName.length < 3) errors.fullName = 'Enter your full name';
  if (!/^[A-Za-z0-9\-/]{3,30}$/.test(d.studentId)) errors.studentId = 'Student ID must be 3-30 letters, numbers, - or /';
  if (!isEmail(d.email)) errors.email = 'Enter a valid email address';
  const pw = passwordProblem(b.password);
  if (pw) errors.password = pw;
  if (b.password !== b.confirmPassword) errors.confirmPassword = 'Passwords do not match';
  if (!d.course) errors.course = 'Course is required';
  if (!Number.isInteger(d.yearOfStudy) || d.yearOfStudy < 1 || d.yearOfStudy > 6) errors.yearOfStudy = 'Choose a year between 1 and 6';
  if (!isMobile(d.mobile)) errors.mobile = 'Enter a 10-digit mobile number';
  fail(errors);

  const clash = await User.find({ $or: [{ email: d.email }, { studentId: d.studentId }] }).select('email studentId');
  if (clash.some((u) => u.email === d.email)) errors.email = 'This email is already registered';
  if (clash.some((u) => u.studentId === d.studentId)) errors.studentId = 'This Student ID is already registered';
  fail(errors, 'An account with these details already exists');

  const passwordHash = await bcrypt.hash(b.password, 10);
  const user = await User.create({ ...d, passwordHash, role: 'student' });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});

const login = (role) => asyncHandler(async (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const password = req.body.password;
  if (!isEmail(email) || typeof password !== 'string' || !password) throw new HttpError(422, 'Enter your email and password');
  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for "no such user" and "wrong password" so attackers cannot probe for accounts.
  if (!user || user.role !== role || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Incorrect email or password');
  }
  res.json({ token: sign(user), user: publicUser(user) });
});

exports.studentLogin = login('student');
exports.adminLogin = login('admin');

exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(401, 'Account no longer exists');
  res.json({ user: publicUser(user) });
});
