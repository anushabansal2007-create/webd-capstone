const Application = require('../models/Application');
const Scholarship = require('../models/Scholarship');
const Notification = require('../models/Notification');
const User = require('../models/User');
const Counter = require('../models/Counter');
const { isOpenNow } = require('../utils/serializers');
const { DOC_TYPES, STATUSES, HttpError, asyncHandler, removeFile, isId, str, num, rx, fail } = require('../utils/helpers');

const DOC_LABEL = { college_id: 'College ID Card', income_certificate: 'Income Certificate', marksheet: 'Academic Marksheet', identity_proof: 'Identity Proof', caste_certificate: 'Caste Certificate' };

// ---- Student: submit a new application (multipart/form-data) -----------------------
exports.create = asyncHandler(async (req, res) => {
  const uploaded = Object.values(req.files || {}).flat();
  try {
    const b = req.body;
    const pct = num(b.currentPercentage);
    const income = num(b.annualIncome);
    const reason = str(b.reason);
    const previous = str(b.previousRecords);
    const errors = {};
    if (!isId(str(b.scholarshipId))) throw new HttpError(422, 'Choose a scholarship');
    if (!(pct >= 0 && pct <= 100)) errors.currentPercentage = 'Enter a percentage between 0 and 100';
    if (!(income >= 0)) errors.annualIncome = 'Enter your annual family income';
    if (reason.length < 20) errors.reason = 'Tell us why you are applying (at least 20 characters)';
    fail(errors);

    const sch = await Scholarship.findById(str(b.scholarshipId));
    if (!sch) throw new HttpError(404, 'Scholarship not found');
    if (!isOpenNow(sch)) throw new HttpError(400, 'Applications for this scholarship are not open');
    if (pct < sch.minPercentage) throw new HttpError(422, `Minimum ${sch.minPercentage}% is required for this scholarship`, { currentPercentage: `Minimum ${sch.minPercentage}% required` });
    if (income > sch.maxFamilyIncome) throw new HttpError(422, 'Your family income is above the limit for this scholarship', { annualIncome: `Maximum income is ${sch.maxFamilyIncome}` });

    if (await Application.exists({ student: req.student._id, scholarship: sch._id })) throw new HttpError(409, 'You have already applied for this scholarship');

    sch.requiredDocuments.forEach((t) => { if (!req.files?.[t]) errors[t] = `${DOC_LABEL[t]} is required`; });
    fail(errors, 'Please upload all required documents');

    const seq = await Counter.next('application');
    const code = `SE${new Date().getFullYear()}${String(seq).padStart(5, '0')}`;

    // One write creates the application together with its documents and first history entry.
    // (A single-document write is atomic in MongoDB, so no multi-document transaction is needed.)
    const app = await Application.create({
      appCode: code, student: req.student._id, scholarship: sch._id,
      currentPercentage: pct, annualIncome: income, previousRecords: previous || null, reason,
      documents: uploaded.map((f) => ({ docType: f.fieldname, originalName: f.originalname.slice(0, 255), storedName: f.filename, mimeType: f.mimetype, fileSize: f.size })),
      history: [{ oldStatus: null, newStatus: 'Pending', changedBy: req.user.id, changedByRole: 'student', remarks: 'Application submitted' }],
    });
    await Notification.create({
      user: req.user.id, application: app._id, type: 'submitted',
      message: `Your application ${code} for ${sch.name} was submitted successfully.`,
    });
    res.status(201).json({ id: String(app._id), applicationId: code, status: 'Pending', message: 'Application submitted successfully' });
  } catch (e) {
    uploaded.forEach((f) => removeFile(f.filename));
    throw e;
  }
});

// ---- Student: own applications ------------------------------------------------------
exports.mine = asyncHandler(async (req, res) => {
  const rows = await Application.find({ student: req.student._id }).sort({ submittedAt: -1 }).populate('scholarship', 'name amount');
  res.json(rows.map((a) => ({
    id: String(a._id), app_code: a.appCode, status: a.status, admin_remarks: a.adminRemarks, submitted_at: a.submittedAt, updated_at: a.updatedAt,
    scholarship_id: String(a.scholarship._id), scholarship_name: a.scholarship.name, amount: a.scholarship.amount,
  })));
});

// ---- Student (own) or Admin: full detail --------------------------------------------
exports.getOne = asyncHandler(async (req, res) => {
  const a = await Application.findById(req.params.id)
    .populate({ path: 'scholarship', populate: { path: 'category', select: 'name' } })
    .populate('student');
  if (!a) throw new HttpError(404, 'Application not found');
  // Students can only ever see their own applications.
  if (req.user.role === 'student' && String(a.student._id) !== req.user.id) throw new HttpError(404, 'Application not found');
  const st = a.student;
  res.json({
    id: String(a._id), app_code: a.appCode, student_pk: String(st._id), scholarship_id: String(a.scholarship._id),
    current_percentage: a.currentPercentage, annual_income: a.annualIncome, previous_records: a.previousRecords, reason: a.reason,
    status: a.status, admin_remarks: a.adminRemarks, submitted_at: a.submittedAt, updated_at: a.updatedAt,
    scholarship_name: a.scholarship.name, amount: a.scholarship.amount, category: a.scholarship.category?.name,
    student_id: st.studentId, full_name: st.fullName, college_name: st.collegeName, course: st.course,
    year_of_study: st.yearOfStudy, mobile: st.mobile, email: st.email,
    documents: [...a.documents].sort((x, y) => x.docType.localeCompare(y.docType)).map((d) => ({
      id: String(d._id), doc_type: d.docType, original_name: d.originalName, mime_type: d.mimeType, file_size: d.fileSize,
      verification_status: d.verificationStatus, verifier_remarks: d.verifierRemarks, uploaded_at: d.uploadedAt,
    })),
    history: [...a.history].sort((x, y) => x.changedAt - y.changedAt).map((h) => ({
      id: String(h._id), old_status: h.oldStatus, new_status: h.newStatus, remarks: h.remarks, changed_at: h.changedAt, changed_by_role: h.changedByRole,
    })),
    required_documents: [...a.scholarship.requiredDocuments],
  });
});

