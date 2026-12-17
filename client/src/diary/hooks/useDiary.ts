import { useCallback, useEffect, useRef, useState } from 'react';
import type { SavedMeal } from '../../../../shared/diary/diary.types';
import { loadDiary, MealError } from '../../api/meal-api';
import { credentials } from '../../api/meal-api.utils';
import { loadError, sessionExpired, signInError, signInUnavailable } from '../consts/diary.consts';
import type { DiaryRead, DiaryState } from '../types/diary.types';
import { withRecentSaves } from '../utils/diary.utils';
import { localDay } from '../utils/local-day.utils';

export function useDiary() {
  const [state, setState] = useState<DiaryState>({ status: 'loading' });
  const [authorization, setAuthorization] = useState('');
  const [date, setDate] = useState(() => new Date());
  const pending = useRef<AbortController | null>(null);
  const midnight = useRef(0);
  const recent = useRef<DiaryRead>(undefined);
  const cache = useRef<DiaryRead>(undefined);

  const signOut = useCallback((error?: string) => {
    pending.current?.abort();
    recent.current = undefined;
    cache.current = undefined;
    setAuthorization('');
    setState({ status: 'signedOut', error });
  }, []);

  const load = useCallback(async (credential: string, signingIn = false, saved?: SavedMeal) => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const now = new Date();
    const day = localDay(now);
    const dailySaves = recent.current?.start === day.start ? recent.current.meals : [];
    const savedAt = saved ? Date.parse(saved.logged_at) : 0;
    const latest = saved && savedAt >= day.start && savedAt < day.midnight ? [saved, ...dailySaves] : dailySaves;
    recent.current = { start: day.start, meals: latest };
    const cached = cache.current?.start === day.start ? cache.current.meals : [];
    const visible = withRecentSaves(cached, latest);
    midnight.current = day.midnight;
    setDate(now);
    if (signingIn) setState({ status: 'signingIn' });
    else if (visible.length) setState({ status: 'signedIn', meals: visible });
    else setState({ status: 'loading' });
    try {
      const meals = await loadDiary(credential, day.query, controller.signal);
      if (controller.signal.aborted) return;
      const merged = withRecentSaves(meals, latest);
      cache.current = { start: day.start, meals: merged };
      setAuthorization(credential);
      setState({ status: 'signedIn', meals: merged });
    } catch (problem) {
      if (controller.signal.aborted) return;
      if (problem instanceof MealError && problem.disabled) {
        signOut();
        setState({ status: 'disabled' });
      } else if (problem instanceof MealError && problem.status === 401) {
        signOut(signingIn ? signInError : credential ? sessionExpired : undefined);
      } else if (signingIn) {
        setState({ status: 'signedOut', error: signInUnavailable });
      } else {
        setState({ status: 'error', error: problem instanceof MealError ? problem.message : loadError, meals: visible });
      }
    }
  }, [signOut]);

  useEffect(() => {
    void load('');
    return () => pending.current?.abort();
  }, [load]);

  useEffect(() => {
    if (!authorization) return;
    function checkDay() {
      if (midnight.current !== localDay(new Date()).midnight) void load(authorization);
    }
    function onVisibility() {
      if (document.visibilityState === 'visible') checkDay();
    }
    const timer = window.setTimeout(checkDay, Math.max(0, midnight.current - Date.now()));
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [date, authorization, load]);

  return {
    state, date, authorization, signOut,
    signIn: (data: FormData) => load(credentials(data), true),
    refresh: () => load(authorization),
    recordSavedMeal: (meal: SavedMeal) => void load(authorization, false, meal),
  };
}
