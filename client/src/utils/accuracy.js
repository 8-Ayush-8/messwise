// A plain sentence saying which method was closer on the test days.
export function accuracySentence({ mae, better }) {
  if (better === 'tie') {
    return 'Both methods were equally accurate on the test days.';
  }
  const winner = better === 'regression' ? 'The regression' : 'The recent average';
  const loser = better === 'regression' ? 'the recent average' : 'the regression';
  const gap = Math.abs(mae.regression - mae.baseline).toFixed(2);
  return `${winner} is better: on the test days it was closer than ${loser} by ${gap} students per meal on average.`;
}
