import { createContext, useContext, useEffect } from 'react';

/** Lets a tab's screen hide the tab bar while something of its own takes the whole screen. */
export const TabBarVisibilityContext = createContext<(hidden: boolean) => void>(() => {});

/** Hides the tab bar while `hidden` is true and this screen is mounted. */
export function useTabBarHidden(hidden: boolean): void {
  const setHidden = useContext(TabBarVisibilityContext);
  useEffect(() => {
    setHidden(hidden);
    return () => setHidden(false);
  }, [hidden, setHidden]);
}
