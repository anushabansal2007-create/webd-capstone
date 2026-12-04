const notFound = (req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });

// Central error handler: turns every error into a consistent JSON response.
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err.status) return res.status(err.status).json({ message: err.message, errors: err.details });
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'File is too large. Maximum size is 5 MB.' });
  if (err.name === 'MulterError') return res.status(400).json({ message: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON in request body' });

  // Mongoose schema validation (required / min / max / enum / match ...)
  if (err.name === 'ValidationError') {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    return res.status(422).json({ message: 'Please correct the highlighted fields', errors });
  }
  // A malformed ObjectId somewhere in a query
  if (err.name === 'CastError') return res.status(404).json({ message: 'Record not found' });

  // MongoDB duplicate-key error (unique index violated)
  if (err.code === 11000) {
    const keys = Object.keys(err.keyPattern || {});
    if (keys.includes('student') && keys.includes('scholarship')) return res.status(409).json({ message: 'You have already applied for this scholarship' });
    if (keys.includes('email')) return res.status(409).json({ message: 'An account with this email already exists', errors: { email: 'Email already registered' } });
    if (keys.includes('studentId')) return res.status(409).json({ message: 'This Student ID is already registered', errors: { studentId: 'Student ID already registered' } });
    if (keys.includes('name')) return res.status(409).json({ message: 'A scholarship with this name already exists' });
    return res.status(409).json({ message: 'This record already exists' });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server. Please try again.' });
};

module.exports = { notFound, errorHandler };
