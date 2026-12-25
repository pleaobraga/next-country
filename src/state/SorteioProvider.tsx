import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { paisPorId } from '@/data/paises';
import { useDb } from '@/db/DbProvider';
import { guardarPreferencia, lerPreferencia } from '@/db/repositories/preferencias';
import type { Db } from '@/db/types';
import { CONTINENTES, type Filtro } from '@/domain/paises';

type Value = {
  /** The country drawn and still to be watched, or `null`. */
  proximo: string | null;
  guardarProximo: (id: string | null) => void;
  /** Where the last draw was asked for, or `null` before the first one. */
  ultimoContinente: Filtro | null;
  lembrarContinente: (filtro: Filtro) => void;
};

const SorteioContext = createContext<Value | null>(null);

function lerProximo(db: Db): string | null {
  const id = lerPreferencia(db, 'proximo');
  return id !== null && paisPorId(id) ? id : null;
}

function lerContinente(db: Db): Filtro | null {
  const id = lerPreferencia(db, 'continente');
  if (id === 'todos') return id;
  return CONTINENTES.find((continente) => continente.id === id)?.id ?? null;
}

/** What the draw remembers between openings of the app: read once, and written through. */
export function SorteioProvider({ children }: { children: ReactNode }) {
  const db = useDb();
  const [proximo, setProximo] = useState(() => lerProximo(db));
  const [ultimoContinente, setUltimoContinente] = useState(() => lerContinente(db));

  const guardarProximo = useCallback(
    (id: string | null) => {
      guardarPreferencia(db, 'proximo', id);
      setProximo(id);
    },
    [db],
  );
  const lembrarContinente = useCallback(
    (filtro: Filtro) => {
      guardarPreferencia(db, 'continente', filtro);
      setUltimoContinente(filtro);
    },
    [db],
  );

  const value = useMemo(
    () => ({ proximo, guardarProximo, ultimoContinente, lembrarContinente }),
    [proximo, guardarProximo, ultimoContinente, lembrarContinente],
  );
  return <SorteioContext.Provider value={value}>{children}</SorteioContext.Provider>;
}

export function useSorteio(): Value {
  const value = useContext(SorteioContext);
  if (value === null) throw new Error('useSorteio must be used inside a SorteioProvider');
  return value;
}
