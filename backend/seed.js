require('dns').setServers(['8.8.8.8', '1.1.1.1']);
// Usage:  npm run seed
// Wipes the ScholarEase collections and loads demo data: 1 admin, 8 students, 6 categories,
// 10 scholarships and 12 applications in every status (with documents, history, notifications).
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Category = require('./models/Category');
const Scholarship = require('./models/Scholarship');
const Application = require('./models/Application');
const Notification = require('./models/Notification');
const Counter = require('./models/Counter');

const ADMIN_PASSWORD = 'Admin@123';
const STUDENT_PASSWORD = 'Password@123';
const COLLEGE = process.env.COLLEGE_NAME || 'ScholarEase College of Engineering';
const at = (s) => new Date(`${s.replace(' ', 'T')}:00Z`);        // '2026-09-10 11:20' -> Date (UTC)
const day = (s) => new Date(`${s}T00:00:00.000Z`);

const CATEGORIES = [
  ['Merit-Based', 'Awards for outstanding academic performance'],
  ['Need-Based', 'Support for students from low-income families'],
  ['Women in STEM', 'Encouraging women in science and technology'],
  ['Minority & Inclusion', 'Opportunities for under-represented communities'],
  ['Sports & Arts', 'Recognising talent beyond the classroom'],
  ['Research & Innovation', 'Funding for research and prototypes'],
];

// email, studentId, name, course, year, mobile, percentage, income
const STUDENTS = [
  ['aarav.sharma@example.com', 'STU2023001', 'Aarav Sharma', 'B.Tech Computer Science', 3, '9810012345', 88.5, 650000],
  ['priya.verma@example.com', 'STU2023002', 'Priya Verma', 'B.Tech Electronics', 3, '9810023456', 82.0, 450000],
  ['rohan.mehta@example.com', 'STU2024003', 'Rohan Mehta', 'B.Tech Mechanical', 2, '9810034567', 74.5, 180000],
  ['ananya.iyer@example.com', 'STU2022004', 'Ananya Iyer', 'B.Tech Information Technology', 4, '9810045678', 91.2, 720000],
  ['mohammed.faiz@example.com', 'STU2024005', 'Mohammed Faiz', 'B.Tech Civil', 2, '9810056789', 68.0, 200000],
  ['sneha.kapoor@example.com', 'STU2023006', 'Sneha Kapoor', 'B.Tech Computer Science', 3, '9810067890', 71.0, 500000],
  ['karan.singh@example.com', 'STU2023007', 'Karan Singh', 'B.Tech Electrical', 3, '9810078901', 79.5, 600000],
  ['divya.nair@example.com', 'STU2025008', 'Divya Nair', 'B.Tech Computer Science', 1, '9810089012', 62.0, 150000],
];

const D = { college_id: 'college_id', income: 'income_certificate', marks: 'marksheet', idp: 'identity_proof' };
// name, description, category index, amount, criteria, minPct, maxIncome, start, deadline, active, required docs
const SCHOLARSHIPS = [
  ['College Merit Excellence Award', "The college's flagship award for students who maintain an outstanding academic record across semesters.", 0, 75000, 'Minimum 85% aggregate. Family income up to Rs 8,00,000. Currently enrolled at the college.', 85, 800000, '2026-08-01', '2027-01-31', true, [D.college_id, D.marks, D.idp]],
  ["Dean's Research Fellowship", 'Supports students working on research projects in college labs under a faculty mentor.', 5, 120000, 'Minimum 80% aggregate. Must submit a research brief and have a faculty mentor.', 80, 1500000, '2026-09-01', '2027-02-28', true, [D.college_id, D.marks, D.idp]],
  ['Women in Technology Scholarship', "Helps women students in the college's engineering and computing programmes complete their degrees.", 2, 60000, 'Open to female students in STEM courses. Minimum 70% aggregate.', 70, 1000000, '2026-09-15', '2026-12-31', true, [D.college_id, D.income, D.marks, D.idp]],
  ['Need First Education Grant', 'Direct fee support for deserving college students from economically weaker families.', 1, 50000, 'Family income up to Rs 3,00,000. Minimum 60% aggregate.', 60, 300000, '2026-08-15', '2026-12-15', true, [D.college_id, D.income, D.marks, D.idp]],
  ['Inclusion and Diversity Scholarship', 'Supports students from under-represented communities on campus.', 3, 40000, 'Family income up to Rs 2,50,000. Minimum 55% aggregate. Community certificate may be uploaded.', 55, 250000, '2026-10-01', '2027-03-15', true, [D.college_id, D.income, D.marks, D.idp]],
  ['Sports Excellence Scholarship', 'Rewards students who represent the college in sports and cultural events.', 4, 45000, 'Represented the college at inter-college level or above. Minimum 55% aggregate.', 55, 600000, '2026-10-10', '2027-01-15', true, [D.college_id, D.marks, D.idp]],
  ['First-Generation Graduate Scholarship', 'For students who are the first in their family to attend university.', 1, 55000, 'First-generation learner. Family income up to Rs 4,00,000. Minimum 65% aggregate.', 65, 400000, '2026-11-01', '2027-02-10', true, [D.college_id, D.income, D.marks, D.idp]],
  ['Innovation Lab Fellowship', 'Seed funding for student prototypes built in the college innovation lab.', 5, 90000, 'Minimum 75% aggregate. Working prototype or detailed project plan required.', 75, 1200000, '2026-12-01', '2027-04-30', true, [D.college_id, D.marks, D.idp]],
  ['Semester Fee Support Grant', 'Helps students from low-income families cover one semester of college fees.', 1, 35000, 'Family income up to Rs 2,00,000. Minimum 50% aggregate. Fee dues must be pending.', 50, 200000, '2026-07-01', '2026-10-31', true, [D.college_id, D.income, D.marks, D.idp]],
  ['Alumni Association Scholarship', 'Funded by alumni donations; paused for this academic year.', 0, 30000, 'Minimum 80% aggregate. Family income up to Rs 9,00,000.', 80, 900000, '2026-08-01', '2027-03-31', false, [D.college_id, D.marks]],
];

