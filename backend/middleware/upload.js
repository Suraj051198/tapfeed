const multer = require('multer');
const httpError = require('../utils/httpError');

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/**
 * Parses multipart/form-data and keeps the file in memory (req.file.buffer),
 * so it can be streamed straight to Cloudinary without touching the disk.
 * Text fields of the form end up in req.body as usual.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE, files: 1 },
  fileFilter(req, file, cb) {
    if (ALLOWED_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(httpError(400, 'Only JPEG, PNG, WEBP or GIF images are allowed'));
    }
  },
});

// Expects the file in a form field named "image".
const imageUpload = upload.single('image');

module.exports = { imageUpload, MAX_IMAGE_SIZE };
