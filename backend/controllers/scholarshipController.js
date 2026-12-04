const Scholarship = require('../models/Scholarship');
const Category = require('../models/Category');
const Application = require('../models/Application');
const User = require('../models/User');
const { applicationCounts, shapeScholarship } = require('../utils/serializers');
const { DOC_TYPES, HttpError, asyncHandler, isDate, isId, str, num, rx, fail, toDate, today } = require('../utils/helpers');

// Adds `eligible` and `has_applied` for a logged-in student.
async function decorateForStudent(user, rows) {
  if (user?.role !== 'student') return rows;
  const st = await User.findOne({ _id: user.id, role: 'student' }).select('academicPercentage annualFamilyIncome');
  if (!st) return rows;
  const apps = await Application.find({ student: st._id }).select('scholarship');
  const applied = new Set(apps.map((a) => String(a.scholarship)));
  const known = st.academicPercentage != null && st.annualFamilyIncome != null;
  return rows.map((r) => ({
    ...r,
    has_applied: applied.has(r.id),
    eligible: known ? st.academicPercentage >= r.min_percentage && st.annualFamilyIncome <= r.max_family_income : null,
  }));
}

const SORTS = { amount_desc: { amount: -1 }, amount_asc: { amount: 1 }, newest: { createdAt: -1 }, deadline: { deadline: 1 } };

exports.list = asyncHandler(async (req, res) => {
  const q = req.query;
  const filter = {};
  const isAdminAll = req.user?.role === 'admin' && q.all === '1';
  if (!isAdminAll) filter.isActive = true;
  if (q.q) filter.$or = [{ name: rx(q.q) }, { description: rx(q.q) }];
  if (q.category && isId(q.category)) filter.category = q.category;
  const amount = {};
  if (q.minAmount && !isNaN(q.minAmount)) amount.$gte = Number(q.minAmount);
  if (q.maxAmount && !isNaN(q.maxAmount)) amount.$lte = Number(q.maxAmount);
  if (Object.keys(amount).length) filter.amount = amount;
  if (q.percentage && !isNaN(q.percentage)) filter.minPercentage = { $lte: Number(q.percentage) };
  const deadline = {};
  if (q.deadlineBefore && isDate(q.deadlineBefore)) deadline.$lte = toDate(q.deadlineBefore);
  if (q.openOnly === '1') {
    filter.isActive = true;
    filter.startDate = { $lte: today() };
    deadline.$gte = today();
  }
  if (Object.keys(deadline).length) filter.deadline = deadline;

  let query = Scholarship.find(filter).populate('category', 'name').sort(SORTS[q.sort] || SORTS.deadline);
  if (q.limit && !isNaN(q.limit)) query = query.limit(Math.min(Number(q.limit), 100));
  const rows = await query;
  const counts = await applicationCounts(rows.map((r) => r._id));
  res.json(await decorateForStudent(req.user, rows.map((r) => shapeScholarship(r, counts))));
});

exports.getOne = asyncHandler(async (req, res) => {
  const s = await Scholarship.findById(req.params.id).populate('category', 'name');
  if (!s || (!s.isActive && req.user?.role !== 'admin')) throw new HttpError(404, 'Scholarship not found');
  const counts = await applicationCounts([s._id]);
  const [one] = await decorateForStudent(req.user, [shapeScholarship(s, counts)]);
  res.json(one);
});

exports.categories = asyncHandler(async (req, res) => {
  const cats = await Category.find().sort({ name: 1 });
  const rows = await Scholarship.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$category', n: { $sum: 1 } } },
  ]);
  const counts = new Map(rows.map((r) => [String(r._id), r.n]));
  res.json(cats.map((c) => ({ id: String(c._id), name: c.name, description: c.description, scholarship_count: counts.get(String(c._id)) || 0 })));
});

