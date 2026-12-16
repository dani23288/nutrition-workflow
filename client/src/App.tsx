import { ApiStatus } from './components/ApiStatus';
import { DiaryPanel } from './diary/DiaryPanel';
import { useDiary } from './diary/useDiary';
import { MealInput } from './meal/MealInput';
import { ReviewMeal } from './meal/ReviewMeal';
import { readyMessage } from './meal/meal.utils';
import { useMealAnalysis } from './meal/useMealAnalysis';

export function App() {
  const diary = useDiary();
  const workflow = useMealAnalysis(diary);
  const signedIn = Boolean(diary.authorization);
  const { estimate, saveState } = workflow;

  return (
    <main>
      <header>
        <div className="brand"><span className="sprout" aria-hidden="true" />Nutrition Workflow</div>
      </header>
      <h1>What did you eat?</h1>
      <p>Describe your meal or add a photo to estimate ingredients and portions.</p>
      <MealInput {...workflow} />
      <div role="status" className="sr-only">
        {estimate && saveState.status !== 'saved' && readyMessage(estimate.items.length)}
      </div>
      {estimate && <ReviewMeal {...workflow} estimate={estimate} signedIn={signedIn} />}
      <DiaryPanel signedIn={signedIn} state={diary.state} signIn={diary.signIn} signOut={diary.signOut}
        refresh={diary.refresh} saving={saveState.status === 'saving'} />
      <ApiStatus />
    </main>
  );
}
