import { fireEvent, screen } from '@testing-library/react-native';

import { SOBERANOS } from '@/data/paises';
import { marcarVisto } from '@/db/repositories/paisesVistos';
import { guardarPreferencia, lerPreferencia } from '@/db/repositories/preferencias';
import { createTestDb } from '@/db/testing/createTestDb';
import { renderWithProviders } from '@/testing/renderWithProviders';
import { params, router } from '@/testing/router';

import { SortearScreen } from './SortearScreen';

jest.mock('expo-router', () => jest.requireActual('@/testing/router').mockExpoRouter());

describe('SortearScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    params.current = {};
  });
  afterEach(() => jest.restoreAllMocks());

  it('offers every continent with how many countries are left in it', async () => {
    const db = createTestDb();
    marcarVisto(db, 'BRA', 1);
    await renderWithProviders(<SortearScreen />, { db });

    expect(screen.getByTestId('opcao-todos')).toHaveTextContent(/Todos os continentes.*faltam 194/);
    expect(screen.getByTestId('opcao-america-sul')).toHaveTextContent(/faltam 11/);
    expect(screen.getByTestId('opcao-africa')).toHaveTextContent(/faltam 54/);
    expect(screen.getByRole('button', { name: 'Sortear entre todos' })).toBeOnTheScreen();
  });

  it('draws in the continent picked, remembers it and goes back to the globe', async () => {
    const { db } = await renderWithProviders(<SortearScreen />);

    await fireEvent.press(screen.getByTestId('opcao-africa'));
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 600);
    await fireEvent.press(screen.getByRole('button', { name: 'Sortear neste continente' }));

    expect(router.back).toHaveBeenCalled();
    expect(lerPreferencia(db, 'continente')).toBe('africa');
  });

  it('comes with the last continent picked, and says why', async () => {
    const db = createTestDb();
    guardarPreferencia(db, 'continente', 'america-norte');
    await renderWithProviders(<SortearScreen />, { db });

    expect(screen.getByTestId('opcao-america-norte')).toBeChecked();
    expect(screen.getByTestId('opcao-america-norte')).toHaveTextContent(/sua última escolha/);
    expect(screen.getAllByText('sua última escolha')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Sortear neste continente' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('opcao-todos'));
    expect(screen.getByRole('button', { name: 'Sortear entre todos' })).toBeOnTheScreen();
  });

  it('says nothing of a last draw from every continent, or from one complete since', async () => {
    const db = createTestDb();
    guardarPreferencia(db, 'continente', 'todos');
    const view = await renderWithProviders(<SortearScreen />, { db });
    expect(screen.queryByText('sua última escolha')).toBeNull();
    await view.unmount();

    guardarPreferencia(db, 'continente', 'oceania');
    for (const pais of SOBERANOS) {
      if (pais.continente === 'oceania') marcarVisto(db, pais.id, 1);
    }
    await renderWithProviders(<SortearScreen />, { db });
    expect(screen.getByTestId('opcao-todos')).toBeChecked();
    expect(screen.queryByText('sua última escolha')).toBeNull();
  });

  it('ignores a touch while it opens: the second one of the double tap that opened it', async () => {
    await renderWithProviders(<SortearScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Sortear entre todos' }));

    expect(router.back).not.toHaveBeenCalled();
  });

  it('starts on the continent of the last draw', async () => {
    params.current = { filtro: 'europa' };
    await renderWithProviders(<SortearScreen />);

    expect(screen.getByTestId('opcao-europa')).toBeChecked();
  });

  it('does not let a complete continent be picked', async () => {
    const db = createTestDb();
    for (const pais of SOBERANOS) {
      if (pais.continente === 'oceania') marcarVisto(db, pais.id, 1);
    }
    params.current = { filtro: 'oceania' };
    await renderWithProviders(<SortearScreen />, { db });

    expect(screen.getByTestId('opcao-oceania')).toHaveTextContent(/completo/);
    expect(screen.getByTestId('opcao-oceania')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Sortear entre todos' })).toBeOnTheScreen();
  });

  it('says so when every country was seen', async () => {
    const db = createTestDb();
    for (const pais of SOBERANOS) marcarVisto(db, pais.id, 1);
    await renderWithProviders(<SortearScreen />, { db });

    expect(screen.getByText(/Você já viu todos os 195 países/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Sortear entre todos' })).toBeDisabled();
  });
});
