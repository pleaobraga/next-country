import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react';

import type { Filtro } from '@/domain/paises';

/** Something another screen asks the map to do: show a country, or draw one. */
export type Pedido = { tipo: 'pais'; id: string } | { tipo: 'sorteio'; filtro: Filtro };

type Ouvinte = (pedido: Pedido) => void;

type Value = {
  pedir: (pedido: Pedido) => void;
  /** Called by the map to receive the requests. Returns the function that stops it. */
  assinar: (ouvinte: Ouvinte) => () => void;
};

const PedidosContext = createContext<Value | null>(null);

/** Carries requests from the lists and from the continent picker to the map screen. */
export function PedidosProvider({ children }: { children: ReactNode }) {
  const ouvinte = useRef<Ouvinte | null>(null);
  /** A request made while the map was not listening: it gets it as soon as it does. */
  const pendente = useRef<Pedido | null>(null);

  const pedir = useCallback((pedido: Pedido) => {
    if (ouvinte.current) ouvinte.current(pedido);
    else pendente.current = pedido;
  }, []);
  const assinar = useCallback((novo: Ouvinte) => {
    ouvinte.current = novo;
    if (pendente.current) {
      const pedido = pendente.current;
      pendente.current = null;
      novo(pedido);
    }
    return () => {
      if (ouvinte.current === novo) ouvinte.current = null;
    };
  }, []);

  const value = useMemo(() => ({ pedir, assinar }), [pedir, assinar]);
  return <PedidosContext.Provider value={value}>{children}</PedidosContext.Provider>;
}

export function usePedidos(): Value {
  const value = useContext(PedidosContext);
  if (value === null) throw new Error('usePedidos must be used inside a PedidosProvider');
  return value;
}
