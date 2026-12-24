// Input rules shared by several routes.
const { body, query } = require('express-validator');
const { MEAL_TYPES } = require('../models/fields');
const { todayInKolkata } = require('../utils/date');

// A real calendar date written as YYYY-MM-DD.
const isDay = (chain) =>
  chain
    .isString()
    .bail()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .bail()
    .isDate({ format: 'YYYY-MM-DD', strictMode: true })
    .withMessage('date must be a real date as YYYY-MM-DD')
    .bail();

const dayRule = (location = body) => isDay(location('date'));

// "Today" is read on every request, so it stays right after midnight.
const todayOrLaterRule = () =>
  isDay(body('date'))
    .custom((value) => new Date(value) >= todayInKolkata())
    .withMessage('date must be today or later');

const todayOrEarlierRule = () =>
  isDay(body('date'))
    .custom((value) => new Date(value) <= todayInKolkata())
    .withMessage('date must be today or earlier');

const mealTypeRule = (location = body) =>
  location('mealType')
    .isString()
    .bail()
    .isIn(MEAL_TYPES)
    .withMessage(`mealType must be one of: ${MEAL_TYPES.join(', ')}`);

// Optional ?from=&to=
const rangeRules = [
  isDay(query('from').optional()),
  isDay(query('to').optional()).custom(
    (to, { req }) => !req.query.from || new Date(to) >= new Date(req.query.from)
  ).withMessage('to must not be before from'),
];

module.exports = { dayRule, todayOrLaterRule, todayOrEarlierRule, mealTypeRule, rangeRules };
