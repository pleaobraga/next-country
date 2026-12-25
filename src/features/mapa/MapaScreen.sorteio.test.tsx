import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';

import { SOBERANOS } from '@/data/paises';
import { listarVistos, marcarVisto } from '@/db/repositories/paisesVistos';
import { createTestDb } from '@/db/testing/createTestDb';
import type { ContinenteId, Pais } from '@/domain/paises';
import { hold, spinTo, zoomOut } from '@/features/globo/motion';
import { mockAndroidBack } from '@/testing/androidBack';
import { useVistos } from '@/state/VistosProvider';
import { renderWithProviders } from '@/testing/renderWithProviders';
import { foco, router } from '@/testing/router';

import { MapaScreen } from './MapaScreen';

jest.mock('expo-router', () => jest.requireActual('@/testing/router').mockExpoRouter());

// The spin is an animation: here it only records where it was sent, and the test stops it.
jest.mock('@/features/globo/motion', () => ({
  ...jest.requireActual<typeof import('@/features/globo/motion')>('@/features/globo/motion'),
  spinTo: jest.fn(),
  hold: jest.fn(),
  zoomOut: jest.fn(),
}));

const spin = jest.mocked(spinTo);
/** The country the latest spin was sent to. */
const drawn = (): Pais => spin.mock.calls.at(-1)![1];
/** Ends a spin: the latest one, or the one of the given call. */
const stopSpin = (call = spin.mock.calls.length - 1) =>
  act(async () => spin.mock.calls[call]![2]());
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

const doContinente = (continente: ContinenteId) =>
  SOBERANOS.filter((pais) => pais.continente === continente);

/** A database with every country of a continent seen, but the ones listed. */
function quaseCompleto(continente: ContinenteId, ...faltam: string[]) {
  const db = createTestDb();
  doContinente(continente)
    .filter((pais) => !faltam.includes(pais.id))
    .forEach((pais, index) => marcarVisto(db, pais.id, 1000 + index));
  return db;
}

