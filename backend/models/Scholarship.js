const mongoose = require('mongoose');
const { DOC_TYPES } = require('../utils/helpers');

const scholarshipSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true, maxlength: 150 },
  description: { type: String, required: true, trim: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },   // reference
  amount: { type: Number, required: true, min: [1, 'Amount must be greater than 0'] },
  eligibilityCriteria: { type: String, required: true, trim: true },
  minPercentage: { type: Number, required: true, min: 0, max: 100, default: 0 },
  maxFamilyIncome: { type: Number, required: true, min: [1, 'Maximum income must be greater than 0'] },
  startDate: { type: Date, required: true },
  deadline: {
    type: Date,
    required: true,
    validate: { validator(v) { return !this.startDate || v >= this.startDate; }, message: 'Deadline cannot be before the start date' },
  },
  isActive: { type: Boolean, default: true },
  // The multi-valued "required documents" is simply an embedded array (no join table needed).
  requiredDocuments: {
    type: [{ type: String, enum: DOC_TYPES }],
    validate: { validator: (v) => v.length > 0, message: 'Select at least one required document' },
  },
  createdAt: { type: Date, default: Date.now },
});

scholarshipSchema.index({ isActive: 1, deadline: 1 });
scholarshipSchema.index({ category: 1 });
scholarshipSchema.index({ amount: 1 });

module.exports = mongoose.model('Scholarship', scholarshipSchema);
