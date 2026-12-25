import { useCallback, useEffect, useRef, useState } from 'react';

import { useSorteio } from './SorteioProvider';
import { useVistos } from './VistosProvider';

/** The last mark or unmark made on a screen: what its notice says, and what the undo needs. */
export type Marcacao = {
  id: string;
  /** Whether it left the country marked. */
  visto: boolean;
  /** When the country had been seen, before an unmark. */
  antes: number | undefined;
  /** The country was the next one to watch, before a mark. */
  eraProximo: boolean;
};

/** How long the undo is offered, in ms. */
const NOTICE = 6000;
/** How long a country just marked cannot be unmarked, nor the other way round, in ms. */
const GUARD = 1000;

/**
 * Marks and unmarks countries for one screen, with an undo. The button that undoes a mark takes the
 * place of the one that made it, so the second touch of a double tap would revert the first: the
 * same country ignores a second change for a moment. `marcar` and `desmarcar` tell whether they
 * changed something.
 */
export function useMarcacao() {
  const { vistos, marcar: marcarVisto, desmarcar: desmarcarVisto } = useVistos();
  const { proximo, guardarProximo } = useSorteio();
  const [ultima, setUltima] = useState<Marcacao | null>(null);
  const mudou = useRef<{ id: string; em: number } | null>(null);

  useEffect(() => {
    if (ultima === null) return;
    const timer = setTimeout(() => setUltima(null), NOTICE);
    return () => clearTimeout(timer);
  }, [ultima]);

  const repetido = useCallback((id: string) => {
    if (mudou.current?.id !== id) return false;
    const passou = Date.now() - mudou.current.em;
    return passou >= 0 && passou < GUARD;
  }, []);

  const marcar = useCallback(
    (id: string): boolean => {
      if (vistos.has(id) || repetido(id)) return false;
      mudou.current = { id, em: Date.now() };
      const eraProximo = proximo === id;
      marcarVisto(id);
      if (eraProximo) guardarProximo(null);
      setUltima({ id, visto: true, antes: undefined, eraProximo });
      return true;
    },
    [guardarProximo, marcarVisto, proximo, repetido, vistos],
  );

  const desmarcar = useCallback(
    (id: string): boolean => {
      const antes = vistos.get(id);
      if (antes === undefined || repetido(id)) return false;
      mudou.current = { id, em: Date.now() };
      desmarcarVisto(id);
      setUltima({ id, visto: false, antes, eraProximo: false });
      return true;
    },
    [desmarcarVisto, repetido, vistos],
  );

  const desfazer = useCallback(() => {
    if (ultima === null) return;
    setUltima(null);
    mudou.current = null;
    if (!ultima.visto) {
      marcarVisto(ultima.id, ultima.antes);
      return;
    }
    desmarcarVisto(ultima.id);
    if (ultima.eraProximo && proximo === null) guardarProximo(ultima.id);
  }, [desmarcarVisto, guardarProximo, marcarVisto, proximo, ultima]);

  // Changed on another screen since: there is nothing left to undo here.
  const aviso = ultima !== null && vistos.has(ultima.id) === ultima.visto ? ultima : null;
  return { marcar, desmarcar, desfazer, aviso };
}