// student#, scholarship#, status, admin remarks, submitted, [[status, when, remarks] ...] (transitions after submission)
const APPLICATIONS = [
  [0, 0, 'Approved', 'Outstanding record. Approved for the full award.', '2026-09-10 11:20', [['Under Review', '2026-09-11 11:20', 'Moved to review'], ['Approved', '2026-09-14 15:00', 'Outstanding record. Approved for the full award.']]],
  [0, 1, 'Under Review', 'Research brief received; awaiting mentor confirmation.', '2026-10-05 09:45', [['Under Review', '2026-10-08 12:00', 'Research brief received; awaiting mentor confirmation.']]],
  [1, 2, 'Approved', 'All documents verified. Congratulations!', '2026-09-25 14:10', [['Under Review', '2026-09-26 14:10', 'Moved to review'], ['Approved', '2026-09-30 10:30', 'All documents verified. Congratulations!']]],
  [1, 3, 'Rejected', 'Income certificate is not legible. Please reapply with a clear scan.', '2026-10-02 16:30', [['Under Review', '2026-10-03 16:30', 'Moved to review'], ['Rejected', '2026-10-06 11:15', 'Income certificate is not legible. Please reapply with a clear scan.']]],
  [2, 3, 'Pending', null, '2026-11-15 10:05', []],
  [2, 6, 'Under Review', 'Verifying first-generation declaration.', '2026-11-12 13:40', [['Under Review', '2026-11-14 09:20', 'Verifying first-generation declaration.']]],
  [3, 0, 'Pending', null, '2026-11-18 17:25', []],
  [4, 4, 'Approved', 'Eligibility confirmed.', '2026-10-20 12:00', [['Under Review', '2026-10-21 12:00', 'Moved to review'], ['Approved', '2026-10-27 14:45', 'Eligibility confirmed.']]],
  [5, 5, 'Pending', null, '2026-11-20 08:50', []],
  [6, 2, 'Rejected', 'Applicant does not meet the eligibility criteria for this scholarship.', '2026-10-15 15:15', [['Under Review', '2026-10-16 15:15', 'Moved to review'], ['Rejected', '2026-10-19 16:00', 'Applicant does not meet the eligibility criteria for this scholarship.']]],
  [7, 8, 'Approved', 'Approved under the fee support quota.', '2026-08-18 10:30', [['Under Review', '2026-08-19 10:30', 'Moved to review'], ['Approved', '2026-08-26 13:10', 'Approved under the fee support quota.']]],
  [3, 1, 'Approved', 'Strong proposal. Fellowship granted.', '2026-09-03 18:00', [['Under Review', '2026-09-04 18:00', 'Moved to review'], ['Approved', '2026-09-12 10:00', 'Strong proposal. Fellowship granted.']]],
];

const DOC_FILE = { college_id: 'College ID Card.pdf', income_certificate: 'Income Certificate.pdf', marksheet: 'Marksheet.pdf', identity_proof: 'Aadhaar Card.pdf' };
const NOTE = {
  'Under Review': ['under_review', (c) => `Your application ${c} is now under review.`],
  Approved: ['approved', (c) => `Your application ${c} has been approved. Congratulations!`],
  Rejected: ['rejected', (c) => `Your application ${c} was not approved. See remarks for details.`],
};

