import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { DbProvider, useDb } from '@/db/DbProvider';
import { listarVistos, marcarVisto } from '@/db/repositories/paisesVistos';
import { createTestDb } from '@/db/testing/createTestDb';
import type { Db } from '@/db/types';

import { VistosProvider, useVistos } from './VistosProvider';

const within = (db: Db) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <DbProvider db={db}>
        <VistosProvider>{children}</VistosProvider>
      </DbProvider>
    );
  };

describe('VistosProvider', () => {
  afterEach(() => jest.restoreAllMocks());

  it('starts with what the database already has', async () => {
    const db = createTestDb();
    marcarVisto(db, 'JPN', 1234);

    const { result } = await renderHook(() => useVistos(), { wrapper: within(db) });

    expect([...result.current.vistos]).toEqual([['JPN', 1234]]);
  });

  it('marks a country with the time of the mark, in memory and in the database', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(5000);
    const db = createTestDb();
    const { result } = await renderHook(() => useVistos(), { wrapper: within(db) });

    await act(async () => result.current.marcar('BRA'));

    expect(result.current.vistos.get('BRA')).toBe(5000);
    expect(listarVistos(db).get('BRA')).toBe(5000);
  });

  it('marks a country at a given moment, and changes it later', async () => {
    const db = createTestDb();
    const { result } = await renderHook(() => useVistos(), { wrapper: within(db) });

    await act(async () => result.current.marcar('BRA', 700));
    expect(result.current.vistos.get('BRA')).toBe(700);

    await act(async () => result.current.mudarData('BRA', 300));
    expect(result.current.vistos.get('BRA')).toBe(300);
    expect(listarVistos(db).get('BRA')).toBe(300);
  });

  it('unmarks a country in memory and in the database, leaving the others', async () => {
    const db = createTestDb();
    marcarVisto(db, 'JPN', 1);
    marcarVisto(db, 'BRA', 2);
    const { result } = await renderHook(() => useVistos(), { wrapper: within(db) });

    await act(async () => result.current.desmarcar('JPN'));

    expect([...result.current.vistos.keys()]).toEqual(['BRA']);
    expect([...listarVistos(db).keys()]).toEqual(['BRA']);
  });

  it('refuses to work outside its provider, and so does the database', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const onlyDb = ({ children }: { children: ReactNode }) => (
      <DbProvider db={createTestDb()}>{children}</DbProvider>
    );

    await expect(renderHook(() => useVistos(), { wrapper: onlyDb })).rejects.toThrow(
      'useVistos must be used inside a VistosProvider',
    );
    await expect(renderHook(() => useDb())).rejects.toThrow(
      'useDb must be used inside a DbProvider',
    );
  });
});
