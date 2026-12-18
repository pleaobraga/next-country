/**
 * The parts of expo-router the screens use, replaced in screen tests:
 * `jest.mock('expo-router', () => require('@/testing/router').mockExpoRouter())`.
 * `router` records the navigation asked for; `params.current` is what `useLocalSearchParams`
 * returns.
 */
export const router = {
  push: jest.fn(),
  navigate: jest.fn(),
  back: jest.fn(),
  setParams: jest.fn(),
};

export const params: { current: Record<string, string | undefined> } = { current: {} };

export function mockExpoRouter() {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    useRouter: () => router,
    useLocalSearchParams: () => params.current,
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
}
