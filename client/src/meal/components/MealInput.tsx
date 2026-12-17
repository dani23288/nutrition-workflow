import { maxDescriptionLength } from '../../../../shared/meal/meal.consts';
import { PhotoInput } from './PhotoInput';
import { modes } from '../consts/meal.consts';
import type { MealInputProps } from '../types/meal.types';
import { analysisLabel } from '../utils/meal.utils';
import { useMealInput } from '../hooks/useMealInput';

export function MealInput(props: MealInputProps) {
  const { busy, error, analyze } = props;
  const { mode, text, photo, disabled, input, select, describe, choose } = useMealInput(props);
  return (
    <form className="meal-input" onSubmit={event => {
      event.preventDefault();
      if (input && !disabled) void analyze(input);
    }}>
      <fieldset disabled={disabled}>
        <div className="switch" role="group" aria-label="Meal input">
          {modes.map(option => (
            <button type="button" key={option} aria-pressed={mode === option} onClick={() => select(option)}>
              {option === 'text' ? 'Description' : 'Photo'}
            </button>
          ))}
        </div>
        {mode === 'text' ? (
          <textarea dir="auto" aria-label="Meal description" maxLength={maxDescriptionLength}
            placeholder="Two eggs, half an avocado and a slice of toast…"
            value={text} onChange={event => describe(event.target.value)} />
        ) : <PhotoInput photo={photo} onChange={choose} />}
      </fieldset>
      <div className="actions">
        <small>{mode === 'text' ? 'English, Hebrew or both' : 'Photo sent to Gemini for analysis'}</small>
        <button type="submit" className="submit" disabled={disabled || !input}>
          {analysisLabel(mode, busy, error?.retryable)}
          <span aria-hidden="true">→</span>
        </button>
      </div>
      {busy && <span role="status" className="sr-only">{analysisLabel(mode, true)}</span>}
      {error && <p role="alert">{error.message}</p>}
    </form>
  );
}
