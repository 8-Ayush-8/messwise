const { Router } = require('express');
const { body, query } = require('express-validator');
const rsvpController = require('../controllers/rsvpController');
const { authenticate, requireRole } = require('../middleware/auth');
const { dayRule, todayOrLaterRule, mealTypeRule } = require('../middleware/rules');
const { validate } = require('../middleware/validate');

const saveRules = [
  todayOrLaterRule(),
  mealTypeRule(),
  body('status').isIn(['yes', 'no']).withMessage('status must be yes or no'),
];

const router = Router();
router.use(authenticate);

router.post('/', requireRole('student'), validate(saveRules), rsvpController.save);
router.get('/me', requireRole('student'), rsvpController.listMine);
router.get('/summary', requireRole('manager'), validate([dayRule(query)]), rsvpController.summary);

module.exports = router;
