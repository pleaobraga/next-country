import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { Dimensions, FlatList } from 'react-native';

import { marcarVisto } from '@/db/repositories/paisesVistos';
import { createTestDb } from '@/db/testing/createTestDb';
import type { Db } from '@/db/types';
import { renderWithProviders } from '@/testing/renderWithProviders';
import { router } from '@/testing/router';

import { PaisesScreen } from './PaisesScreen';

jest.mock('expo-router', () => jest.requireActual('@/testing/router').mockExpoRouter());

const seeded = () => {
  const db = createTestDb();
  marcarVisto(db, 'BRA', new Date(2026, 0, 10).getTime());
  marcarVisto(db, 'JPN', new Date(2026, 10, 3).getTime());
  return db;
};

/** Opens the list and lets it finish coming in: until then its menus do not open. */
const abrirLista = async (db?: Db) => {
  await renderWithProviders(<PaisesScreen />, { db });
  const now = Date.now.bind(Date);
  jest.spyOn(Date, 'now').mockImplementation(() => now() + 600);
};
afterEach(() => jest.restoreAllMocks());

const onlySeen = async () => {
  await fireEvent.press(screen.getByTestId('lista-mostrar'));
  await fireEvent.press(screen.getByTestId('menu-mostrar-vistos'));
};

const pickContinent = async (id: string) => {
  await fireEvent.press(screen.getByTestId('lista-continente'));
  await fireEvent.press(screen.getByTestId(`menu-continente-${id}`));
};

describe('PaisesScreen with every country', () => {
  beforeEach(() => jest.clearAllMocks());

  it('lists the 195 countries in alphabetical order, with the seen ones checked', async () => {
    await abrirLista(seeded());

    expect(screen.getByTestId('paises-conta')).toHaveTextContent('195 PAÍSES · ORDEM ALFABÉTICA');
    expect(screen.getByText('Afeganistão')).toBeOnTheScreen();
    expect(screen.getByText('África do Sul')).toBeOnTheScreen();
    // The progress belongs to the list of seen countries.
    expect(screen.queryByTestId('resumo-vistos')).toBeNull();
  });

  it('searches without minding accents and finds territories by name', async () => {
    await abrirLista(seeded());

    await fireEvent.changeText(screen.getByTestId('paises-busca'), 'japao');
    expect(screen.getByTestId('paises-conta')).toHaveTextContent('1 RESULTADO');
    expect(screen.getByRole('button', { name: /^Japão, visto em 3 nov/ })).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByTestId('paises-busca'), 'groen');
    expect(screen.getByRole('button', { name: 'Groenlândia, território' })).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByTestId('paises-busca'), 'xyz');
    expect(screen.getByText('Nenhum país com esse nome.')).toBeOnTheScreen();
  });

  it('filters by continent from its menu', async () => {
    await abrirLista();
    expect(screen.queryByTestId('menu-continente-oceania')).toBeNull();

    await pickContinent('oceania');

    expect(screen.getByTestId('paises-conta')).toHaveTextContent('14 PAÍSES · ORDEM ALFABÉTICA');
    expect(screen.getByText('Austrália')).toBeOnTheScreen();
    expect(screen.queryByText('Afeganistão')).toBeNull();
    expect(screen.queryByTestId('menu-continente-oceania')).toBeNull();
  });

  it('does not open a menu with the second touch of the double tap that opened the list', async () => {
    await renderWithProviders(<PaisesScreen />);

    await fireEvent.press(screen.getByTestId('lista-continente'));

    expect(screen.queryByTestId('menu-continente-todos')).toBeNull();
  });

  it('starts from the top with every search and every filter', async () => {
    const scroll = jest.spyOn(FlatList.prototype, 'scrollToOffset');
    await abrirLista(seeded());
    const toTop = { offset: 0, animated: false };

    scroll.mockClear();
    await pickContinent('africa');
    expect(scroll).toHaveBeenLastCalledWith(toTop);

    scroll.mockClear();
    await onlySeen();
    expect(scroll).toHaveBeenLastCalledWith(toTop);

    scroll.mockClear();
    await fireEvent.changeText(screen.getByTestId('paises-busca'), 'bra');
    expect(scroll).toHaveBeenLastCalledWith(toTop);
  });

  it('shows one menu at a time and closes it when touched outside', async () => {
    await abrirLista();

    await fireEvent.press(screen.getByTestId('lista-mostrar'));
    expect(screen.getByTestId('menu-mostrar-todos')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('lista-continente'));
    expect(screen.queryByTestId('menu-mostrar-todos')).toBeNull();
    expect(screen.getByTestId('menu-continente-todos')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('menu-fundo'));
    expect(screen.queryByTestId('menu-continente-todos')).toBeNull();
  });

  it('takes the country touched to the map', async () => {
    await abrirLista();

    await fireEvent.press(screen.getByText('Albânia'));

    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('goes back from the arrow', async () => {
    await abrirLista();

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar ao globo' }));

    expect(router.back).toHaveBeenCalledTimes(1);
  });
});

