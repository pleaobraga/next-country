import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { DbProvider } from '@/db/DbProvider';
import { guardarPreferencia, type Chave } from '@/db/repositories/preferencias';
import { createTestDb } from '@/db/testing/createTestDb';
import type { Db } from '@/db/types';

import { SorteioProvider, useSorteio } from './SorteioProvider';

const abrir = (db: Db) =>
  renderHook(() => useSorteio(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <DbProvider db={db}>
        <SorteioProvider>{children}</SorteioProvider>
      </DbProvider>
    ),
  });

describe('SorteioProvider', () => {
  afterEach(() => jest.restoreAllMocks());

  it('remembers the next country and the last continent in the next opening of the app', async () => {
    const db = createTestDb();
    const { result } = await abrir(db);
    expect(result.current).toMatchObject({ proximo: null, ultimoContinente: null });

    await act(async () => {
      result.current.guardarProximo('JPN');
      result.current.lembrarContinente('asia');
    });
    expect(result.current).toMatchObject({ proximo: 'JPN', ultimoContinente: 'asia' });

    const { result: depois } = await abrir(db);
    expect(depois.current).toMatchObject({ proximo: 'JPN', ultimoContinente: 'asia' });

    await act(async () => {
      depois.current.guardarProximo(null);
      depois.current.lembrarContinente('todos');
    });
    const { result: noFim } = await abrir(db);
    expect(noFim.current).toMatchObject({ proximo: null, ultimoContinente: 'todos' });
  });

  it.each<[Chave, string]>([
    ['proximo', 'XXX'],
    ['continente', 'atlantida'],
  ])('ignores a %s the app does not know', async (chave, valor) => {
    const db = createTestDb();
    guardarPreferencia(db, chave, valor);

    const { result } = await abrir(db);

    expect(result.current).toMatchObject({ proximo: null, ultimoContinente: null });
  });

  it('refuses to work outside its provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(renderHook(() => useSorteio())).rejects.toThrow(
      'useSorteio must be used inside a SorteioProvider',
    );
  });
});