(async () => {
  if (!process.env.MONGO_URI) { console.error('Missing MONGO_URI in .env'); process.exit(1); }
  await mongoose.connect(process.env.MONGO_URI);
  try {
    console.log('Clearing old data...');
    await Promise.all([User, Category, Scholarship, Application, Notification, Counter].map((m) => m.deleteMany({})));
    await Promise.all([User, Category, Scholarship, Application, Notification].map((m) => m.syncIndexes()));

    const [adminHash, studentHash] = await Promise.all([bcrypt.hash(ADMIN_PASSWORD, 10), bcrypt.hash(STUDENT_PASSWORD, 10)]);
    const admin = await User.create({ email: 'admin@scholarease.com', passwordHash: adminHash, role: 'admin', createdAt: at('2026-07-15 10:00') });
    const students = await User.insertMany(STUDENTS.map(([email, studentId, fullName, course, yearOfStudy, mobile, academicPercentage, annualFamilyIncome]) => ({
      email, passwordHash: studentHash, role: 'student', studentId, fullName, collegeName: COLLEGE, course, yearOfStudy, mobile, academicPercentage, annualFamilyIncome, createdAt: at('2026-07-15 10:00'),
    })));
    const categories = await Category.insertMany(CATEGORIES.map(([name, description]) => ({ name, description })));
    const scholarships = await Scholarship.insertMany(SCHOLARSHIPS.map(([name, description, cat, amount, eligibilityCriteria, minPercentage, maxFamilyIncome, start, deadline, isActive, requiredDocuments]) => ({
      name, description, category: categories[cat]._id, amount, eligibilityCriteria, minPercentage, maxFamilyIncome, startDate: day(start), deadline: day(deadline), isActive, requiredDocuments,
    })));

    let seq = 0;
    for (const [si, sci, status, adminRemarks, submitted, steps] of APPLICATIONS) {
      seq += 1;
      const st = students[si];
      const sch = scholarships[sci];
      const code = `SE2026${String(seq).padStart(5, '0')}`;
      const decided = steps.length ? at(steps[steps.length - 1][1]) : null;
      const finalDecision = status === 'Approved' || status === 'Rejected';
      const documents = sch.requiredDocuments.map((docType) => {
        const rejected = code === 'SE202600004' && docType === 'income_certificate';
        const verified = finalDecision;
        return {
          docType, originalName: DOC_FILE[docType], storedName: 'sample-document.pdf', mimeType: 'application/pdf', fileSize: 1024,
          verificationStatus: rejected ? 'Rejected' : verified ? 'Verified' : 'Pending',
          verifiedBy: verified ? admin._id : null, verifiedAt: verified ? decided : null,
          verifierRemarks: rejected ? 'Scan is blurry' : null, uploadedAt: at(submitted),
        };
      });
      const history = [{ oldStatus: null, newStatus: 'Pending', changedBy: st._id, changedByRole: 'student', remarks: 'Application submitted', changedAt: at(submitted) }];
      let prev = 'Pending';
      steps.forEach(([newStatus, when, remarks]) => {
        history.push({ oldStatus: prev, newStatus, changedBy: admin._id, changedByRole: 'admin', remarks, changedAt: at(when) });
        prev = newStatus;
      });
      const app = await Application.create({
        appCode: code, student: st._id, scholarship: sch._id, currentPercentage: st.academicPercentage, annualIncome: st.annualFamilyIncome,
        previousRecords: 'Semester-wise marks: consistent performance, no backlogs.',
        reason: seq % 2 ? 'This scholarship will help me cover tuition and lab costs while I work on projects in my field.' : 'I want to focus on my studies without financial stress and contribute to my community after graduation.',
        status, adminRemarks, submittedAt: at(submitted), documents, history,
      });

      const notes = [{ user: st._id, application: app._id, type: 'submitted', message: `Your application ${code} for ${sch.name} was submitted successfully.`, isRead: true, createdAt: at(submitted) }];
      steps.forEach(([newStatus, when], i) => {
        const [type, msg] = NOTE[newStatus];
        const last = i === steps.length - 1;
        notes.push({ user: st._id, application: app._id, type, message: msg(code), isRead: !(last && newStatus === 'Under Review'), createdAt: at(when) });
      });
      if (adminRemarks) notes.push({ user: st._id, application: app._id, type: 'remarks', message: `Admin remarks on ${code}: ${adminRemarks}`, isRead: false, createdAt: decided });
      await Notification.insertMany(notes);
    }
    await Counter.create({ _id: 'application', seq });   // next real application becomes SE2026-00013

    console.log('\nDone. Demo logins:');
    console.log(`  Admin   admin@scholarease.com        ${ADMIN_PASSWORD}`);
    console.log(`  Student aarav.sharma@example.com     ${STUDENT_PASSWORD}`);
  } catch (e) {
    console.error('Seeding failed:', e);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
