import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

type Ingredient = {
  name: string;
  originalText: string | null;
  grams: number | null;
  amountSource: 'stated' | 'estimated' | 'unknown';
  confidence: 'high' | 'medium' | 'low';
  needsClarification: boolean;
};

function ApiStatus() {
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
    <div className="health">
      <span role="status">{status}</span>
      <button disabled={status === 'Checking API…'} onClick={checkHealth}
        title="Check again" aria-label="Check again">
        ↻
      </button>
    </div>
  );
}

function Ingredients({ items }: { items: Ingredient[] }) {
  return (
    <section aria-label="Ingredients">
      <h2>Ingredients</h2>
      <ul>
        {items.map((item, index) => (
          <li key={index}>
            <div>
              <strong>{item.name}</strong>
              {item.originalText && <small dir="auto">{item.originalText}</small>}
            </div>
            <div className="amount">
              {item.grams === null ? 'Amount unknown' : <strong>{item.grams} g</strong>}
              <small className={item.needsClarification ? 'review' : ''}>
                {item.grams === null ? 'Add a portion to your description' :
                  item.amountSource === 'estimated' ? 'Estimated' : 'Stated'}
                {item.confidence === 'low' && item.grams !== null && ' · Check amount'}
              </small>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function App() {
  const [mode, setMode] = useState<'text' | 'photo'>('text');
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<File>();
  const [preview, setPreview] = useState('');
  const [items, setItems] = useState<Ingredient[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!photo) return;
    // Preview locally before submission and release the previous image on replacement.
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  // An estimate belongs to a specific input. Discard it when the user edits
  // that input or switches between the text and photo drafts.
  function clearResult() {
    setError('');
    setItems([]);
  }

  async function analyze(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    clearResult();
    const body = new FormData();
    if (mode === 'photo' && photo) {
      if (photo.size > 8 * 1024 * 1024) {
        setError('Choose a photo up to 8 MB.');
        return;
      }
      body.append('photo', photo);
    } else {
      body.append('text', text.trim());
    }
    setBusy(true);
    try {
      // Give the API time to return its own timeout message after Gemini's 30-second limit.
      const response = await fetch('/api/meals/extract', {
        method: 'POST', body, signal: AbortSignal.timeout(35_000),
      });
      const data = await response.json();
      if (response.ok && Array.isArray(data.items)) {
        setItems(data.items);
      } else {
        setError(data.message || 'Could not analyze this meal. Please try again.');
      }
    } catch {
      setError('Could not reach the API. Check the server and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <header>
        <div className="brand"><span className="sprout" />Nutrition Workflow</div>
        <ApiStatus />
      </header>
      <h1>What did you eat?</h1>
      <p>Describe your meal or add a photo to estimate ingredients and portions.</p>
      <form onSubmit={analyze}>
        <fieldset disabled={busy}>
          <div className="switch" role="group" aria-label="Meal input">
            {(['text', 'photo'] as const).map(option => (
              <button type="button" key={option} aria-pressed={mode === option}
                onClick={() => {
                  if (option === mode) return;
                  setMode(option);
                  clearResult();
                }}>
                {option === 'text' ? 'Description' : 'Photo'}
              </button>
            ))}
          </div>
          {mode === 'text' ? (
            <textarea dir="auto" aria-label="Meal description" maxLength={2000}
              placeholder="Two eggs, half an avocado and a slice of toast…"
              value={text} onChange={event => {
                setText(event.target.value);
                clearResult();
              }} />
          ) : (
            <label className="upload">
              <input type="file" aria-label="Meal photo"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                onChange={event => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  clearResult();
                  setPreview('');
                  setPhoto(file);
                }} />
              {preview && <img src={preview} alt="" onError={() => setPreview('')} />}
              <strong>{photo ? 'Change photo' : 'Choose a photo'}</strong>
              <small>{photo?.name ?? 'JPEG, PNG, WebP, HEIC or HEIF · Up to 8 MB'}</small>
            </label>
          )}
          <div className="actions">
            <small>{mode === 'text' ? 'English, Hebrew or both' : 'Photo sent to Gemini for analysis'}</small>
            <button className="submit" disabled={mode === 'text' ? !text.trim() : !photo}>
              {busy ? 'Analyzing…' : 'Analyze meal'} <span aria-hidden="true">→</span>
            </button>
          </div>
        </fieldset>
        {error && <p role="alert">{error}</p>}
      </form>
      <div aria-live="polite">
        {items.length > 0 && <Ingredients items={items} />}
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
