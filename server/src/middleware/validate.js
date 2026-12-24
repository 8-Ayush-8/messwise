const { validationResult } = require('express-validator');
const { HttpError } = require('./errorHandler');

// Runs the given express-validator rules, then returns 400 if any of them failed.
function validate(rules) {
  return [
    ...rules,
    (req, res, next) => {
      const result = validationResult(req);
      if (result.isEmpty()) {
        return next();
      }
      const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
      return next(new HttpError(400, 'Validation failed', details));
    },
  ];
}

module.exports = { validate };
