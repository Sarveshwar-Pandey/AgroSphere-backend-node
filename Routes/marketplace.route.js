const router = require('express').Router();
const ensureAuthenticated = require('../Middlewares/authentication.middleware');
const { requireRole } = require('../Middlewares/authorize.middleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const {
  listProducts,
  createProduct,
  listProductsForAdminReview,
  reviewProduct,
  computeCart,
  checkout,
} = require('../Controllers/marketplace.controller');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dest = path.join(__dirname, '..', 'uploads', 'marketplace', String(req.user._id));
    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const safeBase = (file.originalname || 'product').replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safeBase}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
});

router.use(ensureAuthenticated);

router.get('/products', listProducts);
router.post('/products', requireRole('farmer'), upload.single('image'), createProduct);
router.post('/cart/compute', computeCart);
router.post('/checkout', checkout);

router.get('/admin/products', requireRole('admin'), listProductsForAdminReview);
router.post('/admin/products/:productId/review', requireRole('admin'), reviewProduct);

module.exports = router;
