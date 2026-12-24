import {
  Bar,
  BarChart,
  CartesianGrid,
  Label,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { shortDay, toDay } from '../utils/date';

// Adds up the waste of all meals on each day.
export function wastePerDay(logs) {
  const totals = new Map();
  for (const log of logs) {
    const day = toDay(log.date);
    totals.set(day, (totals.get(day) ?? 0) + log.wasteKg);
  }
  return [...totals]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, kg]) => ({ day: shortDay(day), kg: Math.round(kg * 10) / 10 }));
}

export default function WasteChart({ logs }) {
  if (logs.length === 0) return <p className="hint">No food waste logged in the last 30 days.</p>;
  const data = wastePerDay(logs);

  return (
    <figure>
      <figcaption>Food waste per day, last 30 days (kg)</figcaption>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 24, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="day" minTickGap={16}>
            <Label value="Date" position="bottom" />
          </XAxis>
          <YAxis width={48}>
            <Label value="Waste (kg)" angle={-90} position="insideLeft" />
          </YAxis>
          <Tooltip formatter={(value) => [`${value} kg`, 'Waste']} />
          <Bar dataKey="kg" fill="#1f6f54" />
        </BarChart>
      </ResponsiveContainer>
      <details>
        <summary>Show as a table</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Waste (kg)</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.day}>
                <th scope="row">{row.day}</th>
                <td>{row.kg}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
