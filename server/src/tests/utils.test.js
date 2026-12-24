const { fit, predict, FEATURE_COUNT } = require('../utils/regression');
const { meanAbsoluteError } = require('../utils/mae');
const { todayInKolkata, addDays, formatDay } = require('../utils/date');

const MEAL_BONUS = { breakfast: 0, lunch: 3, dinner: 6 };

// A known rule: 10, +5 Monday to Friday, +3 lunch or +6 dinner, +0.5 per yes.
const rule = (date, mealType, yesCount) => {
  const day = date.getUTCDay();
  return 10 + (day >= 1 && day <= 5 ? 5 : 0) + MEAL_BONUS[mealType] + 0.5 * yesCount;
};

const rows = [];
for (let i = 0; i < 42; i += 1) {
  Object.keys(MEAL_BONUS).forEach((mealType, m) => {
    const date = addDays(new Date('2026-11-01T00:00:00Z'), i);
    const yesCount = 20 + ((i * 7 + m * 11) % 31);
    rows.push({ date, mealType, yesCount, actualCount: rule(date, mealType, yesCount) });
  });
}

describe('regression', () => {
  test('recovers a known rule', () => {
    const wednesday = new Date('2027-01-06T00:00:00Z');
    const prediction = predict(fit(rows), { date: wednesday, mealType: 'dinner', yesCount: 40 });
    expect(prediction).toBeCloseTo(41, 6);
  });

  test('refuses too few rows', () => {
    expect(() => fit(rows.slice(0, FEATURE_COUNT - 1))).toThrow('Not enough data');
  });
});

describe('mean absolute error', () => {
  test('averages the size of the mistakes', () => {
    expect(meanAbsoluteError([10, 20, 30], [12, 18, 33])).toBeCloseTo(7 / 3, 10);
  });

  test('refuses empty or uneven lists', () => {
    expect(() => meanAbsoluteError([], [])).toThrow();
    expect(() => meanAbsoluteError([1], [1, 2])).toThrow();
  });
});

describe('today in Asia/Kolkata', () => {
  test.each([
    ['2026-12-24T18:29:59Z', '2026-12-24'],
    ['2026-12-24T18:30:00Z', '2026-12-25'],
    ['2026-12-31T20:00:00Z', '2027-01-01'],
  ])('at %s it is %s', (now, expected) => {
    expect(formatDay(todayInKolkata(new Date(now)))).toBe(expected);
  });
});
