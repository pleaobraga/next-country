import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { listarVistos, marcarVisto } from '@/db/repositories/paisesVistos';
import { guardarPreferencia } from '@/db/repositories/preferencias';
import { createTestDb } from '@/db/testing/createTestDb';
import { mockAndroidBack } from '@/testing/androidBack';
import { renderWithProviders } from '@/testing/renderWithProviders';
import { router } from '@/testing/router';

import { MapaScreen } from './MapaScreen';

jest.mock('expo-router', () => jest.requireActual('@/testing/router').mockExpoRouter());

const layout = (width: number, height: number) => ({
  nativeEvent: { layout: { x: 0, y: 0, width, height } },
});

describe('MapaScreen', () => {
  beforeEach(() => jest.clearAllMocks());
  afterEach(() => jest.restoreAllMocks());

  it('shows the app name, the list button and the draw button, and no numbers', async () => {
    const db = createTestDb();
    marcarVisto(db, 'JPN', 1000);
    await renderWithProviders(<MapaScreen />, { db });

    expect(screen.getByRole('button', { name: 'Abrir a lista de países' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Escolher o continente' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Sortear próximo país' })).toBeOnTheScreen();
    expect(screen.getByText('NEXT COUNTRY')).toBeOnTheScreen();
    // The count, the legend and the continents left this screen.
    expect(screen.queryByTestId('resumo-vistos')).toBeNull();
    expect(screen.queryByText('POR CONTINENTE')).toBeNull();
    expect(screen.queryByText('Já vi')).toBeNull();
    expect(screen.queryByTestId('mapa-buscar')).toBeNull();
  });

  it('tells what to do first while no country is marked', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />);
    const dica = 'Toque num país para marcar os que você já viu.';
    expect(screen.getByText(dica)).toBeOnTheScreen();

    await act(async () => pedir({ tipo: 'pais', id: 'JPN' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Fechar o cartão' }));

    expect(screen.queryByText(dica)).toBeNull();
  });

  it('leaves the drawing of the hint out with large text, which needs its room', async () => {
    const window = Dimensions.get('window');
    const display = Dimensions.get('screen');
    const setFontScale = (fontScale: number) =>
      act(async () => Dimensions.set({ window: { ...window, fontScale }, screen: display }));
    // Icons are hidden from the screen reader, and so from the usual queries.
    const icone = () => screen.queryByTestId('dica-icone', { includeHiddenElements: true });
    await setFontScale(1);
    await renderWithProviders(<MapaScreen />);
    expect(icone()).not.toBeNull();

    await setFontScale(2);
    expect(screen.getByTestId('dica-inicial')).toBeOnTheScreen();
    expect(icone()).toBeNull();
    await setFontScale(window.fontScale);
  });

  it('gives its place to the next country', async () => {
    const db = createTestDb();
    guardarPreferencia(db, 'proximo', 'MDG');
    await renderWithProviders(<MapaScreen />, { db });

    expect(screen.queryByTestId('dica-inicial')).toBeNull();
    expect(screen.getByTestId('proximo-pais')).toBeOnTheScreen();
  });

  it('draws the globe once it knows how much room it has', async () => {
    await renderWithProviders(<MapaScreen />);
    expect(screen.queryByTestId('globe')).toBeNull();

    await fireEvent(screen.getByTestId('mapa-screen'), 'layout', layout(360, 699));

    expect(screen.getByTestId('globe')).toBeOnTheScreen();
  });

  it('opens the continent screen from the draw button and the list from its button', async () => {
    await renderWithProviders(<MapaScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Sortear próximo país' }));
    expect(router.navigate).toHaveBeenCalledWith('/sortear');

    await fireEvent.press(screen.getByTestId('mapa-lista'));
    // `navigate`, not `push`: the second touch of a double tap must not open a second list.
    expect(router.navigate).toHaveBeenLastCalledWith('/paises');
    expect(router.push).not.toHaveBeenCalled();
  });

  it("picks a continent from the globe button's menu and marks the button", async () => {
    await renderWithProviders(<MapaScreen />);
    const button = screen.getByTestId('mapa-continente');
    expect(button).not.toBeSelected();
    expect(screen.queryByTestId('menu-continente-europa')).toBeNull();

    await fireEvent.press(button);
    expect(screen.getByTestId('menu-continente-todos')).toBeChecked();

    await fireEvent.press(screen.getByTestId('menu-continente-europa'));
    expect(screen.queryByTestId('menu-continente-europa')).toBeNull();
    expect(screen.getByTestId('mapa-continente')).toBeSelected();

    await fireEvent.press(screen.getByTestId('mapa-continente'));
    expect(screen.getByTestId('menu-continente-europa')).toBeChecked();
  });

  it('keeps drawing the globe with a continent picked', async () => {
    await renderWithProviders(<MapaScreen />);
    await fireEvent(screen.getByTestId('mapa-screen'), 'layout', layout(360, 699));

    await fireEvent.press(screen.getByTestId('mapa-continente'));
    await fireEvent.press(screen.getByTestId('menu-continente-africa'));

    expect(screen.getByTestId('globe')).toBeOnTheScreen();
    expect(screen.getByTestId('mapa-continente')).toBeSelected();
  });

  it('goes back to every continent', async () => {
    await renderWithProviders(<MapaScreen />);
    await fireEvent.press(screen.getByTestId('mapa-continente'));
    await fireEvent.press(screen.getByTestId('menu-continente-asia'));

    await fireEvent.press(screen.getByTestId('mapa-continente'));
    await fireEvent.press(screen.getByTestId('menu-continente-todos'));

    expect(screen.getByTestId('mapa-continente')).not.toBeSelected();
  });

  it('closes the continent menu touched outside, and when a draw is asked for', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />);

    await fireEvent.press(screen.getByTestId('mapa-continente'));
    await fireEvent.press(screen.getByTestId('menu-fundo'));
    expect(screen.queryByTestId('menu-continente-todos')).toBeNull();

    await fireEvent.press(screen.getByTestId('mapa-continente'));
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'todos' }));
    expect(screen.queryByTestId('menu-continente-todos')).toBeNull();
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

    // The second touch of a double tap lands on the button that took its place: it is ignored.
    await fireEvent.press(screen.getByRole('button', { name: 'Desmarcar como visto' }));
    expect(screen.getByText(/Visto em/)).toBeOnTheScreen();

    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 1100);
    await fireEvent.press(screen.getByRole('button', { name: 'Desmarcar como visto' }));
    expect(screen.queryByText(/Visto em/)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar o cartão' }));
    expect(screen.queryByTestId('pais-sheet')).toBeNull();
  });

  it('changes the day a country was seen from its card, and says the year of the population', async () => {
    const db = createTestDb();
    marcarVisto(db, 'JPN', new Date(2024, 10, 3, 20).getTime());
    const { pedir } = await renderWithProviders(<MapaScreen />, { db });
    await act(async () => pedir({ tipo: 'pais', id: 'JPN' }));
    expect(screen.getByText('POPULAÇÃO EM 2019')).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Visto em 3 de novembro de 2024. Trocar a data' }),
    );
    await fireEvent.press(screen.getByTestId('dia-9'));
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(screen.queryByTestId('data-dialog')).toBeNull();
    expect(screen.getByText('Visto em 9 de novembro de 2024')).toBeOnTheScreen();
    expect(listarVistos(db).get('JPN')).toBe(new Date(2024, 10, 9, 12).getTime());
  });

  it("closes the calendar, and not the card, on Android's back", async () => {
    const back = mockAndroidBack();
    const db = createTestDb();
    marcarVisto(db, 'JPN', 1000);
    const { pedir } = await renderWithProviders(<MapaScreen />, { db });
    await act(async () => pedir({ tipo: 'pais', id: 'JPN' }));
    await fireEvent.press(screen.getByTestId('pais-data'));

    await act(async () => void back());
    expect(screen.queryByTestId('data-dialog')).toBeNull();
    expect(screen.getByTestId('pais-sheet')).toBeOnTheScreen();
  });

  it('says a territory does not count', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />);

    await act(async () => pedir({ tipo: 'pais', id: 'GRL' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));

    expect(screen.getByText(/não entra na conta dos 195 países/)).toBeOnTheScreen();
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
