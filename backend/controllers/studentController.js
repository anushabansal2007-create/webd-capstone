const Application = require('../models/Application');
const Scholarship = require('../models/Scholarship');
const User = require('../models/User');
const { HttpError, asyncHandler, isMobile, str, num, fail, ymd, today, daysLeft } = require('../utils/helpers');

exports.getProfile = asyncHandler(async (req, res) => {
  const u = await User.findOne({ _id: req.user.id, role: 'student' });
  if (!u) throw new HttpError(404, 'Profile not found');
  res.json({
    student_pk: String(u._id), student_id: u.studentId, full_name: u.fullName, college_name: u.collegeName, course: u.course,
    year_of_study: u.yearOfStudy, mobile: u.mobile, academic_percentage: u.academicPercentage,
    annual_family_income: u.annualFamilyIncome, created_at: u.createdAt, email: u.email,
  });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const b = req.body;
  const d = { fullName: str(b.fullName), course: str(b.course), mobile: str(b.mobile), year: num(b.yearOfStudy) };
  const pct = b.academicPercentage === '' || b.academicPercentage == null ? null : num(b.academicPercentage);
  const inc = b.annualFamilyIncome === '' || b.annualFamilyIncome == null ? null : num(b.annualFamilyIncome);
  const errors = {};
  if (d.fullName.length < 3) errors.fullName = 'Enter your full name';
  if (!d.course) errors.course = 'Course is required';
  if (!Number.isInteger(d.year) || d.year < 1 || d.year > 6) errors.yearOfStudy = 'Choose a year between 1 and 6';
  if (!isMobile(d.mobile)) errors.mobile = 'Enter a 10-digit mobile number';
  if (pct !== null && !(pct >= 0 && pct <= 100)) errors.academicPercentage = 'Percentage must be between 0 and 100';
  if (inc !== null && !(inc >= 0)) errors.annualFamilyIncome = 'Income cannot be negative';
  fail(errors);
  await User.updateOne(
    { _id: req.user.id, role: 'student' },
    { fullName: d.fullName, course: d.course, yearOfStudy: d.year, mobile: d.mobile, academicPercentage: pct, annualFamilyIncome: inc },
    { runValidators: true });
  res.json({ message: 'Profile updated' });
});

exports.dashboard = asyncHandler(async (req, res) => {
  const st = req.student;
  const t = today();

  // Scholarships that are open right now (active and today is between start date and deadline).
  const open = await Scholarship.find({ isActive: true, startDate: { $lte: t }, deadline: { $gte: t } })
    .populate('category', 'name').sort({ deadline: 1 });

  const mine = await Application.find({ student: st._id }).select('scholarship');
  const applied = new Set(mine.map((a) => String(a.scholarship)));

  const hasProfile = st.academicPercentage != null && st.annualFamilyIncome != null;
  const eligible = hasProfile
    ? open.filter((s) => st.academicPercentage >= s.minPercentage && st.annualFamilyIncome <= s.maxFamilyIncome).length
    : 0;

  const counts = await Application.aggregate([
    { $match: { student: st._id } },
    { $group: { _id: '$status', total: { $sum: 1 } } },
  ]);
  const by = Object.fromEntries(counts.map((c) => [c._id, c.total]));
  const submitted = counts.reduce((n, c) => n + c.total, 0);

  const recentDocs = await Application.find({ student: st._id }).sort({ submittedAt: -1 }).limit(5)
    .populate('scholarship', 'name amount');
  const recent = recentDocs.map((a) => ({
    id: String(a._id), app_code: a.appCode, status: a.status, submitted_at: a.submittedAt,
    scholarship_name: a.scholarship?.name, amount: a.scholarship?.amount,
  }));

  res.json({
    student: { name: st.fullName },
    profileComplete: hasProfile,
    stats: {
      available: open.length, eligible, submitted,
      approved: by['Approved'] || 0,
      pending: (by['Pending'] || 0) + (by['Under Review'] || 0),
      rejected: by['Rejected'] || 0,
    },
    statusBreakdown: ['Pending', 'Under Review', 'Approved', 'Rejected'].map((s) => ({ name: s, value: by[s] || 0 })),
    recent,
    closingSoon: open.filter((s) => !applied.has(String(s._id))).slice(0, 4).map((s) => ({
      id: String(s._id), name: s.name, amount: s.amount, deadline: ymd(s.deadline), min_percentage: s.minPercentage,
      max_family_income: s.maxFamilyIncome, category: s.category?.name, days_left: daysLeft(s.deadline), has_applied: false,
    })),
  });
});
