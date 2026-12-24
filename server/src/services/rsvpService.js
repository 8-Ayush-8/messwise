const RSVP = require('../models/RSVP');
const { MEAL_TYPES, byDayAndMeal } = require('../models/fields');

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

// The yes count for each meal on one day.
async function summary(date) {
  const counts = await Promise.all(MEAL_TYPES.map((mealType) => countYes(date, mealType)));
  return {
    date,
    yes: Object.fromEntries(MEAL_TYPES.map((mealType, i) => [mealType, counts[i]])),
  };
}

module.exports = { save, listMine, countYes, summary };
