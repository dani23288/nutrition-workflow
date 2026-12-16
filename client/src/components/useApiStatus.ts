import { useEffect, useState } from 'react';
import { healthAvailable } from '../api/meal-api';

export function useApiStatus() {
  const [unavailable, setUnavailable] = useState(false);

  async function checkHealth() {
    setUnavailable(false);
    try {
      setUnavailable(!await healthAvailable());
    } catch {
      setUnavailable(true);
    }
  }

  useEffect(() => { void checkHealth(); }, []);
  return { unavailable, checkHealth };
}
