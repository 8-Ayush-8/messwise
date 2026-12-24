import { useState } from 'react';
import { saveAttendance } from '../api/manager';
import { todayInKolkata } from '../utils/date';
import { errorMessage } from '../utils/errorMessage';
import { MEAL_LABELS, MEAL_TYPES } from '../utils/meals';
import ErrorMessage from './ErrorMessage';
import FormField from './FormField';

// capacity is the number of students. It is missing until the summary has
// loaded; the server checks the limit either way.
export default function AttendanceForm({ capacity, onSaved }) {
  const today = todayInKolkata();
  const [date, setDate] = useState(today);
  const [mealType, setMealType] = useState('lunch');
  const [actualCount, setActualCount] = useState('');
  const [wasteKg, setWasteKg] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const log = await saveAttendance({
        date,
        mealType,
        actualCount: Number(actualCount),
        wasteKg: Number(wasteKg),
      });
      setMessage(`Saved. ${log.expectedCount} students had said yes.`);
      setActualCount('');
      setWasteKg('');
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  }

  return (
    <form onSubmit={handleSubmit} aria-label="Log attendance and waste">
      <FormField
        label="Date"
        type="date"
        value={date}
        max={today}
        onChange={(e) => setDate(e.target.value)}
        required
      />
      <label className="field">
        <span>Meal</span>
        <select value={mealType} onChange={(e) => setMealType(e.target.value)}>
          {MEAL_TYPES.map((type) => (
            <option key={type} value={type}>
              {MEAL_LABELS[type]}
            </option>
          ))}
        </select>
      </label>
      <FormField
        label="Students who ate"
        type="number"
        inputMode="numeric"
        min={0}
        max={capacity}
        step={1}
        value={actualCount}
        onChange={(e) => setActualCount(e.target.value)}
        required
      />
      <FormField
        label="Food wasted (kg)"
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        value={wasteKg}
        onChange={(e) => setWasteKg(e.target.value)}
        required
      />
      <ErrorMessage message={error} />
      <p className="hint" role="status">
        {message}
      </p>
      <button type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Save log'}
      </button>
    </form>
  );
}
