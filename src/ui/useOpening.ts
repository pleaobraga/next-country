import { useCallback, useEffect, useRef } from 'react';

/** How long a screen takes to come in, in ms, with a little to spare for the finger. */
const OPENING = 500;

/**
 * Tells whether the screen is still coming in. A button that lies where the one that opened the
 * screen was must do nothing until then: the second touch of a double tap lands on it.
 */
export function useOpening(): () => boolean {
  const openedAt = useRef(0);
  useEffect(() => {
    openedAt.current = Date.now();
  }, []);
  return useCallback(() => Date.now() - openedAt.current < OPENING, []);
}
