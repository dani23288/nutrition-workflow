import { useEffect, useRef, useState } from 'react';
import { photoError } from '../../../../shared/photo/photo-policy.utils';
import type { PhotoProps } from '../types/meal.types';

export function usePhoto({ photo, onChange }: PhotoProps) {
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photo) return;
    // Preview locally before submission and release the previous image on replacement.
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function choose(file?: File) {
    if (!file) return;
    const problem = photoError(file.name, file.type, file.size);
    setError(problem ?? '');
    if (problem) return;
    setPreview('');
    onChange(file);
  }

  function remove() {
    setError('');
    setPreview('');
    onChange(undefined);
    picker.current?.focus();
  }

  return { preview, picker, error, choose, remove, hidePreview: () => setPreview('') };
}
