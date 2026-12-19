import { act, fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/testing/renderWithProviders';

import { MapaScreen } from './MapaScreen';

jest.mock('expo-router', () => jest.requireActual('@/testing/router').mockExpoRouter());

/** What the next touch on the globe lands on: a country's id, or `null` for the sea. */
const mockTouch: { on: string | null; interactive: boolean } = { on: null, interactive: true };

// Which country is under a finger is geometry, tested on its own. Here the globe is a plain
// button that reports the touch the test chose.
jest.mock('@/features/globo/Globe', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { Pressable } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    ...jest.requireActual<typeof import('@/features/globo/Globe')>('@/features/globo/Globe'),
    Globe: ({
      interactive,
      onTap,
    }: {
      interactive: boolean;
      onTap: (id: string | null) => void;
    }) => {
      mockTouch.interactive = interactive;
      return createElement(Pressable, { testID: 'globe', onPress: () => onTap(mockTouch.on) });
    },
  };
});

const touch = async (on: string | null) => {
  mockTouch.on = on;
  await fireEvent.press(screen.getByTestId('globe'));
};

async function renderMap() {
  const result = await renderWithProviders(<MapaScreen />);
  await fireEvent(screen.getByTestId('mapa-screen'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 699 } },
  });
  return result;
}

describe('MapaScreen: touches on the globe', () => {
  beforeEach(() => jest.clearAllMocks());

  it("opens the card of the country touched, and another one's over it", async () => {
    await renderMap();

    await touch('BRA');
    expect(screen.getByTestId('pais-nome')).toHaveTextContent('BRASIL');
    expect(screen.getByRole('button', { name: 'Voltar ao globo inteiro' })).toBeOnTheScreen();

    await touch('ARG');
    expect(screen.getByTestId('pais-nome')).toHaveTextContent('ARGENTINA');
  });

  it('opens the card of a territory too', async () => {
    await renderMap();

    await touch('GRL');

    expect(screen.getByTestId('pais-nome')).toHaveTextContent('GROENLÂNDIA');
  });

  it('does nothing when the sea is touched on the map', async () => {
    await renderMap();

    await touch(null);

    expect(screen.queryByTestId('pais-sheet')).toBeNull();
    expect(screen.getByTestId('mapa-sortear')).toBeOnTheScreen();
  });

  it('closes the card when the sea, or land that is no country, is touched', async () => {
    await renderMap();

    await touch('BRA');
    await touch(null);
    expect(screen.queryByTestId('pais-sheet')).toBeNull();

    await touch('BRA');
    // Antarctica is drawn on the globe and is not on the list of countries.
    await touch('ATA');
    expect(screen.queryByTestId('pais-sheet')).toBeNull();
  });

  it('goes back to the whole globe from the arrow', async () => {
    await renderMap();
    await touch('BRA');

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar ao globo inteiro' }));

    expect(screen.queryByTestId('pais-sheet')).toBeNull();
    expect(screen.queryByTestId('mapa-voltar')).toBeNull();
  });

  it('keeps the fingers off the globe while the draw spins it, and ignores touches', async () => {
    const { pedir } = await renderMap();
    expect(mockTouch.interactive).toBe(true);

    await act(async () => pedir({ tipo: 'sorteio', filtro: 'todos' }));
    expect(mockTouch.interactive).toBe(false);

    await touch('BRA');
    expect(screen.queryByTestId('pais-sheet')).toBeNull();
    expect(screen.getByText('SORTEANDO…')).toBeOnTheScreen();
  });

  it('opens a country touched with a continent picked, even one outside it', async () => {
    await renderMap();
    await fireEvent.press(screen.getByTestId('mapa-continente'));
    await fireEvent.press(screen.getByTestId('menu-continente-europa'));

    await touch('BRA');
    expect(screen.getByTestId('pais-nome')).toHaveTextContent('BRASIL');

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar o cartão' }));
    expect(screen.getByTestId('mapa-continente')).toBeSelected();
  });
});
