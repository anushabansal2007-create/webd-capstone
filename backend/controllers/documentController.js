const path = require('path');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { UPLOAD_DIR, HttpError, asyncHandler, str, rx } = require('../utils/helpers');

// Streams a stored file – only to its owner or an administrator.
exports.file = asyncHandler(async (req, res) => {
  // The positional projection `documents.$` returns only the matching embedded document.
  const app = await Application.findOne({ 'documents._id': req.params.id }, { student: 1, 'documents.$': 1 });
  const d = app?.documents?.[0];
  if (!d) throw new HttpError(404, 'Document not found');
  if (req.user.role === 'student' && String(app.student) !== req.user.id) throw new HttpError(404, 'Document not found');
  res.setHeader('Content-Type', d.mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(d.originalName)}"`);
  res.sendFile(path.join(UPLOAD_DIR, path.basename(d.storedName)), (err) => {
    if (err && !res.headersSent) res.status(404).json({ message: 'File is missing from the server' });
  });
});

const ORDER = { Pending: 0, Rejected: 1, Verified: 2 };

exports.adminList = asyncHandler(async (req, res) => {
  const { status, q } = req.query;
  const filter = {};
  const wanted = ['Pending', 'Verified', 'Rejected'].includes(status) ? status : null;
  if (wanted) filter['documents.verificationStatus'] = wanted;
  if (q) {
    const students = await User.find({ role: 'student', $or: [{ studentId: rx(q) }, { fullName: rx(q) }] }).select('_id');
    filter.$or = [{ appCode: rx(q) }, { student: { $in: students.map((s) => s._id) } }];
  }
  const apps = await Application.find(filter).populate('student', 'studentId fullName').populate('scholarship', 'name');
  const rows = apps.flatMap((a) => a.documents
    .filter((d) => !wanted || d.verificationStatus === wanted)
    .map((d) => ({
      id: String(d._id), doc_type: d.docType, original_name: d.originalName, mime_type: d.mimeType, file_size: d.fileSize,
      verification_status: d.verificationStatus, verifier_remarks: d.verifierRemarks, uploaded_at: d.uploadedAt,
      application_id: String(a._id), app_code: a.appCode, student_id: a.student?.studentId, full_name: a.student?.fullName,
      scholarship_name: a.scholarship?.name,
    })));
  rows.sort((x, y) => ORDER[x.verification_status] - ORDER[y.verification_status] || new Date(y.uploaded_at) - new Date(x.uploaded_at));
  res.json(rows.slice(0, 500));
});

exports.verify = asyncHandler(async (req, res) => {
  const status = str(req.body.status);
  const remarks = str(req.body.remarks);
  if (!['Verified', 'Rejected'].includes(status)) throw new HttpError(422, 'Choose Verified or Rejected');
  if (status === 'Rejected' && !remarks) throw new HttpError(422, 'Add a reason for rejecting this document', { remarks: 'Reason required' });
  if (remarks.length > 500) throw new HttpError(422, 'Remarks can be at most 500 characters');

  const app = await Application.findOne({ 'documents._id': req.params.id });
  const d = app?.documents.id(req.params.id);
  if (!d) throw new HttpError(404, 'Document not found');
  d.verificationStatus = status;
  d.verifiedBy = req.user.id;
  d.verifiedAt = new Date();
  d.verifierRemarks = remarks || null;
  await app.save();
  if (status === 'Rejected') {
    await Notification.create({
      user: app.student, application: app._id, type: 'document',
      message: `A document on ${app.appCode} needs attention: ${remarks}`.slice(0, 500),
    });
  }
  res.json({ message: `Document ${status.toLowerCase()}` });
});
