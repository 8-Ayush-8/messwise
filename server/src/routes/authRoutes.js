const { Router } = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

// isString() comes first so that objects such as {"$ne": null} are refused.
const emailRule = body('email')
  .isString()
  .bail()
  .trim()
  .toLowerCase()
  .isEmail()
  .withMessage('A valid email is required');

const registerRules = [
  body('name')
    .isString()
    .bail()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Name is required (up to 100 characters)'),
  emailRule,
  body('password')
    .isString()
    .bail()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .bail()
    // bcrypt ignores everything after 72 bytes.
    .custom((value) => Buffer.byteLength(value) <= 72)
    .withMessage('Password is too long'),
];

const loginRules = [
  emailRule,
  body('password').isString().bail().notEmpty().withMessage('Password is required'),
];

const router = Router();

router.post('/register', validate(registerRules), authController.register);
router.post('/login', validate(loginRules), authController.login);
router.get('/me', authenticate, authController.me);

module.exports = router;
