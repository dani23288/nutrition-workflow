import { ApiStatus } from './components/ApiStatus';
import { DiaryPanel } from './diary/DiaryPanel';
import { useDiary } from './diary/useDiary';
import { MealInput } from './meal/components/MealInput';
import { ReviewMeal } from './meal/components/ReviewMeal';
import { quotaLabel, readyMessage } from './meal/utils/meal.utils';
import { useMealAnalysis } from './meal/hooks/useMealAnalysis';

export function App() {
  const diary = useDiary();
  const workflow = useMealAnalysis(diary);
  const signedIn = Boolean(diary.authorization);
  const { review, correction, quota, saveState } = workflow;

  return (
    <main>
      <header>
        <div className="brand"><span className="sprout" aria-hidden="true" />Nutrition Workflow</div>
      </header>
      <h1>What did you eat?</h1>
      <p>Describe your meal or add a photo to estimate ingredients and portions.</p>
      <MealInput {...workflow} />
      {quota !== undefined && <p role="status">{quotaLabel(quota)}</p>}
      <div role="status" className="sr-only">
        {review && saveState.status !== 'saved' && readyMessage(review.items.length)}
      </div>
      {review && <ReviewMeal {...workflow} review={review} signedIn={signedIn} />}
      <DiaryPanel signedIn={signedIn} state={diary.state} signIn={diary.signIn} signOut={diary.signOut}
        refresh={diary.refresh} saving={saveState.status === 'saving' || correction?.status === 'pending'} />
      <ApiStatus />
    </main>
  );
}
