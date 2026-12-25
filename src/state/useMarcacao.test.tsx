import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { DbProvider } from '@/db/DbProvider';
import { listarVistos, marcarVisto } from '@/db/repositories/paisesVistos';
import { createTestDb } from '@/db/testing/createTestDb';

import { SorteioProvider, useSorteio } from './SorteioProvider';
import { VistosProvider, useVistos } from './VistosProvider';
import { useMarcacao } from './useMarcacao';

async function abrir(db = createTestDb()) {
  const { result } = await renderHook(
    () => ({ ...useMarcacao(), sorteio: useSorteio(), vistos: useVistos() }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <DbProvider db={db}>
          <VistosProvider>
            <SorteioProvider>{children}</SorteioProvider>
          </VistosProvider>
        </DbProvider>
      ),
    },
  );
  const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
  return { db, result, wait };
}

describe('useMarcacao', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('marks a country and offers the undo for six seconds', async () => {
    const { db, result, wait } = await abrir();

    let marcou = false;
    await act(async () => {
      marcou = result.current.marcar('JPN');
    });

    expect(marcou).toBe(true);
    expect(listarVistos(db).has('JPN')).toBe(true);
    expect(result.current.aviso).toMatchObject({ id: 'JPN', visto: true });

    await wait(5900);
    expect(result.current.aviso).not.toBeNull();
    await wait(200);
    expect(result.current.aviso).toBeNull();
    expect(listarVistos(db).has('JPN')).toBe(true);
  });

  it('undoes a mark', async () => {
    const { db, result } = await abrir();
    await act(async () => void result.current.marcar('JPN'));

    await act(async () => result.current.desfazer());

    expect(listarVistos(db).size).toBe(0);
    expect(result.current.aviso).toBeNull();
  });

  it('undoes an unmark, with the date the country had', async () => {
    const db = createTestDb();
    marcarVisto(db, 'JPN', 1234);
    const { result } = await abrir(db);

    await act(async () => void result.current.desmarcar('JPN'));
    expect(listarVistos(db).size).toBe(0);
    expect(result.current.aviso).toMatchObject({ id: 'JPN', visto: false });

    await act(async () => result.current.desfazer());
    expect(listarVistos(db).get('JPN')).toBe(1234);
  });

  it('takes the second touch of a double tap for the first one, either way', async () => {
    const { db, result, wait } = await abrir();
    await act(async () => void result.current.marcar('JPN'));
    await wait(200);

    let desmarcou = true;
    await act(async () => {
      desmarcou = result.current.desmarcar('JPN');
    });
    expect(desmarcou).toBe(false);
    expect(listarVistos(db).has('JPN')).toBe(true);

    await wait(1000);
    await act(async () => void result.current.desmarcar('JPN'));
    expect(listarVistos(db).has('JPN')).toBe(false);

    // Marking it again would lose the date it had.
    await act(async () => void result.current.marcar('JPN'));
    expect(listarVistos(db).has('JPN')).toBe(false);
    // Another country has nothing to do with that.
    await act(async () => void result.current.marcar('BRA'));
    expect(listarVistos(db).has('BRA')).toBe(true);
  });

  it('forgets the next country once it is seen, and brings it back with the undo', async () => {
    const { result } = await abrir();
    await act(async () => result.current.sorteio.guardarProximo('JPN'));

    await act(async () => void result.current.marcar('BRA'));
    expect(result.current.sorteio.proximo).toBe('JPN');

    await act(async () => void result.current.marcar('JPN'));
    expect(result.current.sorteio.proximo).toBeNull();

    await act(async () => result.current.desfazer());
    expect(result.current.sorteio.proximo).toBe('JPN');
  });

  it('does not put an old next country over one drawn since', async () => {
    const { result } = await abrir();
    await act(async () => result.current.sorteio.guardarProximo('JPN'));
    await act(async () => void result.current.marcar('JPN'));
    await act(async () => result.current.sorteio.guardarProximo('ARG'));

    await act(async () => result.current.desfazer());

    expect(result.current.sorteio.proximo).toBe('ARG');
  });

  it('hides the undo when the country changed elsewhere', async () => {
    const { result } = await abrir();
    await act(async () => void result.current.marcar('JPN'));

    await act(async () => result.current.vistos.desmarcar('JPN'));

    expect(result.current.aviso).toBeNull();
  });

  it('puts the next country aside, unseen, and brings it back', async () => {
    const { db, result } = await abrir();
    await act(async () => result.current.sorteio.guardarProximo('MDG'));
    await act(async () => result.current.dispensar('JPN'));
    expect(result.current.sorteio.proximo).toBe('MDG');

    await act(async () => result.current.dispensar('MDG'));
    expect(result.current.sorteio.proximo).toBeNull();
    expect(listarVistos(db).size).toBe(0);
    expect(result.current.aviso).toMatchObject({ id: 'MDG', visto: false, dispensado: true });

    await act(async () => result.current.desfazer());
    expect(result.current.sorteio.proximo).toBe('MDG');
    expect(result.current.aviso).toBeNull();
  });

  it('does not offer to bring it back once another country was drawn', async () => {
    const { result } = await abrir();
    await act(async () => result.current.sorteio.guardarProximo('MDG'));
    await act(async () => result.current.dispensar('MDG'));

    await act(async () => result.current.sorteio.guardarProximo('PER'));

    expect(result.current.aviso).toBeNull();
  });
});
