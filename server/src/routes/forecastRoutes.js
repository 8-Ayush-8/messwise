const { Router } = require('express');
const { query } = require('express-validator');
const forecastController = require('../controllers/forecastController');
const { authenticate, requireRole } = require('../middleware/auth');
const { dayRule, mealTypeRule } = require('../middleware/rules');
const { validate } = require('../middleware/validate');

const router = Router();

router.get(
  '/',
  authenticate,
  requireRole('manager'),
  validate([dayRule(query), mealTypeRule(query)]),
  forecastController.get
);

module.exports = router;
