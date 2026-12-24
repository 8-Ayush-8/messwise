// Field definitions shared by several models.
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'];

// Cuts the time off a date, leaving midnight UTC. Without this, two different
// times on the same day would get past the unique indexes.
function toDay(value) {
  const date = new Date(value);
  if (value === null || value === undefined || Number.isNaN(date.getTime())) {
    return value; // Mongoose reports the bad value itself.
  }
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

// Sorts oldest day first; within a day breakfast, lunch, dinner.
const byDayAndMeal = (a, b) =>
  a.date - b.date || MEAL_TYPES.indexOf(a.mealType) - MEAL_TYPES.indexOf(b.mealType);

const dayField ={ type: Date, required: true, set: toDay };
const mealTypeField = { type: String, enum: MEAL_TYPES, required: true };
const userRefField = { type: require('mongoose').Schema.Types.ObjectId, ref: 'User', required: true };

module.exports = { MEAL_TYPES, byDayAndMeal, toDay,dayField, mealTypeField, userRefField };
