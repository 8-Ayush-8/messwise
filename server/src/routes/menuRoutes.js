const { Router } = require('express');
const { body, param } = require('express-validator');
const menuController = require('../controllers/menuController');
const { authenticate, requireRole } = require('../middleware/auth');
const { dayRule, rangeRules } = require('../middleware/rules');
const { validate } = require('../middleware/validate');
const { MEAL_TYPES } = require('../models/fields');

const idRule = param('id').isMongoId().withMessage('Invalid menu id');

const menuRules = [
  dayRule(),
  body('meals')
    .isArray({ min: 1 })
    .withMessage('At least one meal is required')
    .bail()
    .custom((meals) => new Set(meals.map((m) => m?.type)).size === meals.length)
    .withMessage('Each meal type can appear only once'),
  body('meals.*.type').isIn(MEAL_TYPES).withMessage('Unknown meal type'),
  body('meals.*.dishes').isArray({ min: 1 }).withMessage('Each meal needs at least one dish'),
  body('meals.*.dishes.*.name')
    .isString()
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Each dish needs a name'),
];

const router = Router();
router.use(authenticate);

const manager = requireRole('manager');

router.get('/', validate(rangeRules), menuController.list);
router.get('/:id', validate([idRule]), menuController.get);
router.post('/', manager, validate(menuRules), menuController.create);
router.put('/:id', manager, validate([idRule, ...menuRules]), menuController.update);
router.delete('/:id', manager, validate([idRule]), menuController.remove);

module.exports = router;
