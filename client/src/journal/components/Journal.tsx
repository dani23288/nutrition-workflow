import { DiaryPanel } from '../../diary/components/DiaryPanel';
import { diaryDate } from '../../diary/utils/diary.utils';
import { MealInput } from '../../meal/components/MealInput';
import { ReviewMeal } from '../../meal/components/ReviewMeal';
import { labels } from '../../meal/consts/meal.consts';
import { quotaLabel } from '../../meal/utils/meal.utils';
import { JournalHeader } from './JournalHeader';
import { useJournal } from '../hooks/useJournal';
import { useScreenFocus } from '../hooks/useScreenFocus';
import type { JournalProps } from '../types/journal.types';

export function Journal({ diary }: JournalProps) {
  const journal = useJournal(diary);
  const { view, workflow, composer } = journal;
  const main = useScreenFocus(view);
  const { quota, review, busy, locked } = workflow;
  const quotaReached = quota?.remaining === 0;
  const diaryProps = { state: diary.state, date: diary.date, refresh: diary.refresh };

  return (
    <>
      <JournalHeader navigation={{
        view, openLog: journal.openLog, openDiary: journal.openDiary,
        pending: busy || locked, signOut: () => diary.signOut(),
      }} />
      <main className="journal-main" data-view={view} ref={main}>
        {view === 'log' && (
          <section aria-labelledby="composer-heading">
            <p className="log-date subtle">{diaryDate(diary.date)}</p>
            <h1 id="composer-heading" tabIndex={-1} data-screen-heading>What did<br />you eat?</h1>
            {review ? (
              <div className="draft-actions">
                <button type="button" className="primary" onClick={journal.resume}>Resume meal</button>
                <button type="button" disabled={locked} onClick={journal.discard}>Discard meal</button>
              </div>
            ) : (
              <MealInput busy={busy} error={workflow.error} quotaReached={quotaReached} analyze={journal.analyze}
                composer={{
                  ...composer,
                  describe: value => { workflow.clearError(); composer.describe(value); },
                  choose: value => { workflow.clearError(); composer.choose(value); },
                }} />
            )}
          </section>
        )}
        {view === 'review' && review && <ReviewMeal {...workflow} review={review} back={journal.openLog} save={journal.save} />}
        {view !== 'diary' && quota !== undefined && (
          <div className="quota subtle">
            <p role="status">{quotaReached ? `${labels.quotaReached} ${quotaLabel(quota)}.` : quotaLabel(quota)}</p>
            {(quotaReached || quota === null) && <button type="button" onClick={workflow.refreshQuota}>Check allowance</button>}
          </div>
        )}
        {view === 'diary' && <DiaryPanel {...diaryProps} confirmation={journal.confirmation} />}
        {view === 'log' && <DiaryPanel {...diaryProps} preview />}
      </main>
    </>
  );
}
