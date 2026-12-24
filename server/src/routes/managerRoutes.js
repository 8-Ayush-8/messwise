// Manager attendance routes, mounted at /api/manager/attendance.
const { Router } = require('express');
const { body } = require('express-validator');
const attendanceController = require('../controllers/attendanceController');
const { authenticate, requireRole } = require('../middleware/auth');
const { todayOrEarlierRule, mealTypeRule, rangeRules } = require('../middleware/rules');
const { validate } = require('../middleware/validate');

const saveRules = [
  todayOrEarlierRule(),
  mealTypeRule(),
  body('actualCount')
    // The upper limit is the student count, checked in the service.
    .custom((value) => Number.isInteger(value) && value >= 0)
    .withMessage('actualCount must be a whole number, 0 or more'),
  body('wasteKg')
    .custom((value) => Number.isFinite(value) && value >= 0)
    .withMessage('wasteKg must be a number, 0 or more'),
];

const router = Router();
router.use(authenticate, requireRole('manager'));

router.post('/', validate(saveRules), attendanceController.save);
router.get('/', validate(rangeRules), attendanceController.list);

module.exports = router;