describe('MapaScreen: the draw', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('shows the country the globe stopped on, of the continent asked for', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />);

    await act(async () => pedir({ tipo: 'sorteio', filtro: 'oceania' }));
    expect(drawn().continente).toBe('oceania');
    expect(screen.queryByTestId('resultado-sheet')).toBeNull();

    await stopSpin();

    expect(screen.queryByText('SORTEANDO…')).toBeNull();
    expect(screen.getByTestId('resultado-nome')).toHaveTextContent(
      drawn().nome.toLocaleUpperCase('pt-BR'),
    );
    expect(screen.getByText('SEU PRÓXIMO PAÍS · OCEANIA')).toBeOnTheScreen();
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  });

  it('never draws a country already seen', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />, {
      db: quaseCompleto('oceania', 'NZL'),
    });

    await act(async () => pedir({ tipo: 'sorteio', filtro: 'oceania' }));

    expect(drawn().id).toBe('NZL');
  });

  it('stays on the map when the continent has nothing left to draw', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />, { db: quaseCompleto('oceania') });

    await act(async () => pedir({ tipo: 'sorteio', filtro: 'oceania' }));

    expect(spin).not.toHaveBeenCalled();
    expect(screen.queryByText('SORTEANDO…')).toBeNull();
    expect(screen.getByTestId('mapa-sortear')).toBeOnTheScreen();
  });

  it('draws another country, never the one it is showing', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />, {
      db: quaseCompleto('oceania', 'NZL', 'FJI'),
    });
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'oceania' }));
    await stopSpin();
    const primeiro = drawn().id;

    await fireEvent.press(screen.getByRole('button', { name: 'Sortear outro' }));

    expect(spin).toHaveBeenCalledTimes(2);
    expect(drawn().id).not.toBe(primeiro);
    expect(['NZL', 'FJI']).toContain(drawn().id);
    expect(screen.getByText('SORTEANDO…')).toBeOnTheScreen();
    expect(screen.getByText('Na Oceania')).toBeOnTheScreen();
  });

  it('draws the same country again when it is the last one left', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />, {
      db: quaseCompleto('oceania', 'NZL'),
    });
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'oceania' }));
    await stopSpin();

    await fireEvent.press(screen.getByRole('button', { name: 'Sortear outro' }));
    await stopSpin();

    expect(spin).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('resultado-nome')).toHaveTextContent('NOVA ZELÂNDIA');
  });

  it('opens the continent screen on the continent of the draw', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />);
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'europa' }));
    expect(screen.queryByText('Trocar continente')).toBeNull();
    await stopSpin();

    await fireEvent.press(screen.getByText('Trocar continente'));

    expect(router.navigate).toHaveBeenCalledWith({
      pathname: '/sortear',
      params: { filtro: 'europa' },
    });
  });

  it('marks the country drawn and goes back to the map a moment later', async () => {
    const { pedir, db } = await renderWithProviders(<MapaScreen />);
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'todos' }));
    await stopSpin();
    const id = drawn().id;

    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));

    expect(listarVistos(db).has(id)).toBe(true);
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('resultado-sheet')).toBeOnTheScreen();

    await wait(800);

    expect(screen.queryByTestId('resultado-sheet')).toBeNull();
    expect(screen.queryByTestId('mapa-voltar')).toBeNull();
    expect(screen.queryByTestId('mapa-completo')).toBeNull();
  });

  it('ignores a spin that ends after the draw was closed', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />);
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'todos' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar e voltar ao globo' }));
    await stopSpin();

    expect(screen.queryByTestId('resultado-sheet')).toBeNull();
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
    // The globe stops too, instead of going on to a country nobody will see.
    expect(hold).toHaveBeenCalledTimes(1);
  });

  it('ignores the first spin when a second draw was asked for', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />);
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'africa' }));
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'asia' }));

    await stopSpin(0);
    expect(screen.queryByTestId('resultado-sheet')).toBeNull();

    await stopSpin(1);
    expect(screen.getByText('SEU PRÓXIMO PAÍS · ÁSIA')).toBeOnTheScreen();
  });
});

