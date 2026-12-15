import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function App() {
  const [status, setStatus] = useState('Checking API…');

  async function checkHealth() {
    setStatus('Checking API…');
    try {
      const response = await fetch('/api/health', {
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok || (await response.json()).status !== 'ok') {
        throw new Error('Unexpected health response');
      }
      setStatus('API connected');
    } catch {
      setStatus('API unavailable. Start the server and retry.');
    }
  }

  useEffect(() => { void checkHealth(); }, []);

  return (
    <main>
      <small>DEVELOPMENT</small>
      <h1>Nutrition Workflow</h1>
      <p role="status">{status}</p>
      <button disabled={status === 'Checking API…'} onClick={checkHealth}>
        Check again
      </button>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
