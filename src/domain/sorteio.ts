import type { Filtro, Pais, Vistos } from './paises';

/** The countries a draw can land on: sovereign, not seen yet, in the continent asked for. */
export function candidatos(paises: readonly Pais[], vistos: Vistos, filtro: Filtro): Pais[] {
  return paises.filter(
    (pais) =>
      pais.soberano && !vistos.has(pais.id) && (filtro === 'todos' || pais.continente === filtro),
  );
}

/**
 * Draws the next country, or `null` when there is none left to draw. `exceto` is the country
 * on screen when another one is asked for: it only comes out again if it is the last one.
 * `aleatorio` returns a number from 0 (inclusive) to 1 (exclusive), as `Math.random` does.
 */
export function sortearPais(
  paises: readonly Pais[],
  vistos: Vistos,
  filtro: Filtro,
  aleatorio: () => number = Math.random,
  exceto?: string,
): Pais | null {
  const todos = candidatos(paises, vistos, filtro);
  const outros = todos.filter((pais) => pais.id !== exceto);
  const lista = outros.length > 0 ? outros : todos;
  if (lista.length === 0) return null;
  return lista[Math.min(lista.length - 1, Math.floor(aleatorio() * lista.length))]!;
}
