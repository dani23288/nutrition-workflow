import type { Diary } from '../../diary/types/diary.types';

export type JournalView = 'log' | 'review' | 'diary';
export type JournalProps = { diary: Diary };
export type JournalHeaderProps = {
  navigation?: {
    view: JournalView;
    pending: boolean;
    openLog: () => void;
    openDiary: () => void;
    signOut: () => void;
  };
};
