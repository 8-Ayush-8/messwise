import { MEAL_LABELS } from '../utils/meals';

// Warn when fewer than this share of students have answered.
const ENOUGH_ANSWERS = 0.8;

export default function MealForecast({ mealType, yes, answered, capacity, forecast }) {
  return (
    <article className="meal" aria-label={MEAL_LABELS[mealType]}>
      <h4>{MEAL_LABELS[mealType]}</h4>
      <dl>
        <dt>Said yes</dt>
        <dd>{yes} students</dd>
        <dt>Answered</dt>
        <dd>
          {answered} of {capacity}
        </dd>
        {forecast.enoughData && (
          <>
            <dt>Predicted attendance</dt>
            <dd>{Math.round(forecast.prediction.regression)} students</dd>
            <dt>Recent average</dt>
            <dd>{Math.round(forecast.prediction.baseline)} students</dd>
          </>
        )}
      </dl>
      {!forecast.enoughData && <p className="hint">{forecast.message}</p>}
      {answered < capacity * ENOUGH_ANSWERS && (
        <p className="warning">
          <strong>Warning:</strong> fewer than 80% have answered, so the forecast may be too low.
        </p>
      )}
    </article>
  );
}
