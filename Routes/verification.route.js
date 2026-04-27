const router = require('express').Router();
const ensureAuthenticated = require('../Middlewares/authentication.middleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { uploadVerificationDoc } = require('../Controllers/verification.controller');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dest = path.join(__dirname, '..', 'uploads', 'verification', String(req.user._id));
    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const safeBase = (file.originalname || 'document').replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safeBase}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.use(ensureAuthenticated);

router.post('/:stepKey/upload', upload.single('file'), uploadVerificationDoc);

module.exports = router;

