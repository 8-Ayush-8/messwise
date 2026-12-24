const RSVP = require('../models/RSVP');
const { MEAL_TYPES, byDayAndMeal } = require('../models/fields');
const { countStudents } = require('./studentService');

// One RSVP per student and meal: sending it again changes the old answer.
const save = (userId, { date, mealType, status }) =>
  RSVP.findOneAndUpdate(
    { user: userId, date: new Date(date), mealType },
    { status },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

const listMine = async (userId) => (await RSVP.find({ user: userId })).sort(byDayAndMeal);

const countYes = (date, mealType) =>
  RSVP.countDocuments({ date: new Date(date), mealType, status: 'yes' });

// How many students have answered (yes or no) for one meal.
const countAnswered = (date, mealType) =>
  RSVP.countDocuments({ date: new Date(date), mealType });

// For each meal on one day: how many said yes, and how many answered at all.
async function summary(date) {
  const perMeal = async (count) => {
    const counts = await Promise.all(MEAL_TYPES.map((mealType) => count(date, mealType)));
    return Object.fromEntries(MEAL_TYPES.map((mealType, i) => [mealType, counts[i]]));
  };

  return {
    date,
    yes: await perMeal(countYes),
    answered: await perMeal(countAnswered),
    capacity: await countStudents(),
  };
}

module.exports = { save, listMine, countYes, summary };
