const { HttpError } = require('../middleware/errorHandler');
const AttendanceLog = require('../models/AttendanceLog');
const { byDayAndMeal } = require('../models/fields');
const { dateRange } = require('../utils/date');
const rsvpService = require('./rsvpService');
const { countStudents } = require('./studentService');

// One log per meal: sending it again corrects the old one. expectedCount is
// always counted here from the yes RSVPs, never taken from the client.
async function save(userId, { date, mealType, actualCount, wasteKg }) {
  const students = await countStudents();
  if (actualCount > students) {
    throw new HttpError(
      400,
      `actualCount cannot be more than the number of students (${students})`
    );
  }

  const expectedCount = await rsvpService.countYes(date, mealType);

  return AttendanceLog.findOneAndUpdate(
    { date: new Date(date), mealType },
    { expectedCount, actualCount, wasteKg, loggedBy: userId },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
}

const list = async ({ from, to }) =>
  (await AttendanceLog.find(dateRange(from, to))).sort(byDayAndMeal);

module.exports = { save, list };
