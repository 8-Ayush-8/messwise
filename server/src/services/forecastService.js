// Attendance forecast: multiple linear regression against a recent average.
const AttendanceLog = require('../models/AttendanceLog');
const { byDayAndMeal } = require('../models/fields');
const { todayInKolkata, formatDay } = require('../utils/date');
const { fit, predict, FEATURE_COUNT } = require('../utils/regression');
const { meanAbsoluteError } = require('../utils/mae');
const rsvpService = require('./rsvpService');
const { countStudents } = require('./studentService');

const TRAIN_SHARE = 0.8;
const RECENT_COUNT = 7;

const round = (value) => Math.round(value * 100) / 100;

// Oldest 80% for training, newest 20% for testing.
function splitByTime(rows) {
  const sorted = [...rows].sort(byDayAndMeal);
  const cut = Math.floor(sorted.length * TRAIN_SHARE);
  return { train: sorted.slice(0, cut), test: sorted.slice(cut) };
}

// Average attendance of the last few rows of this meal type. Rows are oldest first.
function recentAverage(rows, mealType) {
  const recent = rows.filter((row) => row.mealType === mealType).slice(-RECENT_COUNT);
  return recent.reduce((sum, row) => sum + row.actualCount, 0) / recent.length;
}

// rows: [{ date, mealType, yesCount, actualCount }]
// target: { date, mealType, yesCount } - the meal to predict
// capacity: the number of students; no prediction goes above it
function buildForecast(rows, target, capacity) {
  const clamp = (value) => Math.min(capacity, Math.max(0, value));
  const { train, test } = splitByTime(rows);
  const trained = new Set(train.map((row) => row.mealType));
  const needed = [target.mealType, ...test.map((row) => row.mealType)];

  if (
    train.length < FEATURE_COUNT ||
    test.length === 0 ||
    !needed.every((mealType) => trained.has(mealType))
  ) {
    return {
      enoughData: false,
      message: 'Not enough data to forecast yet. Log attendance for more meals.',
    };
  }

  // Step 1: measure both methods. Only the training rows are used to learn.
  const weights = fit(train);
  const testRows = test.map((row) => ({
    date: row.date,
    mealType: row.mealType,
    actual: row.actualCount,
    regression: clamp(predict(weights, row)),
    baseline: clamp(recentAverage(train, row.mealType)),
  }));
  const actual = testRows.map((row) => row.actual);
  const regressionMae = meanAbsoluteError(actual, testRows.map((row) => row.regression));
  const baselineMae = meanAbsoluteError(actual, testRows.map((row) => row.baseline));

  let better = 'tie';
  if (Math.abs(regressionMae - baselineMae) > 1e-9) {
    better = regressionMae < baselineMae ? 'regression' : 'baseline';
  }

  // Step 2: predict the asked meal, learning from all the history.
  const history = [...train, ...test];

  return {
    enoughData: true,
    date: formatDay(target.date),
    mealType: target.mealType,
    yesCount: target.yesCount,
    prediction: {
      regression: round(clamp(predict(fit(history), target))),
      baseline: round(clamp(recentAverage(history, target.mealType))),
    },
    mae: { regression: round(regressionMae), baseline: round(baselineMae) },
    better,
    trainCount: train.length,
    testCount: test.length,
    testRows: testRows.map((row) => ({
      ...row,
      date: formatDay(row.date),
      regression: round(row.regression),
      baseline: round(row.baseline),
    })),
  };
}

// Reads the history and the yes count, then builds the forecast.
async function getForecast(date, mealType) {
  const day = new Date(date);
  // Only logs from before the asked date, and never later than today.
  const logs = await AttendanceLog.find({ date: { $lt: day, $lte: todayInKolkata() } }).lean();
  const rows = logs.map((log) => ({
    date: log.date,
    mealType: log.mealType,
    yesCount: log.expectedCount,
    actualCount: log.actualCount,
  }));
  const yesCount = await rsvpService.countYes(date, mealType);

  return buildForecast(rows, { date: day, mealType, yesCount }, await countStudents());
}

module.exports = { getForecast, buildForecast, splitByTime };
