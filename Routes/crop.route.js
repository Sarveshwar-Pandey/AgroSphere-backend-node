const router = require('express').Router();
const ensureAuthenticated = require('../Middlewares/authentication.middleware');
const {
  getCrops,
  getCrop,
  createCrop,
  getCropRecommendations,
  saveAnalysis,
  updateCrop,
  deleteCrop,
} = require('../Controllers/crop.controller');

router.use(ensureAuthenticated);

router.get('/', getCrops);
router.post('/', createCrop);
router.get('/:id', getCrop);
router.put('/:id', updateCrop);
router.delete('/:id', deleteCrop);

router.post('/:id/recommendations', getCropRecommendations);
router.post('/:id/analysis', saveAnalysis);

module.exports = router;

