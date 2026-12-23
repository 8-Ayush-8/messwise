// Mean Absolute Error: the average size of the prediction mistakes.
function meanAbsoluteError(actual, predicted) {
  if (actual.length === 0 || actual.length !== predicted.length) {
    throw new Error('actual and predicted must be non-empty and the same length');
  }
  const total = actual.reduce((sum, value, i) => sum + Math.abs(value - predicted[i]), 0);
  return total / actual.length;
}

module.exports = { meanAbsoluteError };
