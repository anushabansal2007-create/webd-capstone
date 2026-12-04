const mongoose = require('mongoose');

// One collection for both roles. Students carry their profile fields directly on the user
// document (a 1:1 relationship is best embedded in MongoDB); the admin has only email + role.
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 150, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  passwordHash: { type: String, required: true, select: false },   // never returned unless asked for
  role: { type: String, enum: ['student', 'admin'], default: 'student' },

  // ---- student profile (absent for admins) ----
  studentId: { type: String, unique: true, sparse: true, trim: true },   // college roll / enrolment number
  fullName: { type: String, trim: true, maxlength: 100 },
  collegeName: { type: String, trim: true, maxlength: 150 },
  course: { type: String, trim: true, maxlength: 100 },
  yearOfStudy: { type: Number, min: 1, max: 6 },
  mobile: { type: String, match: /^[0-9]{10,15}$/ },
  academicPercentage: { type: Number, min: 0, max: 100, default: null },
  annualFamilyIncome: { type: Number, min: 0, default: null },

  createdAt: { type: Date, default: Date.now },
});

userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ fullName: 1 });

module.exports = mongoose.model('User', userSchema);
