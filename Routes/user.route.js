const router = require('express').Router();
const ensureAuthenticated = require('../Middlewares/authentication.middleware');
const { me } = require('../Controllers/user.controller');

router.use(ensureAuthenticated);

router.get('/me', me);

module.exports = router;

