import { fireEvent, screen } from '@testing-library/react-native';

import { marcarVisto } from '@/db/repositories/paisesVistos';
import { createTestDb } from '@/db/testing/createTestDb';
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
    await renderWithProviders(<PaisesScreen />, { db: seeded() });

    expect(screen.getByTestId('paises-conta')).toHaveTextContent('195 PAÍSES · ORDEM ALFABÉTICA');
    expect(screen.getByText('Afeganistão')).toBeOnTheScreen();
    expect(screen.getByText('África do Sul')).toBeOnTheScreen();
    // The progress belongs to the list of seen countries.
    expect(screen.queryByTestId('resumo-vistos')).toBeNull();
  });

  it('searches without minding accents and finds territories by name', async () => {
    await renderWithProviders(<PaisesScreen />, { db: seeded() });

    await fireEvent.changeText(screen.getByTestId('paises-busca'), 'japao');
    expect(screen.getByTestId('paises-conta')).toHaveTextContent('1 RESULTADO');
    expect(screen.getByRole('button', { name: /^Japão, visto em 3 nov/ })).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByTestId('paises-busca'), 'groen');
    expect(screen.getByRole('button', { name: 'Groenlândia, território' })).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByTestId('paises-busca'), 'xyz');
    expect(screen.getByText('Nenhum país com esse nome.')).toBeOnTheScreen();
  });

  it('filters by continent from its menu', async () => {
    await renderWithProviders(<PaisesScreen />);
    expect(screen.queryByTestId('menu-continente-oceania')).toBeNull();

    await pickContinent('oceania');

    expect(screen.getByTestId('paises-conta')).toHaveTextContent('14 PAÍSES · ORDEM ALFABÉTICA');
    expect(screen.getByText('Austrália')).toBeOnTheScreen();
    expect(screen.queryByText('Afeganistão')).toBeNull();
    expect(screen.queryByTestId('menu-continente-oceania')).toBeNull();
  });

  it('shows one menu at a time and closes it when touched outside', async () => {
    await renderWithProviders(<PaisesScreen />);

    await fireEvent.press(screen.getByTestId('lista-mostrar'));
    expect(screen.getByTestId('menu-mostrar-todos')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('lista-continente'));
    expect(screen.queryByTestId('menu-mostrar-todos')).toBeNull();
    expect(screen.getByTestId('menu-continente-todos')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('menu-fundo'));
    expect(screen.queryByTestId('menu-continente-todos')).toBeNull();
  });

  it('takes the country touched to the map', async () => {
    await renderWithProviders(<PaisesScreen />);

    await fireEvent.press(screen.getByText('Albânia'));

    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('goes back from the arrow', async () => {
    await renderWithProviders(<PaisesScreen />);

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
    await renderWithProviders(<PaisesScreen />, { db });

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
      expect.stringMatching(/^Groenlândia, visto em 1 jun/),
      expect.stringMatching(/^Brasil, visto em 10 jan/),
    ]);
    expect(screen.queryByText('Afeganistão')).toBeNull();
  });

  it('explains what to do while nothing is marked', async () => {
    await renderWithProviders(<PaisesScreen />);

    await onlySeen();

    expect(screen.getByTestId('resumo-vistos')).toHaveTextContent('0');
    expect(screen.getByText('Você ainda não marcou nenhum país.')).toBeOnTheScreen();
    expect(screen.queryByText('MAIS RECENTES PRIMEIRO')).toBeNull();
  });

  it('hides the progress while searching among the seen', async () => {
    await renderWithProviders(<PaisesScreen />, { db: seeded() });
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
    await renderWithProviders(<PaisesScreen />, { db: seeded() });
    await onlySeen();

    await pickContinent('asia');
    expect(screen.getByText('Japão')).toBeOnTheScreen();
    expect(screen.queryByText('Brasil')).toBeNull();

    await pickContinent('africa');
    expect(screen.getByText('Nenhum país visto neste continente.')).toBeOnTheScreen();
  });
});
