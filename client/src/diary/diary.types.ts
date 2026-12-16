import type { SavedMeal } from '../../../shared/diary/diary.types';
import type { useDiary } from './useDiary';

export type DiaryState =
  | { status: 'loading' | 'disabled' }
  | { status: 'signedOut'; error?: string }
  | { status: 'signedIn'; meals: readonly SavedMeal[] }
  | { status: 'error'; error: string };

export type Diary = ReturnType<typeof useDiary>;
export type DiaryPanelProps = Pick<Diary, 'state' | 'signIn' | 'signOut' | 'refresh'> & { saving: boolean; signedIn: boolean };
export type SignInProps = Pick<Diary, 'signIn'>;
