import { maxDescriptionLength } from '../../../../shared/meal/meal.consts';
import { PhotoInput } from './PhotoInput';
import type { ComposerProps } from '../types/meal.types';

export function MealInput({ composer, busy, error, quotaReached, analyze }: ComposerProps) {
  const { text, photo, input, describe, choose } = composer;
  const hasDescription = Boolean(text.trim());
  return (
    <form className="meal-input" onSubmit={event => {
      event.preventDefault();
      if (input && !busy && !quotaReached) void analyze(input);
    }}>
      <fieldset disabled={busy}>
        <textarea dir="auto" aria-label="Meal description" maxLength={maxDescriptionLength} disabled={!!photo}
          placeholder={photo ? 'Remove the photo to write a description.' : 'Describe your meal…'}
          value={text} onChange={event => describe(event.target.value)} />
        <div className="composer-toolbar">
          <PhotoInput photo={photo} disabled={hasDescription} onChange={choose} />
          <button type="submit" className="primary" disabled={!input || quotaReached}>
            {busy ? 'Analyzing…' : error?.retryable ? 'Retry analysis' : 'Analyze meal'}
          </button>
        </div>
        {hasDescription && (
          <div className="source-guidance subtle">
            <span>Clear the description to add a photo.</span>
            <button type="button" onClick={() => describe('')}>Clear description</button>
          </div>
        )}
      </fieldset>
      {busy && <p className="sr-only" role="status">Analyzing meal…</p>}
      {error && <p role="alert">{error.message}</p>}
    </form>
  );
}
