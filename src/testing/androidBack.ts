import { BackHandler } from 'react-native';

type Listener = Parameters<typeof BackHandler.addEventListener>[1];

/**
 * Stands in for Android's back button in tests. Call it once per test, before rendering: it
 * returns a function that presses back the way Android does, asking the listeners from the last
 * one added to the first, and tells whether one of them took the press (`false`: the app would
 * close).
 */
export function mockAndroidBack(): () => boolean {
  const listeners: Listener[] = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, listener) => {
    listeners.push(listener);
    return {
      remove: () => {
        const at = listeners.indexOf(listener);
        if (at >= 0) listeners.splice(at, 1);
      },
    };
  });
  return () => {
    for (let index = listeners.length - 1; index >= 0; index--) {
      // The app's listeners do not read the event.
      if ((listeners[index] as () => boolean | null | undefined)()) return true;
    }
    return false;
  };
}
