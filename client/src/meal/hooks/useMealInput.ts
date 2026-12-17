import { useState } from 'react';
import type { ComposerSource } from '../types/meal-input.types';

export function useMealInput() {
  const [source, setSource] = useState<ComposerSource>({ kind: 'description', text: '' });
  const text = source.kind === 'description' ? source.text : '';
  const photo = source.kind === 'photo' ? source.file : undefined;

  function describe(value: string) {
    setSource(current => current.kind === 'description' ? { kind: 'description', text: value } : current);
  }

  function choose(file?: File) {
    setSource(current => {
      if (current.kind === 'description' && current.text.trim()) return current;
      return file ? { kind: 'photo', file } : { kind: 'description', text: '' };
    });
  }

  function reset() {
    setSource({ kind: 'description', text: '' });
  }

  return { text, photo, describe, choose, reset, input: photo ?? text.trim() };
}
