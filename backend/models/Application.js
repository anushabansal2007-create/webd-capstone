const mongoose = require('mongoose');
const { DOC_TYPES, STATUSES } = require('../utils/helpers');

const { Schema } = mongoose;

// Uploaded documents and the status history only make sense inside one application,
// so they are EMBEDDED sub-documents (read together, written together, no joins).
const documentSchema = new Schema({
  docType: { type: String, enum: DOC_TYPES, required: true },
  originalName: { type: String, required: true, maxlength: 255 },
  storedName: { type: String, required: true },
  mimeType: { type: String, required: true },
  fileSize: { type: Number, required: true, min: 1 },
  verificationStatus: { type: String, enum: ['Pending', 'Verified', 'Rejected'], default: 'Pending' },
  verifiedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  verifiedAt: { type: Date, default: null },
  verifierRemarks: { type: String, maxlength: 500, default: null },
  uploadedAt: { type: Date, default: Date.now },
});

const historySchema = new Schema({
  oldStatus: { type: String, enum: [...STATUSES, null], default: null },
  newStatus: { type: String, enum: STATUSES, required: true },
  changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  changedByRole: { type: String, enum: ['student', 'admin'] },
  remarks: { type: String, maxlength: 500, default: null },
  changedAt: { type: Date, default: Date.now },
});

const applicationSchema = new Schema({
  appCode: { type: String, required: true, unique: true },                       // public ID e.g. SE202600012
  student: { type: Schema.Types.ObjectId, ref: 'User', required: true },          // references
  scholarship: { type: Schema.Types.ObjectId, ref: 'Scholarship', required: true },
  currentPercentage: { type: Number, required: true, min: 0, max: 100 },
  annualIncome: { type: Number, required: true, min: 0 },
  previousRecords: { type: String, default: null },
  reason: { type: String, required: true },
  status: { type: String, enum: STATUSES, default: 'Pending' },
  adminRemarks: { type: String, maxlength: 500, default: null },
  submittedAt: { type: Date, default: Date.now },
  documents: [documentSchema],
  history: [historySchema],
}, { timestamps: { createdAt: false, updatedAt: true } });

// A student can apply to a scholarship only once (replaces the SQL composite UNIQUE key).
applicationSchema.index({ student: 1, scholarship: 1 }, { unique: true });
applicationSchema.index({ status: 1 });
applicationSchema.index({ scholarship: 1 });
applicationSchema.index({ submittedAt: -1 });
applicationSchema.index({ 'documents._id': 1 });

module.exports = mongoose.model('Application', applicationSchema);
