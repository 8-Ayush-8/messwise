import { useState } from 'react';
import { saveRsvp } from '../api/rsvp';
import { errorMessage } from '../utils/errorMessage';
import ErrorMessage from './ErrorMessage';

// Yes / No for one meal. "saved" is the answer already stored, if any.
export default function RsvpButtons({ date, mealType, saved, label }) {
  const [answer, setAnswer] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function choose(status) {
    setBusy(true);
    setError('');
    try {
      const rsvp = await saveRsvp({ date, mealType, status });
      setAnswer(rsvp.status);
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  }

  return (
    <div className="rsvp">
      <div className="choices" role="group" aria-label={`Will you eat ${label}?`}>
        {['yes', 'no'].map((status) => (
          <button
            key={status}
            type="button"
            className={answer === status ? '' : 'secondary'}
            aria-pressed={answer === status}
            disabled={busy}
            onClick={() => choose(status)}
          >
            {status === 'yes' ? 'Yes' : 'No'}
          </button>
        ))}
      </div>
      <p className="hint" role="status">
        {answer ? `Your answer: ${answer === 'yes' ? 'Yes' : 'No'}` : 'Not answered yet'}
      </p>
      <ErrorMessage message={error} />
    </div>
  );
}
