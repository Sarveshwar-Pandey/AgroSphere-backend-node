const router = require('express').Router();
const ensureAuthenticated = require('../Middlewares/authentication.middleware');
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});

const ML_API_BASE_URL = (process.env.ML_API_BASE_URL || 'http://127.0.0.1:5000').replace(/\/+$/, '');

router.use(ensureAuthenticated);

router.post('/crop-predict', async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid payload' });
    }
    const r = await axios.post(`${ML_API_BASE_URL}/api/crop-predict`, req.body, {
      timeout: 60_000,
    });
    return res.json(r.data);
  } catch (err) {
    const status = err.response?.status || 500;
    return res.status(status).json({
      error: 'ML crop prediction failed',
      details: err.response?.data || err.message,
    });
  }
});

router.post('/fertilizer-predict', async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid payload' });
    }
    const r = await axios.post(`${ML_API_BASE_URL}/api/fertilizer-predict`, req.body, {
      timeout: 60_000,
    });
    return res.json(r.data);
  } catch (err) {
    const status = err.response?.status || 500;
    return res.status(status).json({
      error: 'ML fertilizer prediction failed',
      details: err.response?.data || err.message,
    });
  }
});

router.post('/disease-predict', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const form = new FormData();
    form.append('file', req.file.buffer, {
      filename: req.file.originalname || 'image.jpg',
      contentType: req.file.mimetype || 'application/octet-stream',
    });

    const r = await axios.post(`${ML_API_BASE_URL}/api/disease-predict`, form, {
      headers: {
        ...form.getHeaders(),
      },
      timeout: 120_000,
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    });

    return res.json(r.data);
  } catch (err) {
    const status = err.response?.status || 500;
    return res.status(status).json({
      error: 'ML disease prediction failed',
      details: err.response?.data || err.message,
    });
  }
});

module.exports = router;