describe('MapaScreen: a continent completed', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('celebrates when the country drawn was the last of its continent', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />, {
      db: quaseCompleto('oceania', 'NZL'),
    });
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'oceania' }));
    await stopSpin();

    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    expect(screen.queryByTestId('mapa-completo')).toBeNull();
    await wait(800);

    expect(screen.getByText('CONTINENTE COMPLETO')).toBeOnTheScreen();
    expect(screen.getByText('Você viu todos os países da Oceania.')).toBeOnTheScreen();
    // The mark and the celebration each vibrate.
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(2);

    await wait(6000);
    expect(screen.queryByTestId('mapa-completo')).toBeNull();
  });

  it('celebrates all the same when the button is touched twice', async () => {
    const { pedir, db } = await renderWithProviders(<MapaScreen />, {
      db: quaseCompleto('oceania', 'NZL'),
    });
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'oceania' }));
    await stopSpin();

    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await wait(120);
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await wait(800);

    expect(screen.getByText('CONTINENTE COMPLETO')).toBeOnTheScreen();
    expect(listarVistos(db).has('NZL')).toBe(true);
  });

  it('celebrates at once when the result is closed right after the mark', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />, {
      db: quaseCompleto('oceania', 'NZL'),
    });
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'oceania' }));
    await stopSpin();

    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Fechar e voltar ao globo' }));

    expect(screen.getByText('CONTINENTE COMPLETO')).toBeOnTheScreen();
  });

  it('shows the whole globe again when the notice leaves', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />, {
      db: quaseCompleto('america-sul', 'URY'),
    });
    await act(async () => pedir({ tipo: 'pais', id: 'URY' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await wait(800);
    jest.mocked(zoomOut).mockClear();

    await wait(5000);
    expect(zoomOut).not.toHaveBeenCalled();
    await wait(400);

    expect(screen.queryByTestId('mapa-completo')).toBeNull();
    expect(zoomOut).toHaveBeenCalledTimes(1);
  });

  it('leaves the globe alone when a card is open by the time the notice ends', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />, {
      db: quaseCompleto('america-sul', 'URY'),
    });
    await act(async () => pedir({ tipo: 'pais', id: 'URY' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await wait(800);
    await act(async () => pedir({ tipo: 'pais', id: 'JPN' }));
    jest.mocked(zoomOut).mockClear();

    await wait(6000);

    expect(zoomOut).not.toHaveBeenCalled();
    expect(screen.getByTestId('pais-sheet')).toBeOnTheScreen();
  });

  it('does not undo the mark, nor celebrate for nothing, on a double tap in the card', async () => {
    const { pedir, db } = await renderWithProviders(<MapaScreen />, {
      db: quaseCompleto('america-sul', 'URY'),
    });
    await act(async () => pedir({ tipo: 'pais', id: 'URY' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await wait(120);
    await fireEvent.press(screen.getByRole('button', { name: 'Desmarcar como visto' }));
    await wait(800);

    expect(listarVistos(db).has('URY')).toBe(true);
    expect(screen.getByText('CONTINENTE COMPLETO')).toBeOnTheScreen();
  });

  it('celebrates from the card too, closing it first', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />, {
      db: quaseCompleto('america-sul', 'URY'),
    });
    await act(async () => pedir({ tipo: 'pais', id: 'URY' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    expect(screen.getByTestId('pais-sheet')).toBeOnTheScreen();
    await wait(800);

    expect(screen.queryByTestId('pais-sheet')).toBeNull();
    expect(screen.getByText('Você viu todos os países da América do Sul.')).toBeOnTheScreen();
  });

  describe('from the list, over the map', () => {
    /** What the list does to the seen countries while it covers the map. */
    const lista: { marcar: (id: string) => void; desmarcar: (id: string) => void } = {
      marcar: () => {},
      desmarcar: () => {},
    };
    function Lista() {
      const { marcar, desmarcar } = useVistos();
      useEffect(() => {
        Object.assign(lista, { marcar, desmarcar });
      });
      return null;
    }
    const abrirMapa = () =>
      renderWithProviders(
        <>
          <MapaScreen />
          <Lista />
        </>,
        { db: quaseCompleto('america-sul', 'URY') },
      );

    it('celebrates when the map is back, not before', async () => {
      await abrirMapa();
      await act(async () => foco.sair());
      await act(async () => lista.marcar('URY'));
      await wait(6000);
      expect(screen.queryByTestId('mapa-completo')).toBeNull();

      await act(async () => foco.voltar());
      expect(screen.getByText('Você viu todos os países da América do Sul.')).toBeOnTheScreen();
    });

    it('waits for the card of a country opened there', async () => {
      const { pedir } = await abrirMapa();
      await act(async () => foco.sair());
      await act(async () => lista.marcar('URY'));
      await act(async () => pedir({ tipo: 'pais', id: 'JPN' }));
      await act(async () => foco.voltar());
      expect(screen.queryByTestId('mapa-completo')).toBeNull();

      await fireEvent.press(screen.getByRole('button', { name: 'Fechar o cartão' }));
      expect(screen.getByText('CONTINENTE COMPLETO')).toBeOnTheScreen();
    });

    it('does not celebrate a mark taken back there', async () => {
      await abrirMapa();
      await act(async () => foco.sair());
      await act(async () => lista.marcar('URY'));
      await act(async () => lista.desmarcar('URY'));
      await act(async () => foco.voltar());

      expect(screen.queryByTestId('mapa-completo')).toBeNull();
    });
  });

  it('leaves the card open when the country marked completes nothing', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />);
    await act(async () => pedir({ tipo: 'pais', id: 'URY' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await wait(2000);

    expect(screen.getByTestId('pais-sheet')).toBeOnTheScreen();
    expect(screen.queryByTestId('mapa-completo')).toBeNull();
  });

  it('closes the notice when it is touched', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />, {
      db: quaseCompleto('america-sul', 'URY'),
    });
    await act(async () => pedir({ tipo: 'pais', id: 'URY' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await wait(800);

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar o aviso' }));

    expect(zoomOut).toHaveBeenCalled();
    expect(screen.queryByTestId('mapa-completo')).toBeNull();
  });

  it('says the world is complete with the last country of all', async () => {
    const db = createTestDb();
    SOBERANOS.filter((pais) => pais.id !== 'URY').forEach((pais, index) =>
      marcarVisto(db, pais.id, 1000 + index),
    );
    const { pedir } = await renderWithProviders(<MapaScreen />, { db });
    await act(async () => pedir({ tipo: 'pais', id: 'URY' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await wait(800);

    expect(screen.getByText('MUNDO COMPLETO')).toBeOnTheScreen();
    expect(screen.getByText('Você viu os 195 países do mundo.')).toBeOnTheScreen();
  });

  it('keeps the continent picked when it is the one completed, and drops another one', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />, {
      db: quaseCompleto('america-sul', 'URY', 'CHL'),
    });
    await fireEvent.press(screen.getByTestId('mapa-continente'));
    await fireEvent.press(screen.getByTestId('menu-continente-europa'));

    await act(async () => pedir({ tipo: 'pais', id: 'CHL' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Fechar o cartão' }));
    // Nothing was completed: Europe is still picked.
    expect(screen.getByTestId('mapa-continente')).toBeSelected();

    await act(async () => pedir({ tipo: 'pais', id: 'URY' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await wait(800);

    expect(screen.getByText('Você viu todos os países da América do Sul.')).toBeOnTheScreen();
    expect(screen.getByTestId('mapa-continente')).not.toBeSelected();
  });

  it('keeps the pick when the continent completed is the one picked', async () => {
    const { pedir } = await renderWithProviders(<MapaScreen />, {
      db: quaseCompleto('america-sul', 'URY'),
    });
    await fireEvent.press(screen.getByTestId('mapa-continente'));
    await fireEvent.press(screen.getByTestId('menu-continente-america-sul'));

    await act(async () => pedir({ tipo: 'pais', id: 'URY' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    await wait(800);

    expect(screen.getByTestId('mapa-completo')).toBeOnTheScreen();
    expect(screen.getByTestId('mapa-continente')).toBeSelected();
  });
});

describe("MapaScreen: Android's back button", () => {
  beforeEach(() => jest.clearAllMocks());
  afterEach(() => jest.restoreAllMocks());

  it('is left to Android on the map, which closes the app', async () => {
    const back = mockAndroidBack();
    await renderWithProviders(<MapaScreen />);

    expect(back()).toBe(false);
  });

  it("closes a country's card", async () => {
    const back = mockAndroidBack();
    const { pedir } = await renderWithProviders(<MapaScreen />);
    await act(async () => pedir({ tipo: 'pais', id: 'JPN' }));

    let taken = false;
    await act(async () => {
      taken = back();
    });

    expect(taken).toBe(true);
    expect(screen.queryByTestId('pais-sheet')).toBeNull();
    expect(back()).toBe(false);
  });

  it('closes the draw', async () => {
    const back = mockAndroidBack();
    const { pedir } = await renderWithProviders(<MapaScreen />);
    await act(async () => pedir({ tipo: 'sorteio', filtro: 'todos' }));
    await stopSpin();

    await act(async () => {
      back();
    });

    expect(screen.queryByTestId('resultado-sheet')).toBeNull();
    expect(screen.getByTestId('mapa-sortear')).toBeOnTheScreen();
  });

  it('closes the continent menu and keeps the app open', async () => {
    const back = mockAndroidBack();
    await renderWithProviders(<MapaScreen />);
    await fireEvent.press(screen.getByTestId('mapa-continente'));

    let taken = false;
    await act(async () => {
      taken = back();
    });

    expect(taken).toBe(true);
    expect(screen.queryByTestId('menu-continente-todos')).toBeNull();
  });
});
