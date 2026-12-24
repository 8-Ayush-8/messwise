const mongoose = require('mongoose');
const AttendanceLog = require('../models/AttendanceLog');
const RSVP = require('../models/RSVP');
const { buildForecast, splitByTime } = require('../services/forecastService');
const { addDays, todayInKolkata } = require('../utils/date');
const { fit, predict } = require('../utils/regression');
const { as, day } = require('./helpers/api');
const { startTestDB, clearTestDB, stopTestDB } = require('./helpers/db');
const { addStudents } = require('./helpers/students');

beforeAll(startTestDB, 120000);
afterEach(clearTestDB);
afterAll(stopTestDB);

const MEALS = ['breakfast', 'lunch', 'dinner'];

// "days" days of history ending yesterday. Attendance = yes count + 5.
function history(days = 20) {
  const rows = [];
  for (let i = days; i > 0; i -= 1) {
    MEALS.forEach((mealType, m) => {
      const yesCount = 20 + ((i * 7 + m * 11) % 23);
      rows.push({ date: addDays(todayInKolkata(), -i), mealType, yesCount, actualCount: yesCount + 5 });
    });
  }
  return rows;
}

const target = { date: addDays(todayInKolkata(), 1), mealType: 'lunch', yesCount: 30 };
const CAPACITY = 100; // well above the history, unless a test says otherwise

// The same rows, with the attendance of the newest 20% changed.
function changeTestRows(rows, change) {
  const { train, test } = splitByTime(rows);
  return [...train, ...test.map((row) => ({ ...row, actualCount: change(row) }))];
}

describe('time split', () => {
  test('oldest 80% train, newest 20% test, whatever the input order', () => {
    const rows = history(10); // 30 rows
    const { train, test: newest } = splitByTime([...rows].reverse());

    expect(train).toEqual(rows.slice(0, 24));
    expect(newest).toEqual(rows.slice(24));
  });

  test('changing test rows does not change what the scoring models predict', () => {
    const rows = history();
    const before = buildForecast(rows, target, CAPACITY);
    const after = buildForecast(changeTestRows(rows, () => 1), target, CAPACITY);
    const predictions = (f) => f.testRows.map((r) => [r.regression, r.baseline]);

    expect(predictions(after)).toEqual(predictions(before));
    expect(after.mae).not.toEqual(before.mae);
  });

  test('the asked meal is predicted from all the history, including the newest 20%', () => {
    const rows = history();
    const changed = changeTestRows(rows, (row) => row.actualCount - 15);
    // Same weekday as yesterday, so that this weekday is among the changed rows.
    const meal = { ...target, date: addDays(todayInKolkata(), 6) };
    const before = buildForecast(rows, meal, CAPACITY);
    const after = buildForecast(changed, meal, CAPACITY);

    expect(before.prediction.regression).toBeCloseTo(35, 1); // 30 yes + 5
    expect(after.prediction.regression).toBeLessThan(before.prediction.regression - 1);
    expect(after.prediction.regression).toBeCloseTo(predict(fit(changed), meal), 2);
    // 4 of the last 7 lunches are changed rows.
    expect(after.prediction.baseline).toBeLessThan(before.prediction.baseline - 5);
  });
});

describe('results', () => {
  test('the baseline is the last 7 rows of the same meal', () => {
    const rows = history().map((row) => ({ ...row, actualCount: row.mealType === 'lunch' ? 40 : 10 }));
    const result = buildForecast(rows, target, CAPACITY);

    expect(result.prediction.baseline).toBe(40);
    expect(result.mae.baseline).toBe(0);
  });

  test('regression beats the average when attendance follows the yes count', () => {
    const result = buildForecast(history(), target, CAPACITY);

    expect(result).toMatchObject({ enoughData: true, better: 'regression', trainCount: 48, testCount: 12 });
    expect(result.mae.regression).toBeCloseTo(0, 1);
    expect(result.testRows[0]).toEqual({
      date: day(-4),
      mealType: 'breakfast',
      actual: expect.any(Number),
      regression: expect.any(Number),
      baseline: expect.any(Number),
    });
  });

  test.each([
    [1000, CAPACITY],
    [-1000, 0],
  ])('a yes count of %i is kept at %i', (yesCount, limit) => {
    const result = buildForecast(history(), { ...target, yesCount }, CAPACITY);
    expect(result.prediction.regression).toBe(limit);
  });

  test.each([20, 75])('no prediction or test row goes above a capacity of %i', (capacity) => {
    const result = buildForecast(history(), { ...target, yesCount: 1000 }, capacity);
    const values = [result, ...result.testRows].flatMap((r) =>
      r.prediction
        ? [r.prediction.regression, r.prediction.baseline]
        : [r.regression, r.baseline]
    );

    expect(result.prediction.regression).toBe(capacity);
    expect(Math.max(...values)).toBeLessThanOrEqual(capacity);
  });

  test.each([
    ['no history', []],
    ['only 4 days', history(4)],
    ['a meal that was never logged', history().filter((row) => row.mealType !== 'lunch')],
  ])('says there is not enough data with %s', (_, rows) => {
    const result = buildForecast(rows, target, CAPACITY);
    expect(result).toEqual({ enoughData: false, message: expect.stringContaining('Not enough data') });
  });
});

describe('GET /api/forecast', () => {
  const url = (date = day(1)) => `/api/forecast?date=${date}&mealType=lunch`;
  const save = (rows) =>
    AttendanceLog.insertMany(
      rows.map(({ yesCount, ...row }) => ({
        ...row,
        expectedCount: yesCount,
        wasteKg: 1,
        loggedBy: new mongoose.Types.ObjectId(),
      }))
    );

  test('is for managers only', async () => {
    expect((await as(null).get(url())).status).toBe(401);
    expect((await as('student').get(url())).status).toBe(403);
  });

  test.each(['/api/forecast', '/api/forecast?date=soon&mealType=lunch', `/api/forecast?date=${day()}`])(
    'refuses %s',
    async (bad) => {
      expect((await as('manager').get(bad)).status).toBe(400);
    }
  );

  test('reports too little data with status 200', async () => {
    const res = await as('manager').get(url());
    expect(res.status).toBe(200);
    expect(res.body.enoughData).toBe(false);
  });

  test('the limit follows the number of students', async () => {
    await save(history()); // recent attendance is well above 10
    await addStudents(10);
    const manager = as('manager');
    expect((await manager.get(url())).body.prediction.baseline).toBe(10);

    await addStudents(5);
    expect((await manager.get(url())).body.prediction.baseline).toBe(15);
  });

  test('uses the yes RSVPs and only logs before the asked date', async () => {
    await save(history());
    await RSVP.create({
      user: new mongoose.Types.ObjectId(),
      date: day(1),
      mealType: 'lunch',
      status: 'yes',
    });
    const manager = as('manager');

    const res = await manager.get(url());
    expect(res.body).toMatchObject({ enoughData: true, yesCount: 1, trainCount: 48, testCount: 12 });

    // Asking about 10 days ago leaves only the 10 days before it (30 rows).
    const earlier = await manager.get(url(day(-10)));
    expect(earlier.body).toMatchObject({ trainCount: 24, testCount: 6 });
  });
});
