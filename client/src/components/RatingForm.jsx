import { useState } from 'react';
import { saveRating } from '../api/ratings';
import { errorMessage } from '../utils/errorMessage';
import ErrorMessage from './ErrorMessage';

// A 1 to 5 score and an optional comment for one meal.
export default function RatingForm({ date, mealType, saved, label }) {
  const [score, setScore] = useState(saved?.score ?? 0);
  const [comment, setComment] = useState(saved?.comment ?? '');
  const [message, setMessage] = useState(saved ? 'Saved' : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!score) {
      setError('Choose a score from 1 to 5.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await saveRating({ date, mealType, score, comment });
      setMessage('Saved');
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  }

  const edit = (change) => {
    change();
    setMessage('');
  };

  return (
    <form onSubmit={handleSubmit} aria-label={`Rate ${label}`}>
      <fieldset className="scores">
        <legend>Score (1 poor, 5 great)</legend>
        {[1, 2, 3, 4, 5].map((value) => (
          <label key={value}>
            <input
              type="radio"
              name={`score-${date}-${mealType}`}
              checked={score === value}
              onChange={() => edit(() => setScore(value))}
            />
            {value}
          </label>
        ))}
      </fieldset>
      <label className="field">
        <span>Comment (optional)</span>
        <textarea
          rows={2}
          maxLength={500}
          value={comment}
          onChange={(e) => edit(() => setComment(e.target.value))}
        />
      </label>
      <ErrorMessage message={error} />
      <div className="row">
        <button type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Save rating'}
        </button>
        <span className="hint" role="status">
          {message}
        </span>
      </div>
    </form>
  );
}
