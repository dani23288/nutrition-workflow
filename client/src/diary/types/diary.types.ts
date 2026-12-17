import type { SavedMeal } from '../../../../shared/diary/diary.types';
import type { useDiary } from '../hooks/useDiary';

export type DiaryState =
  | { status: 'loading' | 'disabled' | 'signingIn' }
  | { status: 'signedOut'; error?: string }
  | { status: 'signedIn'; meals: readonly SavedMeal[] }
  | { status: 'error'; error: string; meals: readonly SavedMeal[] };

export type Diary = ReturnType<typeof useDiary>;
export type DiaryPanelProps = Pick<Diary, 'state' | 'date' | 'refresh'> & { preview?: boolean; confirmation?: string };
export type SignInProps = Pick<Diary, 'signIn'> & { pending: boolean; error?: string };
export type DiaryRead = { start: number; meals: readonly SavedMeal[] };
export type DiaryEntryProps = { meal: SavedMeal };