describe('PaisesScreen with only the seen countries', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows only the seen countries, the latest first, under the total and the six continents', async () => {
    const db = seeded();
    // Greenland is marked, but is not one of the 195.
    marcarVisto(db, 'GRL', new Date(2026, 5, 1).getTime());
    await abrirLista(db);

    await onlySeen();

    expect(screen.getByTestId('resumo-vistos')).toHaveTextContent('2');
    expect(screen.getByText('de 195 países vistos')).toBeOnTheScreen();
    expect(screen.getByText('1% do mundo · faltam 193')).toBeOnTheScreen();
    expect(screen.getByTestId('continente-asia')).toHaveTextContent(/Ásia.*1 de 47/);
    expect(screen.getByTestId('continente-america-sul')).toHaveTextContent(/1 de 12/);
    expect(screen.getByTestId('continente-africa')).toHaveTextContent(/0 de 54/);
    expect(screen.getByText('MAIS RECENTES PRIMEIRO')).toBeOnTheScreen();

    const rows = screen.getAllByRole('button', { name: /visto em/ });
    expect(rows.map((row) => row.props.accessibilityLabel)).toEqual([
      expect.stringMatching(/^Japão, visto em 3 nov/),
      // It is in the list but not in the count, and says why.
      expect.stringMatching(/^Groenlândia, território, visto em 1 jun/),
      expect.stringMatching(/^Brasil, visto em 10 jan/),
    ]);
    expect(within(screen.getByTestId('pais-GRL')).getByText('território')).toBeOnTheScreen();
    expect(within(screen.getByTestId('pais-JPN')).queryByText('território')).toBeNull();
    expect(screen.queryByText('Afeganistão')).toBeNull();
  });

  it('explains what to do while nothing is marked', async () => {
    await abrirLista();

    await onlySeen();

    expect(screen.getByTestId('resumo-vistos')).toHaveTextContent('0');
    expect(screen.getByText('Você ainda não marcou nenhum país.')).toBeOnTheScreen();
    expect(screen.queryByText('MAIS RECENTES PRIMEIRO')).toBeNull();
  });

  it('hides the progress while searching among the seen', async () => {
    await abrirLista(seeded());
    await onlySeen();

    await fireEvent.changeText(screen.getByTestId('paises-busca'), 'bra');

    expect(screen.queryByTestId('resumo-vistos')).toBeNull();
    expect(screen.getByTestId('paises-conta')).toHaveTextContent('1 RESULTADO');
    expect(screen.getByText('Brasil')).toBeOnTheScreen();
    expect(screen.queryByText('Japão')).toBeNull();

    await fireEvent.changeText(screen.getByTestId('paises-busca'), 'alb');
    expect(screen.getByText('Nenhum país visto com esse nome.')).toBeOnTheScreen();
  });

  it('filters the seen by continent', async () => {
    await abrirLista(seeded());
    await onlySeen();

    await pickContinent('asia');
    expect(screen.getByText('Japão')).toBeOnTheScreen();
    expect(screen.queryByText('Brasil')).toBeNull();

    await pickContinent('africa');
    expect(screen.getByText('Nenhum país visto neste continente.')).toBeOnTheScreen();
  });
});

describe("PaisesScreen with Android's text sizes", () => {
  const { window, screen: display } = {
    window: Dimensions.get('window'),
    screen: Dimensions.get('screen'),
  };
  const setFontScale = (fontScale: number) =>
    act(async () => Dimensions.set({ window: { ...window, fontScale }, screen: display }));
  afterEach(() => setFontScale(window.fontScale));

  it.each([1, 1.3, 2])('gives the counts all the room they need at %s times', async (scale) => {
    await setFontScale(scale);
    await abrirLista(seeded());
    await onlySeen();

    const count = screen.getAllByText('0 de 54')[0]!;
    // On one line the counts have a width, so the bars line up; larger, they take what they need.
    if (scale === 1) expect(count).toHaveStyle({ width: 52 });
    else expect(count).not.toHaveStyle({ width: 52 });
    expect(screen.getByTestId('pais-JPN')).toHaveStyle({
      height: scale === 1 ? 54 : scale === 2 ? 90 : 61,
    });
  });
});
