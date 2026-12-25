import { act, fireEvent, screen, within } from '@testing-library/react-native';

import { SOBERANOS } from '@/data/paises';
import { listarVistos, marcarVisto } from '@/db/repositories/paisesVistos';
import { guardarPreferencia, lerPreferencia } from '@/db/repositories/preferencias';
import { createTestDb } from '@/db/testing/createTestDb';
import { flyTo, spinTo } from '@/features/globo/motion';
import { renderWithProviders } from '@/testing/renderWithProviders';
import { router } from '@/testing/router';

import { MapaScreen } from './MapaScreen';

jest.mock('expo-router', () => jest.requireActual('@/testing/router').mockExpoRouter());
jest.mock('@/features/globo/motion', () => ({
  ...jest.requireActual<typeof import('@/features/globo/motion')>('@/features/globo/motion'),
  spinTo: jest.fn(),
  flyTo: jest.fn(),
}));

const spin = jest.mocked(spinTo);
const drawn = () => spin.mock.calls.at(-1)![1];
const stopSpin = () => act(async () => spin.mock.calls.at(-1)![2]());
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

/** The app opened again after a draw that landed on `id`. */
const comProximo = (id: string) => {
  const db = createTestDb();
  guardarPreferencia(db, 'proximo', id);
  return db;
};

describe('MapaScreen: the next country', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  it('has no strip before the first draw', async () => {
    await renderWithProviders(<MapaScreen />);

    expect(screen.queryByTestId('proximo-pais')).toBeNull();
  });

  it('keeps the country drawn on the first screen after its result is closed', async () => {
    const { pedir, db } = await renderWithProviders(<MapaScreen />);
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'todos' }));
    expect(lerPreferencia(db, 'proximo')).toBeNull();
    await stopSpin();

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar e voltar ao globo' }));

    expect(screen.getByTestId('proximo-nome')).toHaveTextContent(
      drawn().nome.toLocaleUpperCase('pt-BR'),
    );
    expect(lerPreferencia(db, 'proximo')).toBe(drawn().id);
    // The draw button stays, with its text.
    expect(screen.getByRole('button', { name: 'Sortear próximo país' })).toBeOnTheScreen();
  });

  it('shows it again when the app opens, unless it was seen since', async () => {
    const db = comProximo('MDG');
    const view = await renderWithProviders(<MapaScreen />, { db });
    expect(screen.getByTestId('proximo-nome')).toHaveTextContent('MADAGASCAR');
    await view.unmount();

    marcarVisto(db, 'MDG', 1000);
    await renderWithProviders(<MapaScreen />, { db });
    expect(screen.queryByTestId('proximo-pais')).toBeNull();
  });

  it('opens its result from the strip, and the second touch does not mark it', async () => {
    const db = comProximo('MDG');
    guardarPreferencia(db, 'continente', 'africa');
    await renderWithProviders(<MapaScreen />, { db });

    await fireEvent.press(
      screen.getByRole('button', { name: 'Abrir Madagascar, seu próximo país' }),
    );
    expect(screen.getByTestId('resultado-nome')).toHaveTextContent('MADAGASCAR');
    expect(jest.mocked(flyTo).mock.calls.at(-1)![1].id).toBe('MDG');

    await wait(200);
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Sortear outro' }));
    expect(listarVistos(db).size).toBe(0);
    expect(spin).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByText('Trocar continente'));
    expect(router.navigate).toHaveBeenCalledWith({
      pathname: '/sortear',
      params: { filtro: 'africa' },
    });

    await wait(400);
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    expect(listarVistos(db).has('MDG')).toBe(true);
  });

  it('marks it from the strip, says so and takes it back', async () => {
    const { db } = await renderWithProviders(<MapaScreen />, { db: comProximo('MDG') });

    await fireEvent.press(screen.getByRole('button', { name: 'Marcar Madagascar como visto' }));

    expect(listarVistos(db).has('MDG')).toBe(true);
    expect(screen.queryByTestId('proximo-pais')).toBeNull();
    expect(screen.getByText('Madagascar entrou nos vistos')).toBeOnTheScreen();
    expect(lerPreferencia(db, 'proximo')).toBeNull();

    // The notice comes up where the strip was: a double tap must not undo the mark.
    await fireEvent.press(screen.getByRole('button', { name: 'Desfazer' }));
    expect(listarVistos(db).has('MDG')).toBe(true);

    await wait(600);
    await fireEvent.press(screen.getByRole('button', { name: 'Desfazer' }));
    expect(listarVistos(db).has('MDG')).toBe(false);
    expect(screen.getByTestId('proximo-nome')).toHaveTextContent('MADAGASCAR');
    expect(screen.queryByTestId('aviso')).toBeNull();
  });

  it('draws a country other than the one waiting', async () => {
    const db = comProximo('NZL');
    SOBERANOS.filter((pais) => pais.continente === 'oceania')
      .filter((pais) => !['NZL', 'FJI'].includes(pais.id))
      .forEach((pais) => marcarVisto(db, pais.id, 1000));
    const { pedir } = await renderWithProviders(<MapaScreen />, { db });

    await act(async () => pedir({ tipo: 'sorteio', filtro: 'oceania' }));

    expect(drawn().id).toBe('FJI');
  });

  it('keeps the one waiting when a draw is closed before it stops', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />, { db: comProximo('MDG') });
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'asia' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar e voltar ao globo' }));

    expect(screen.getByTestId('proximo-nome')).toHaveTextContent('MADAGASCAR');
  });

  it('offers the undo on the map after the result is marked', async () => {
    const { pedir, db } = await renderWithProviders(<MapaScreen />);
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'todos' }));
    await stopSpin();
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await wait(800);
    expect(screen.queryByTestId('resultado-sheet')).toBeNull();

    await wait(600);
    await fireEvent.press(screen.getByRole('button', { name: 'Desfazer' }));

    expect(listarVistos(db).size).toBe(0);
    expect(screen.getByTestId('proximo-pais')).toBeOnTheScreen();
  });

  it("offers it over a country's card too, for a mark and for an unmark", async () => {
    const { pedir, db } = await renderWithProviders(<MapaScreen />);
    await act(async () => pedir({ tipo: 'pais', id: 'JPN' }));
    const card = within(screen.getByTestId('pais-sheet'));

    await fireEvent.press(card.getByRole('button', { name: 'Marcar como visto' }));
    expect(card.getByText('Japão entrou nos vistos')).toBeOnTheScreen();
    const quando = listarVistos(db).get('JPN');

    await wait(1100);
    await fireEvent.press(card.getByRole('button', { name: 'Desmarcar como visto' }));
    expect(card.getByText('Japão saiu dos vistos')).toBeOnTheScreen();

    await wait(600);
    await fireEvent.press(card.getByRole('button', { name: 'Desfazer' }));
    expect(listarVistos(db).get('JPN')).toBe(quando);
  });

  it('ends the celebration of a continent when the mark that completed it is undone', async () => {
    const db = comProximo('URY');
    SOBERANOS.filter((pais) => pais.continente === 'america-sul' && pais.id !== 'URY').forEach(
      (pais) => marcarVisto(db, pais.id, 1000),
    );
    await renderWithProviders(<MapaScreen />, { db });

    await fireEvent.press(screen.getByRole('button', { name: 'Marcar Uruguai como visto' }));
    await wait(800);
    expect(screen.getByText('CONTINENTE COMPLETO')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Desfazer' }));
    expect(screen.queryByTestId('mapa-completo')).toBeNull();
    expect(screen.getByTestId('proximo-pais')).toBeOnTheScreen();
  });
});
