import ErrorMessage from './ErrorMessage';
import Loading from './Loading';

// Shows loading or an error with a retry button, otherwise the content.
export default function LoadState({ data, error, reload, children }) {
  if (error) {
    return (
      <div className="stack">
        <ErrorMessage message={error} />
        <button type="button" className="secondary" onClick={reload}>
          Try again
        </button>
      </div>
    );
  }
  if (data === null) return <Loading />;
  return children(data);
}
