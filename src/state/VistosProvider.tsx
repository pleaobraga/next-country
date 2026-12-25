import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { useDb } from '@/db/DbProvider';
import {
  desmarcarVisto,
  listarVistos,
  marcarVisto,
  mudarDataVisto,
} from '@/db/repositories/paisesVistos';
import type { Vistos } from '@/domain/paises';

type Value = {
  /** When each marked country was seen, by country id. */
  vistos: Vistos;
  /** Marks a country as seen now, or at the given moment (ms since 1970). */
  marcar: (id: string, quando?: number) => void;
  mudarData: (id: string, quando: number) => void;
  desmarcar: (id: string) => void;
};

const VistosContext = createContext<Value | null>(null);

/** Keeps the marked countries in memory, read from the database once and written through to it. */
export function VistosProvider({ children }: { children: ReactNode }) {
  const db = useDb();
  const [vistos, setVistos] = useState<Vistos>(() => listarVistos(db));

  const marcar = useCallback(
    (id: string, quando: number = Date.now()) => {
      marcarVisto(db, id, quando);
      setVistos(listarVistos(db));
    },
    [db],
  );
  const mudarData = useCallback(
    (id: string, quando: number) => {
      mudarDataVisto(db, id, quando);
      setVistos(listarVistos(db));
    },
    [db],
  );
  const desmarcar = useCallback(
    (id: string) => {
      desmarcarVisto(db, id);
      setVistos(listarVistos(db));
    },
    [db],
  );

  const value = useMemo(
    () => ({ vistos, marcar, mudarData, desmarcar }),
    [vistos, marcar, mudarData, desmarcar],
  );
  return <VistosContext.Provider value={value}>{children}</VistosContext.Provider>;
}

export function useVistos(): Value {
  const value = useContext(VistosContext);
  if (value === null) throw new Error('useVistos must be used inside a VistosProvider');
  return value;
}
