import { fireEvent, screen } from '@testing-library/react-native';

import { marcarVisto } from '@/db/repositories/paisesVistos';
import { createTestDb } from '@/db/testing/createTestDb';
import { renderWithProviders } from '@/testing/renderWithProviders';
import { router } from '@/testing/router';

import { PaisesScreen } from './PaisesScreen';
import { VistosScreen } from './VistosScreen';

jest.mock('expo-router', () => jest.requireActual('@/testing/router').mockExpoRouter());

const seeded = () => {
  const db = createTestDb();
  marcarVisto(db, 'BRA', new Date(2026, 0, 10).getTime());
  marcarVisto(db, 'JPN', new Date(2026, 10, 3).getTime());
  return db;
};

describe('PaisesScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('lists the 195 countries in alphabetical order, with the seen ones checked', async () => {
    await renderWithProviders(<PaisesScreen />, { db: seeded() });

    expect(screen.getByTestId('paises-conta')).toHaveTextContent('195 PAÍSES · ORDEM ALFABÉTICA');
    expect(screen.getByText('Afeganistão')).toBeOnTheScreen();
    expect(screen.getByText('África do Sul')).toBeOnTheScreen();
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

  it('filters by continent', async () => {
    await renderWithProviders(<PaisesScreen />);

    await fireEvent.press(screen.getByTestId('chip-oceania'));

    expect(screen.getByTestId('paises-conta')).toHaveTextContent('14 PAÍSES · ORDEM ALFABÉTICA');
    expect(screen.getByText('Austrália')).toBeOnTheScreen();
    expect(screen.queryByText('Afeganistão')).toBeNull();
  });

  it('takes the country touched to the map', async () => {
    await renderWithProviders(<PaisesScreen />);

    await fireEvent.press(screen.getByText('Albânia'));

    expect(router.navigate).toHaveBeenCalledWith('/');
  });
});

describe('VistosScreen', () => {
  it('explains what to do while nothing is marked', async () => {
    await renderWithProviders(<VistosScreen />);

    expect(screen.getByTestId('vistos-resumo')).toHaveTextContent('0 de 195 países · 0% do mundo');
    expect(screen.getByText('Você ainda não marcou nenhum país.')).toBeOnTheScreen();
  });

  it('lists the seen countries with the latest first and filters them', async () => {
    await renderWithProviders(<VistosScreen />, { db: seeded() });

    expect(screen.getByTestId('vistos-resumo')).toHaveTextContent('2 de 195 países · 1% do mundo');
    const rows = screen.getAllByRole('button', { name: /visto em/ });
    expect(rows.map((row) => row.props.accessibilityLabel)).toEqual([
      expect.stringMatching(/^Japão, visto em 3 nov/),
      expect.stringMatching(/^Brasil, visto em 10 jan/),
    ]);

    await fireEvent.press(screen.getByTestId('chip-asia'));
    expect(screen.queryByText('Brasil')).toBeNull();

    await fireEvent.press(screen.getByTestId('chip-africa'));
    expect(screen.getByText('Nenhum país visto neste continente.')).toBeOnTheScreen();
  });
});
