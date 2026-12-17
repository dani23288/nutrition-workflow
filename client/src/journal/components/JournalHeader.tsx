import { ThemeControl } from '../../theme/components/ThemeControl';
import type { JournalHeaderProps } from '../types/journal.types';

export function JournalHeader({ navigation }: JournalHeaderProps) {
  return (
    <header className="journal-header">
      <div className="wordmark">
        <span className="sprout" aria-hidden="true"><span /></span>
        Nutrition Workflow
      </div>
      {navigation && (
        <nav aria-label="Main" className="journal-nav">
          <button type="button" aria-current={navigation.view !== 'diary' ? 'page' : undefined}
            onClick={navigation.openLog}>Log meal</button>
          <button type="button" aria-current={navigation.view === 'diary' ? 'page' : undefined}
            onClick={navigation.openDiary}>Diary</button>
        </nav>
      )}
      <div className="account">
        <ThemeControl />
        {navigation && <button type="button" onClick={navigation.signOut} disabled={navigation.pending}>Sign out</button>}
      </div>
    </header>
  );
}
