import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { useDb } from '@/db/DbProvider';
import { desmarcarVisto, listarVistos, marcarVisto } from '@/db/repositories/paisesVistos';
import type { Vistos } from '@/domain/paises';

type Value = {
  /** When each marked country was seen, by country id. */
  vistos: Vistos;
  marcar: (id: string) => void;
  desmarcar: (id: string) => void;
};

const VistosContext = createContext<Value | null>(null);

/** Keeps the marked countries in memory, read from the database once and written through to it. */
export function VistosProvider({ children }: { children: ReactNode }) {
  const db = useDb();
  const [vistos, setVistos] = useState<Vistos>(() => listarVistos(db));

  const marcar = useCallback(
    (id: string) => {
      marcarVisto(db, id, Date.now());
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

  const value = useMemo(() => ({ vistos, marcar, desmarcar }), [vistos, marcar, desmarcar]);
  return <VistosContext.Provider value={value}>{children}</VistosContext.Provider>;
}

export function useVistos(): Value {
  const value = useContext(VistosContext);
  if (value === null) throw new Error('useVistos must be used inside a VistosProvider');
  return value;
}
