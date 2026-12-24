const { Router } = require('express');
const { body, query } = require('express-validator');
const ratingController = require('../controllers/ratingController');
const { authenticate, requireRole } = require('../middleware/auth');
const { dayRule, todayOrEarlierRule, mealTypeRule, rangeRules } = require('../middleware/rules');
const { validate } = require('../middleware/validate');
const { MEAL_TYPES } = require('../models/fields');

const saveRules = [
  todayOrEarlierRule(),
  mealTypeRule(),
  body('score')
    .custom((value) => Number.isInteger(value) && value >= 1 && value <= 5)
    .withMessage('score must be a whole number from 1 to 5'),
  body('comment')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ max: 500 })
    .withMessage('comment can be up to 500 characters'),
];

// Both filters are optional.
const filterRules = [
  dayRule(query).optional(),
  query('mealType').optional().isIn(MEAL_TYPES).withMessage('Unknown meal type'),
];

const router = Router();
router.use(authenticate);

router.post('/', requireRole('student'), validate(saveRules), ratingController.save);
router.get('/me', requireRole('student'), validate(rangeRules), ratingController.listMine);
router.get('/', requireRole('manager'),validate(filterRules), ratingController.averages);

module.exports = router;
