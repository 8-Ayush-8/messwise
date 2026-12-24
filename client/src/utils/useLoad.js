import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from './errorMessage';

// Runs "load" and tracks loading and errors. "load" must be stable
// (defined outside the component or wrapped in useCallback).
export function useLoad(load) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    // Old data stays on screen while it is being refreshed.
    setState((old) => ({ ...old, error: '', loading: true }));

    load()
      .then((data) => {
        if (!cancelled) setState({ data, error: '', loading: false });
      })
      .catch((error) => {
        if (!cancelled) setState({ data: null, error: errorMessage(error), loading: false });
      });

    return () => {
      cancelled = true;
    };
  }, [load, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, reload };
}