exports.publicStats = asyncHandler(async (req, res) => {
  const [scholarships, students, applications, awarded] = await Promise.all([
    Scholarship.countDocuments({ isActive: true }),
    User.countDocuments({ role: 'student' }),
    Application.countDocuments(),
    Application.countDocuments({ status: 'Approved' }),
  ]);
  res.json({ scholarships, students, applications, awarded });
});

async function validate(b) {
  const d = {
    name: str(b.name), description: str(b.description), categoryId: str(b.categoryId), amount: num(b.amount),
    eligibilityCriteria: str(b.eligibilityCriteria), minPercentage: num(b.minPercentage), maxFamilyIncome: num(b.maxFamilyIncome),
    startDate: str(b.startDate), deadline: str(b.deadline), isActive: b.isActive === undefined ? true : !!b.isActive,
    docs: Array.isArray(b.requiredDocuments) ? [...new Set(b.requiredDocuments)] : [],
  };
  const e = {};
  if (d.name.length < 3) e.name = 'Enter a scholarship name';
  if (d.description.length < 10) e.description = 'Add a short description (10+ characters)';
  if (!isId(d.categoryId)) e.categoryId = 'Choose a category';
  else if (!(await Category.exists({ _id: d.categoryId }))) e.categoryId = 'Choose a valid category';
  if (!(d.amount > 0)) e.amount = 'Amount must be greater than 0';
  if (d.eligibilityCriteria.length < 5) e.eligibilityCriteria = 'Describe the eligibility criteria';
  if (!(d.minPercentage >= 0 && d.minPercentage <= 100)) e.minPercentage = 'Enter a percentage between 0 and 100';
  if (!(d.maxFamilyIncome > 0)) e.maxFamilyIncome = 'Maximum income must be greater than 0';
  if (!isDate(d.startDate)) e.startDate = 'Choose a start date';
  if (!isDate(d.deadline)) e.deadline = 'Choose a deadline';
  else if (isDate(d.startDate) && d.deadline < d.startDate) e.deadline = 'Deadline cannot be before the start date';
  if (!d.docs.length) e.requiredDocuments = 'Select at least one required document';
  else if (d.docs.some((t) => !DOC_TYPES.includes(t))) e.requiredDocuments = 'Invalid document type';
  fail(e);
  return {
    name: d.name, description: d.description, category: d.categoryId, amount: d.amount,
    eligibilityCriteria: d.eligibilityCriteria, minPercentage: d.minPercentage, maxFamilyIncome: d.maxFamilyIncome,
    startDate: toDate(d.startDate), deadline: toDate(d.deadline), isActive: d.isActive, requiredDocuments: d.docs,
  };
}

exports.create = asyncHandler(async (req, res) => {
  const s = await Scholarship.create(await validate(req.body));
  res.status(201).json({ id: String(s._id), message: 'Scholarship created' });
});

exports.update = asyncHandler(async (req, res) => {
  const data = await validate(req.body);
  const s = await Scholarship.findById(req.params.id);
  if (!s) throw new HttpError(404, 'Scholarship not found');
  s.set(data);
  await s.save();   // runs the schema validators (e.g. deadline >= startDate)
  res.json({ message: 'Scholarship updated' });
});

exports.remove = asyncHandler(async (req, res) => {
  // Same rule as the old ON DELETE RESTRICT: a scholarship that has applications cannot be deleted.
  if (await Application.exists({ scholarship: req.params.id })) {
    throw new HttpError(409, 'This record is in use and cannot be deleted. Deactivate it instead.');
  }
  const s = await Scholarship.findByIdAndDelete(req.params.id);
  if (!s) throw new HttpError(404, 'Scholarship not found');
  res.json({ message: 'Scholarship deleted' });
});

exports.toggle = asyncHandler(async (req, res) => {
  const s = await Scholarship.findById(req.params.id);
  if (!s) throw new HttpError(404, 'Scholarship not found');
  s.isActive = !s.isActive;
  await s.save();
  res.json({ is_active: s.isActive, message: s.isActive ? 'Scholarship activated' : 'Scholarship deactivated' });
});