// ---- Admin: list / search / filter --------------------------------------------------
exports.adminList = asyncHandler(async (req, res) => {
  const { q, status, scholarshipId } = req.query;
  const filter = {};
  if (q) {
    // Search by application code OR by the student's name / student ID.
    const students = await User.find({ role: 'student', $or: [{ studentId: rx(q) }, { fullName: rx(q) }] }).select('_id');
    filter.$or = [{ appCode: rx(q) }, { student: { $in: students.map((s) => s._id) } }];
  }
  if (status && STATUSES.includes(status)) filter.status = status;
  if (scholarshipId && isId(scholarshipId)) filter.scholarship = scholarshipId;
  const rows = await Application.find(filter).sort({ submittedAt: -1 }).limit(500)
    .populate('student', 'studentId fullName collegeName').populate('scholarship', 'name amount');
  res.json(rows.map((a) => ({
    id: String(a._id), app_code: a.appCode, status: a.status, submitted_at: a.submittedAt, admin_remarks: a.adminRemarks,
    student_id: a.student?.studentId, full_name: a.student?.fullName, college_name: a.student?.collegeName,
    scholarship_id: String(a.scholarship._id), scholarship_name: a.scholarship.name, amount: a.scholarship.amount,
    doc_count: a.documents.length, verified_count: a.documents.filter((d) => d.verificationStatus === 'Verified').length,
  })));
});

// ---- Admin: change status and/or add remarks (history + notifications) ----------------
const NOTE = {
  'Under Review': ['under_review', (c, n) => `Your application ${c} for ${n} is now under review.`],
  Approved: ['approved', (c, n) => `Congratulations! Your application ${c} for ${n} has been approved.`],
  Rejected: ['rejected', (c, n) => `Your application ${c} for ${n} was not approved. Check the remarks for details.`],
};

exports.updateStatus = asyncHandler(async (req, res) => {
  const status = req.body.status ? str(req.body.status) : null;
  const remarks = str(req.body.remarks);
  if (status && !['Under Review', 'Approved', 'Rejected'].includes(status)) throw new HttpError(422, 'Choose Under Review, Approved or Rejected');
  if (remarks.length > 500) throw new HttpError(422, 'Remarks can be at most 500 characters');
  if (status === 'Rejected' && !remarks) throw new HttpError(422, 'Add remarks explaining the rejection', { remarks: 'Remarks are required when rejecting' });

  const app = await Application.findById(req.params.id).populate('scholarship', 'name');
  if (!app) throw new HttpError(404, 'Application not found');
  const changed = status && status !== app.status;
  const remarksChanged = remarks && remarks !== app.adminRemarks;
  if (!changed && !remarksChanged) throw new HttpError(400, 'Nothing to update');

  const oldStatus = app.status;
  const newStatus = changed ? status : oldStatus;
  // The status, remarks and the new history entry are all inside ONE document -> one atomic save.
  app.status = newStatus;
  app.adminRemarks = remarks || app.adminRemarks;
  app.history.push({ oldStatus, newStatus, changedBy: req.user.id, changedByRole: 'admin', remarks: remarks || null });
  await app.save();

  const notes = [];
  if (changed) {
    const [type, msg] = NOTE[status];
    notes.push({ user: app.student, application: app._id, type, message: msg(app.appCode, app.scholarship.name) });
  }
  if (remarksChanged) {
    notes.push({ user: app.student, application: app._id, type: 'remarks', message: `Admin remarks on ${app.appCode}: ${remarks}`.slice(0, 500) });
  }
  if (notes.length) await Notification.insertMany(notes);
  res.json({ message: changed ? `Application marked ${status}` : 'Remarks saved', status: newStatus });
});

// ---- Student: upload / replace a single document on an open application ---------------
exports.uploadDocument = asyncHandler(async (req, res) => {
  const file = req.file;
  try {
    const docType = str(req.body.docType);
    if (!file) throw new HttpError(422, 'Choose a file to upload');
    if (!DOC_TYPES.includes(docType)) throw new HttpError(422, 'Choose a document type');
    const app = await Application.findOne({ _id: req.params.id, student: req.student._id });
    if (!app) throw new HttpError(404, 'Application not found');
    if (!['Pending', 'Under Review'].includes(app.status)) throw new HttpError(400, 'Documents cannot be changed after a final decision');

    const fresh = {
      docType, originalName: file.originalname.slice(0, 255), storedName: file.filename, mimeType: file.mimetype, fileSize: file.size,
      verificationStatus: 'Pending', verifiedBy: null, verifiedAt: null, verifierRemarks: null, uploadedAt: new Date(),
    };
    const old = app.documents.find((d) => d.docType === docType);
    const oldFile = old?.storedName;
    // Replace the earlier upload of the same type (and reset its verification), or add a new one.
    if (old) old.set(fresh); else app.documents.push(fresh);
    await app.save();
    if (oldFile) removeFile(oldFile);
    res.status(201).json({ message: 'Document uploaded' });
  } catch (e) {
    if (file) removeFile(file.filename);
    throw e;
  }
});
