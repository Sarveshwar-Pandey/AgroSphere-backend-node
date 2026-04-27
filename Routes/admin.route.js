const router = require('express').Router();
const ensureAuthenticated = require('../Middlewares/authentication.middleware');
const { requireRole } = require('../Middlewares/authorize.middleware');
const { listFarmers, reviewFarmerStep } = require('../Controllers/admin.controller');

router.use(ensureAuthenticated);
router.use(requireRole('admin'));

router.get('/farmers', listFarmers);
router.post('/farmers/:farmerId/review-step', reviewFarmerStep);

module.exports = router;

