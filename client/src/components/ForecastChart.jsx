import {
  CartesianGrid,
  Label,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { shortDay } from '../utils/date';
import { MEAL_LABELS } from '../utils/meals';

// Each line has its own dash pattern, so colour is not the only difference.
const LINES = [
  { key: 'actual', name: 'Actual', stroke: '#1f6f54' },
  { key: 'regression', name: 'Regression', stroke: '#a84b12', dash: '6 3' },
  { key: 'baseline', name: 'Recent average', stroke: '#3f5a99', dash: '2 3' },
];

export default function ForecastChart({ rows }) {
  if (rows.length === 0) return <p className="hint">No test results to show yet.</p>;

  const data = rows.map((row) => ({
    ...row,
    label: `${shortDay(row.date)} ${MEAL_LABELS[row.mealType][0]}`,
  }));

  return (
    <figure>
      <figcaption>Students per meal on the test days (B, L, D = meal)</figcaption>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 24, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="label" minTickGap={16}>
            <Label value="Meal date" position="bottom" />
          </XAxis>
          <YAxis width={48}>
            <Label value="Students" angle={-90} position="insideLeft" />
          </YAxis>
          <Tooltip />
          <Legend verticalAlign="top" />
          {LINES.map((line) => (
            <Line
              key={line.key}
              dataKey={line.key}
              name={line.name}
              stroke={line.stroke}
              strokeDasharray={line.dash}
              strokeWidth={2}
              dot={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
      <details>
        <summary>Show as a table</summary>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Meal</th>
                {LINES.map((line) => (
                  <th scope="col" key={line.key}>
                    {line.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={`${row.date} ${row.mealType}`}>
                  <th scope="row">{row.label}</th>
                  {LINES.map((line) => (
                    <td key={line.key}>{row[line.key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
