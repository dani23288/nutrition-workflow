import { useCallback, useEffect, useRef, useState } from 'react';
import { loadDiary, MealError } from '../api/meal-api';
import { credentials } from '../api/meal-api.utils';
import type { DiaryState } from './diary.types';
import { loadError, signInError } from './diary.consts';
import { localDay } from './local-day.utils';

export function useDiary() {
  const [state, setState] = useState<DiaryState>({ status: 'loading' });
  const [authorization, setAuthorization] = useState('');
  const pending = useRef<AbortController | null>(null);
  const day = useRef(0);

  function signOut(error?: string) {
    pending.current?.abort();
    setAuthorization('');
    setState({ status: 'signedOut', error });
  }

  const load = useCallback(async (credential: string) => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const { midnight, query } = localDay(new Date());
    day.current = midnight;
    setState({ status: 'loading' });
    try {
      const meals = await loadDiary(credential, query, controller.signal);
      if (controller.signal.aborted) return;
      setAuthorization(credential);
      setState({ status: 'signedIn', meals });
    } catch (problem) {
      if (controller.signal.aborted) return;
      if (problem instanceof MealError && problem.disabled) {
        setAuthorization('');
        setState({ status: 'disabled' });
      } else if (problem instanceof MealError && problem.status === 401) {
        signOut(credential ? signInError : undefined);
      } else {
        setState({ status: 'error', error: problem instanceof MealError ? problem.message : loadError });
      }
    }
  }, []);

  useEffect(() => {
    void load('');
    return () => pending.current?.abort();
  }, [load]);

  useEffect(() => {
    if (state.status !== 'signedIn' && !(state.status === 'error' && authorization)) return;
    function checkDay() {
      if (day.current !== localDay(new Date()).midnight) void load(authorization);
    }
    function onVisibility() {
      if (document.visibilityState === 'visible') checkDay();
    }
    const timer = window.setTimeout(checkDay, Math.max(0, day.current - Date.now()));
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [state, authorization, load]);

  return {
    state, authorization, signOut,
    signIn: (data: FormData) => load(credentials(data)),
    refresh: () => load(authorization),
  };
}
