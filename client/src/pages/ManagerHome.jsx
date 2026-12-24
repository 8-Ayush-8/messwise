import { useCallback } from 'react';
import { getForecast, listAttendance } from '../api/manager';
import { rsvpSummary } from '../api/rsvp';
import AttendanceForm from '../components/AttendanceForm';
import ForecastChart from '../components/ForecastChart';
import LoadState from '../components/LoadState';
import MealForecast from '../components/MealForecast';
import WasteChart from '../components/WasteChart';
import { accuracySentence } from '../utils/accuracy';
import { addDays, dayLabel, todayInKolkata } from '../utils/date';
import { MEAL_TYPES } from '../utils/meals';
import { useLoad } from '../utils/useLoad';

async function loadDay(date) {
  const [summary, ...forecasts] = await Promise.all([
    rsvpSummary(date),
    ...MEAL_TYPES.map((mealType) => getForecast(date, mealType)),
  ]);
  return { date, summary, forecasts };
}

function Accuracy({ forecast }) {
  if (!forecast) {
    return <p className="hint">Not enough data to measure accuracy yet.</p>;
  }
  return (
    <>
      <p>{accuracySentence(forecast)}</p>
      <dl>
        <dt>Regression average error (MAE)</dt>
        <dd>{forecast.mae.regression} students</dd>
        <dt>Recent average error (MAE)</dt>
        <dd>{forecast.mae.baseline} students</dd>
      </dl>
      <ForecastChart rows={forecast.testRows} />
    </>
  );
}

export default function ManagerHome() {
  const today = todayInKolkata();

  const loadForecasts = useCallback(
    () => Promise.all([loadDay(today), loadDay(addDays(today, 1))]),
    [today]
  );
  const forecasts = useLoad(loadForecasts);

  const loadLogs = useCallback(() => listAttendance(addDays(today, -29), today), [today]);
  const logs = useLoad(loadLogs);

  const refresh = () => {
    forecasts.reload();
    logs.reload();
  };

  return (
    <div className="stack">
      <h1>Manager dashboard</h1>

      <LoadState {...forecasts}>
        {(days) => (
          <>
            {days.map(({ date, summary, forecasts: meals }, index) => (
              <section className="panel" key={date}>
                <h2>
                  {index === 0 ? 'Today' : 'Tomorrow'}, {dayLabel(date)}
                </h2>
                <div className="meals">
                  {MEAL_TYPES.map((mealType, i) => (
                    <MealForecast
                      key={mealType}
                      mealType={mealType}
                      yes={summary.yes[mealType]}
                      answered={summary.answered[mealType]}
                      capacity={summary.capacity}
                      forecast={meals[i]}
                    />
                  ))}
                </div>
              </section>
            ))}
            <section className="panel">
              <h2>How accurate is the forecast?</h2>
              {/* Tomorrow's forecast has every log up to today. */}
              <Accuracy forecast={days[1].forecasts.find((f) => f.enoughData)} />
            </section>
          </>
        )}
      </LoadState>

      <section className="panel">
        <h2>Food waste</h2>
        <LoadState {...logs}>{(data) => <WasteChart logs={data} />}</LoadState>
      </section>

      <section className="panel">
        <h2>Log attendance and waste</h2>
        <AttendanceForm capacity={forecasts.data?.[0].summary.capacity} onSaved={refresh} />
      </section>
    </div>
  );
}
