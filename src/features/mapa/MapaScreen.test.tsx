import { act, fireEvent, screen, within } from '@testing-library/react-native';

import { marcarVisto } from '@/db/repositories/paisesVistos';
import { createTestDb } from '@/db/testing/createTestDb';
import { renderWithProviders } from '@/testing/renderWithProviders';
import { router } from '@/testing/router';

import { MapaScreen } from './MapaScreen';

jest.mock('expo-router', () => jest.requireActual('@/testing/router').mockExpoRouter());

const layout = (width: number, height: number, y = 0) => ({
  nativeEvent: { layout: { x: 0, y, width, height } },
});

describe('MapaScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows the app name, how many countries were seen and the six continents', async () => {
    const db = createTestDb();
    marcarVisto(db, 'JPN', 1000);
    marcarVisto(db, 'BRA', 2000);
    marcarVisto(db, 'GRL', 3000);
    await renderWithProviders(<MapaScreen />, { db });

    expect(screen.getByText('NEXT COUNTRY')).toBeOnTheScreen();
    // Greenland is marked, but is not one of the 195.
    expect(screen.getByTestId('resumo-vistos')).toHaveTextContent('2');
    expect(screen.getByText('de 195 países vistos')).toBeOnTheScreen();
    expect(screen.getByText('1% do mundo · faltam 193')).toBeOnTheScreen();
    expect(screen.getByTestId('continente-asia')).toHaveTextContent(/Ásia.*1 de 47/);
    expect(screen.getByTestId('continente-america-sul')).toHaveTextContent(/1 de 12/);
    expect(screen.getByTestId('continente-africa')).toHaveTextContent(/0 de 54/);
  });

  it('draws the globe once it knows how much room it has', async () => {
    await renderWithProviders(<MapaScreen />);
    expect(screen.queryByTestId('globe')).toBeNull();

    await fireEvent(screen.getByTestId('mapa-screen'), 'layout', layout(360, 635));
    await fireEvent(screen.getByTestId('globe-box'), 'layout', layout(360, 230, 140));

    expect(screen.getByTestId('globe')).toBeOnTheScreen();
  });

  it('opens the continent screen from the draw button and the list from the magnifier', async () => {
    await renderWithProviders(<MapaScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Sortear próximo país' }));
    expect(router.push).toHaveBeenCalledWith('/sortear');

    await fireEvent.press(screen.getByRole('button', { name: 'Buscar país' }));
    expect(router.navigate).toHaveBeenCalledWith({ pathname: '/paises', params: { busca: '1' } });
  });

  it('shows the card of a country asked for, marks it and unmarks it', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />);

    await act(async () => pedir({ tipo: 'pais', id: 'JPN' }));

    expect(screen.getByTestId('pais-nome')).toHaveTextContent('JAPÃO');
    expect(screen.getByText('Tóquio')).toBeOnTheScreen();
    expect(within(screen.getByTestId('pais-sheet')).getByText('Ásia')).toBeOnTheScreen();
    expect(screen.queryByText(/Visto em/)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    expect(screen.getByText(/^Visto em \d+ de .+ de \d{4}$/)).toBeOnTheScreen();
    expect(screen.getByTestId('resumo-vistos')).toHaveTextContent('1');

    await fireEvent.press(screen.getByRole('button', { name: 'Desmarcar como visto' }));
    expect(screen.queryByText(/Visto em/)).toBeNull();
    expect(screen.getByTestId('resumo-vistos')).toHaveTextContent('0');

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar o cartão' }));
    expect(screen.queryByTestId('pais-sheet')).toBeNull();
  });

  it('says a territory does not count', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />);

    await act(async () => pedir({ tipo: 'pais', id: 'GRL' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));

    expect(screen.getByText(/não entra na conta dos 195 países/)).toBeOnTheScreen();
    expect(screen.getByTestId('resumo-vistos')).toHaveTextContent('0');
  });

  it('spins towards a country of the continent asked for when a draw is requested', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />);

    await act(async () => pedir({ tipo: 'sorteio', filtro: 'oceania' }));

    expect(screen.getByText('SORTEANDO…')).toBeOnTheScreen();
    expect(screen.getByText('Na Oceania')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar e voltar ao globo' }));
    expect(screen.queryByText('SORTEANDO…')).toBeNull();
  });
});
