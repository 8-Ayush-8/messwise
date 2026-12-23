// Multiple linear regression: attendance from weekday, meal type and yes-RSVP count.

// Sunday and breakfast are left out on purpose. They are the "base" case, already
// covered by the intercept. Keeping them would repeat information and the
// equations would have no single answer.
const WEEKDAYS = [1, 2, 3, 4, 5, 6]; // Monday to Saturday (Sunday = 0)
const MEAL_TYPES = ['lunch', 'dinner'];
const FEATURE_COUNT = 1 + WEEKDAYS.length + MEAL_TYPES.length + 1;

// Turns one row into numbers: [1, Mon..Sat, lunch, dinner, yesCount].
function encode({ date, mealType, yesCount }) {
  const weekday = new Date(date).getUTCDay();
  return [
    1,
    ...WEEKDAYS.map((day) => (weekday === day ? 1 : 0)),
    ...MEAL_TYPES.map((type) => (mealType === type ? 1 : 0)),
    yesCount,
  ];
}

// Gauss-Jordan elimination. A column with no new information (for example a
// weekday that never appears in the data) gets the coefficient 0.
function solve(matrix, vector) {
  const n = vector.length;
  const a = matrix.map((row, i) => [...row, vector[i]]);
  const tolerance = matrix.map((row, i) => 1e-9 * Math.max(1, row[i]));
  const pivotRowOf = new Array(n).fill(-1);
  let row = 0;

  for (let col = 0; col < n; col += 1) {
    let best = row;
    for (let r = row + 1; r < n; r += 1) {
      if (Math.abs(a[r][col]) > Math.abs(a[best][col])) best = r;
    }
    if (row >= n || Math.abs(a[best][col]) <= tolerance[col]) continue;

    [a[row], a[best]] = [a[best], a[row]];
    const pivot = a[row][col];
    a[row] = a[row].map((value) => value / pivot);
    for (let r = 0; r < n; r += 1) {
      if (r === row) continue;
      const factor = a[r][col];
      a[r] = a[r].map((value, c) => value - factor * a[row][c]);
    }
    pivotRowOf[col] = row;
    row += 1;
  }

  return pivotRowOf.map((r) => (r === -1 ? 0 : a[r][n]));
}

// rows: [{ date, mealType, yesCount, actualCount }]. Pass training rows only.
function fit(rows) {
  if (rows.length < FEATURE_COUNT) {
    throw new Error(`Not enough data: need at least ${FEATURE_COUNT} rows, got ${rows.length}`);
  }

  // Least squares: solve (X'X) w = X'y.
  const xtx = Array.from({ length: FEATURE_COUNT }, () => new Array(FEATURE_COUNT).fill(0));
  const xty = new Array(FEATURE_COUNT).fill(0);

  for (const row of rows) {
    const x = encode(row);
    for (let i = 0; i < FEATURE_COUNT; i += 1) {
      xty[i] += x[i] * row.actualCount;
      for (let j = 0; j < FEATURE_COUNT; j += 1) {
        xtx[i][j] += x[i] * x[j];
      }
    }
  }

  return solve(xtx, xty);
}

function predict(weights, row) {
  return encode(row).reduce((sum, value, i) => sum + value * weights[i], 0);
}

module.exports = { fit, predict, encode, FEATURE_COUNT };
