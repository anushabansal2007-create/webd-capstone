const Application = require('../models/Application');
const Scholarship = require('../models/Scholarship');
const Category = require('../models/Category');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { HttpError, asyncHandler, removeFile, rx, ymd } = require('../utils/helpers');

const sumIf = (field, value) => ({ $sum: { $cond: [{ $eq: [field, value] }, 1, 0] } });

exports.stats = asyncHandler(async (req, res) => {
  const now = new Date();
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));

  const [students, scholarships, applications, byStatusRows, docRows, categories, perCategory, monthly, recent, pendingQueue, pendingScholarships] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    Scholarship.countDocuments(),
    Application.countDocuments(),
    Application.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Application.aggregate([{ $unwind: '$documents' }, { $match: { 'documents.verificationStatus': 'Pending' } }, { $count: 'n' }]),
    Category.find().sort({ name: 1 }),
    Scholarship.aggregate([{ $group: { _id: '$category', n: { $sum: 1 } } }]),
    Application.aggregate([
      { $match: { submittedAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$submittedAt' } }, total: { $sum: 1 }, approved: sumIf('$status', 'Approved'), rejected: sumIf('$status', 'Rejected') } },
      { $sort: { _id: 1 } },
    ]),
    Application.find().sort({ submittedAt: -1 }).limit(6).populate('student', 'fullName').populate('scholarship', 'name'),
    Application.find({ status: 'Pending' }).sort({ submittedAt: 1 }).limit(6).populate('student', 'fullName studentId').populate('scholarship', 'name amount'),
    Application.aggregate([
      { $match: { status: { $in: ['Pending', 'Under Review'] } } },
      { $group: { _id: '$scholarship', pending: sumIf('$status', 'Pending'), under_review: sumIf('$status', 'Under Review') } },
      { $lookup: { from: 'scholarships', localField: '_id', foreignField: '_id', as: 's' } },
      { $unwind: '$s' },
      { $sort: { pending: -1, 's.deadline': 1 } },
      { $limit: 6 },
    ]),
  ]);

  const by = Object.fromEntries(byStatusRows.map((r) => [r._id, r.n]));
  const catCounts = new Map(perCategory.map((r) => [String(r._id), r.n]));
  const totals = {
    students, scholarships, applications,
    pending: by['Pending'] || 0, under_review: by['Under Review'] || 0, approved: by['Approved'] || 0, rejected: by['Rejected'] || 0,
    docs_pending: docRows[0]?.n || 0,
  };

  res.json({
    totals,
    pendingQueue: pendingQueue.map((a) => ({
      id: String(a._id), app_code: a.appCode, submitted_at: a.submittedAt, full_name: a.student?.fullName,
      student_id: a.student?.studentId, scholarship_name: a.scholarship?.name, amount: a.scholarship?.amount,
    })),
    pendingScholarships: pendingScholarships.map((r) => ({ id: String(r._id), name: r.s.name, deadline: ymd(r.s.deadline), pending: r.pending, under_review: r.under_review })),
    byStatus: [
      { name: 'Pending', value: totals.pending }, { name: 'Under Review', value: totals.under_review },
      { name: 'Approved', value: totals.approved }, { name: 'Rejected', value: totals.rejected },
    ],
    byCategory: categories.map((c) => ({ name: c.name, value: catCounts.get(String(c._id)) || 0 })),
    monthly: monthly.map((m) => ({ month: m._id, total: m.total, approved: m.approved, rejected: m.rejected })),
    recent: recent.map((a) => ({
      id: String(a._id), app_code: a.appCode, status: a.status, submitted_at: a.submittedAt,
      full_name: a.student?.fullName, scholarship_name: a.scholarship?.name,
    })),
  });
});

