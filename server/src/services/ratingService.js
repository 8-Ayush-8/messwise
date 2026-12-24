const Rating = require('../models/Rating');
const { byDayAndMeal } = require('../models/fields');
const { formatDay, dateRange } = require('../utils/date');

// One rating per student and meal: sending it again replaces the old one.
const save = (userId, { date, mealType, score, comment = '' }) =>
  Rating.findOneAndUpdate(
    { user: userId, date: new Date(date), mealType },
    { score, comment },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

// A student's own ratings, optionally for a range of days.
const listMine = async (userId, { from, to }) =>
  (await Rating.find({ user: userId, ...dateRange(from, to) })).sort(byDayAndMeal);

// Average score and number of ratings for each day and meal.
async function averages({ date, mealType }) {
  const match = {};
  // aggregate() does not convert types, so pass a real Date.
  if (date) match.date = new Date(date);
  if (mealType) match.mealType = mealType;

  const groups = await Rating.aggregate([
    { $match: match },
    {
      $group: {
        _id: { date: '$date', mealType: '$mealType' },
        average: { $avg: '$score' },
        count: { $sum: 1 },
      },
    },
  ]);

  return groups
    .sort((a, b) => byDayAndMeal(a._id, b._id))
    .map(({ _id, average, count }) => ({
      date: formatDay(_id.date),
      mealType: _id.mealType,
      average: Math.round(average * 100) / 100,
      count,
    }));
}

module.exports = { save, listMine, averages };
