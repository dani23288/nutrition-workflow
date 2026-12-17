import { themes } from '../consts/theme.consts';
import type { Theme } from '../types/theme.types';

export function parseTheme(value: string | null): Theme {
  return themes.find(theme => theme === value) ?? 'system';
}
