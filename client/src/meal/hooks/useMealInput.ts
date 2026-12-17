import { useState } from 'react';
import type { MealInputProps, Mode } from '../types/meal.types';

export function useMealInput({ locked, busy, clear }: MealInputProps) {
  const [mode, setMode] = useState<Mode>('text');
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<File>();
  const disabled = locked || busy;

  function update<T>(setter: (value: T) => void, value: T) {
    if (disabled) return;
    setter(value);
    clear();
  }

  return {
    disabled, mode, text, photo,
    input: mode === 'photo' ? photo : text.trim(),
    select: (value: Mode) => { if (mode !== value) update(setMode, value); },
    describe: (value: string) => update(setText, value),
    choose: (value?: File) => update(setPhoto, value),
  };
}
