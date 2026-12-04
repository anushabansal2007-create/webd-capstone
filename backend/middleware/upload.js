const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const { UPLOAD_DIR, DOC_TYPES, HttpError } = require('../utils/helpers');

const ALLOWED = { '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  // Random file names: the original name is never used on disk (prevents overwrites and path tricks).
  filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase()),
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: DOC_TYPES.length },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED[ext] && ALLOWED[ext] === file.mimetype) return cb(null, true);
    cb(new HttpError(400, 'Only PDF, JPG or PNG files are allowed'));
  },
});

module.exports = {
  applicationUpload: upload.fields(DOC_TYPES.map((name) => ({ name, maxCount: 1 }))),
  singleUpload: upload.single('file'),
};
