import { useEffect, useRef } from 'react';

export function useScreenFocus(screen: string) {
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    main.current?.querySelector<HTMLElement>('[data-screen-heading]')?.focus();
  }, [screen]);
  return main;
}