exports.students = asyncHandler(async (req, res) => {
  const { q } = req.query;
  const filter = { role: 'student' };
  if (q) filter.$or = [{ fullName: rx(q) }, { studentId: rx(q) }, { email: rx(q) }, { collegeName: rx(q) }];
  const rows = await User.find(filter).sort({ createdAt: -1 }).limit(500);
  const counts = await Application.aggregate([
    { $match: { student: { $in: rows.map((r) => r._id) } } },
    { $group: { _id: '$student', applications: { $sum: 1 }, approved: sumIf('$status', 'Approved') } },
  ]);
  const byStudent = new Map(counts.map((c) => [String(c._id), c]));
  res.json(rows.map((u) => ({
    id: String(u._id), student_id: u.studentId, full_name: u.fullName, email: u.email, college_name: u.collegeName, course: u.course,
    year_of_study: u.yearOfStudy, mobile: u.mobile, academic_percentage: u.academicPercentage, annual_family_income: u.annualFamilyIncome,
    created_at: u.createdAt,
    applications: byStudent.get(String(u._id))?.applications || 0, approved: byStudent.get(String(u._id))?.approved || 0,
  })));
});

exports.deleteStudent = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: 'student' });
  if (!user) throw new HttpError(404, 'Student not found');
  // MongoDB has no ON DELETE CASCADE, so remove the student's related data explicitly.
  const apps = await Application.find({ student: user._id }).select('documents.storedName');
  const files = apps.flatMap((a) => a.documents.map((d) => d.storedName));
  await Application.deleteMany({ student: user._id });
  await Notification.deleteMany({ user: user._id });
  await user.deleteOne();
  files.forEach(removeFile);
  res.json({ message: 'Student and related records deleted' });
});

exports.reports = asyncHandler(async (req, res) => {
  const [perScholarship, byCourse, documents] = await Promise.all([
    // Start from scholarships so that scholarships with zero applications still appear (a LEFT JOIN).
    Scholarship.aggregate([
      { $lookup: { from: 'applications', localField: '_id', foreignField: 'scholarship', as: 'apps' } },
      { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'cat' } },
      { $unwind: '$cat' },
      { $project: {
        name: 1, amount: 1, category: '$cat.name',
        applications: { $size: '$apps' },
        approved: { $size: { $filter: { input: '$apps', as: 'a', cond: { $eq: ['$$a.status', 'Approved'] } } } },
      } },
      { $addFields: { awarded: { $multiply: ['$approved', '$amount'] } } },
    ]),
    Application.aggregate([
      { $lookup: { from: 'users', localField: 'student', foreignField: '_id', as: 'st' } },
      { $unwind: '$st' },
      { $group: { _id: '$st.course', applications: { $sum: 1 }, approved: sumIf('$status', 'Approved') } },
      { $sort: { applications: -1 } },
      { $limit: 8 },
    ]),
    Application.aggregate([
      { $unwind: '$documents' },
      { $group: { _id: '$documents.verificationStatus', value: { $sum: 1 } } },
    ]),
  ]);

  const total = perScholarship.reduce((n, s) => n + s.applications, 0);
  const approved = perScholarship.reduce((n, s) => n + s.approved, 0);
  const amountAwarded = perScholarship.reduce((n, s) => n + s.awarded, 0);
  const rejected = await Application.countDocuments({ status: 'Rejected' });

  const topScholarships = [...perScholarship]
    .sort((a, b) => b.applications - a.applications || a.name.localeCompare(b.name))
    .slice(0, 10)
    .map((s) => ({ name: s.name, category: s.category, amount: s.amount, applications: s.applications, approved: s.approved, awarded: s.awarded }));

  const cats = new Map();
  (await Category.find()).forEach((c) => cats.set(c.name, { name: c.name, applications: 0, approved: 0, awarded: 0 }));
  perScholarship.forEach((s) => {
    const c = cats.get(s.category);
    c.applications += s.applications; c.approved += s.approved; c.awarded += s.awarded;
  });

  res.json({
    summary: { total, approved, rejected, amountAwarded, approvalRate: total ? Math.round((approved / total) * 100) : 0 },
    topScholarships,
    byCategory: [...cats.values()].sort((a, b) => b.applications - a.applications),
    byCourse: byCourse.map((c) => ({ name: c._id, applications: c.applications, approved: c.approved })),
    documents: documents.map((d) => ({ name: d._id, value: d.value })),
  });
});
