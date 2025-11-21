const {signupValidation, loginValidation} = require('../Middlewares/authValidation.middleware')
const {signup, login} = require('../Controllers/auth.controller');
const ensureAuthenticated = require('../Middlewares/authentication.middleware');
const weather = require('../Controllers/weather.controller')

const router = require('express').Router();

router.post('/signup', signupValidation, signup)
router.post('/login', loginValidation, login)

router.get('/api/weather', weather)

module.exports = router;