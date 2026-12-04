const Application = require('../models/Application');
const { ymd, today, daysLeft } = require('./helpers');

// Open / Upcoming / Closed / Inactive – computed from the dates, never stored.
const scholarshipStatus = (s) => {
  const t = today();
  if (!s.isActive) return 'Inactive';
  if (t < s.startDate) return 'Upcoming';
  if (t > s.deadline) return 'Closed';
  return 'Open';
};

// How many applications each scholarship has: one aggregation instead of one query per row.
async function applicationCounts(ids) {
  const rows = await Application.aggregate([
    { $match: { scholarship: { $in: ids } } },
    { $group: { _id: '$scholarship', n: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.n]));
}

// `s` must have `category` populated. Output keys match what the React app expects.
const shapeScholarship = (s, counts) => ({
  id: String(s._id),
  name: s.name,
  description: s.description,
  category_id: String(s.category?._id ?? s.category),
  category: s.category?.name,
  amount: s.amount,
  eligibility_criteria: s.eligibilityCriteria,
  min_percentage: s.minPercentage,
  max_family_income: s.maxFamilyIncome,
  start_date: ymd(s.startDate),
  deadline: ymd(s.deadline),
  is_active: s.isActive,
  status: scholarshipStatus(s),
  days_left: daysLeft(s.deadline),
  required_documents: [...s.requiredDocuments].sort(),
  application_count: counts ? counts.get(String(s._id)) || 0 : 0,
});

const isOpenNow = (s) => scholarshipStatus(s) === 'Open';

module.exports = { scholarshipStatus, applicationCounts, shapeScholarship, isOpenNow };
