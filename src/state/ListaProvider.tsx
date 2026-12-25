import { createContext, useContext, useMemo, useRef, type ReactNode } from 'react';

import type { Filtro } from '@/domain/paises';

/** Which countries the list shows. */
export type Mostrar = 'todos' | 'vistos';

/** Where the list was left: what was searched for, the two filters and how far it was scrolled. */
export type LugarNaLista = { texto: string; mostrar: Mostrar; filtro: Filtro; rolagem: number };

type Value = {
  ler: () => LugarNaLista;
  lembrar: (mudanca: Partial<LugarNaLista>) => void;
};

const ListaContext = createContext<Value | null>(null);

/**
 * Keeps the place of the list while the app is open, so it comes back as it was left. Nothing
 * renders again when it changes: only the list reads it, when it opens.
 */
export function ListaProvider({ children }: { children: ReactNode }) {
  const lugar = useRef<LugarNaLista>({ texto: '', mostrar: 'todos', filtro: 'todos', rolagem: 0 });
  const value = useMemo(
    () => ({
      ler: () => lugar.current,
      lembrar: (mudanca: Partial<LugarNaLista>) => {
        lugar.current = { ...lugar.current, ...mudanca };
      },
    }),
    [],
  );
  return <ListaContext.Provider value={value}>{children}</ListaContext.Provider>;
}

export function useLugarNaLista(): Value {
  const value = useContext(ListaContext);
  if (value === null) throw new Error('useLugarNaLista must be used inside a ListaProvider');
  return value;
}
