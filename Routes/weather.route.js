const router = require('express').Router();
const ensureAuthenticated = require('../Middlewares/authentication.middleware');
const weather = require('../Controllers/weather.controller');

router.use(ensureAuthenticated);

router.get('/', weather);

module.exports = router;

