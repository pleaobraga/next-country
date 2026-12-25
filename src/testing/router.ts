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

type Tela = { sair: () => void; voltar: () => void };
const telas = new Set<Tela>();

/** Covers the screen under test with another one, and uncovers it: what `useFocusEffect` hears. */
export const foco = {
  sair: () => telas.forEach((tela) => tela.sair()),
  voltar: () => telas.forEach((tela) => tela.voltar()),
};

export function mockExpoRouter() {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    useRouter: () => router,
    useLocalSearchParams: () => params.current,
    useFocusEffect: (effect: () => void | (() => void)) =>
      useEffect(() => {
        let limpar = effect();
        const tela: Tela = {
          sair: () => {
            limpar?.();
            limpar = undefined;
          },
          voltar: () => {
            limpar = effect();
          },
        };
        telas.add(tela);
        return () => {
          telas.delete(tela);
          limpar?.();
        };
      }, [effect]),
  };
}
