import { useTheme } from '../hooks/useTheme';

export function ThemeControl() {
  const { theme, chooseTheme } = useTheme();
  return (
    <select aria-label="Theme" value={theme} onChange={event => chooseTheme(event.target.value)}>
      <option value="system">System</option>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
  );
}
