import { useApiStatus } from '../hooks/useApiStatus';

export function ApiStatus() {
  const { unavailable, checkHealth } = useApiStatus();

  return (
    <div className="health" role="status">
      {unavailable && (
        <>
          <span>Meal analysis is temporarily unavailable.</span>
          <button type="button" onClick={checkHealth}>Check connection</button>
        </>
      )}
    </div>
  );
}
