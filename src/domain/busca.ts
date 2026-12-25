import type { Filtro, Pais, Vistos } from './paises';

/**
 * Lower case, without accents and with hyphens as spaces, one at a time: "america" finds
 * "América", and "guine  bissau" finds "Guiné-Bissau".
 */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[\s\u2010-\u2015-]+/g, ' ')
    .trim();
}

/**
 * The countries of a continent whose name has the text typed, in the order given. A name that
 * starts with the text comes before one that only contains it.
 */
export function buscarPaises(paises: readonly Pais[], texto: string, filtro: Filtro): Pais[] {
  const procurado = normalizar(texto);
  const noContinente = paises.filter((pais) => filtro === 'todos' || pais.continente === filtro);
  if (procurado === '') return noContinente;
  const comecam: Pais[] = [];
  const contem: Pais[] = [];
  for (const pais of noContinente) {
    const nome = normalizar(pais.nome);
    if (nome.startsWith(procurado)) comecam.push(pais);
    else if (nome.includes(procurado)) contem.push(pais);
  }
  return [...comecam, ...contem];
}

/** The marked countries of a continent, the one seen last first. */
export function ordenarVistos(paises: readonly Pais[], vistos: Vistos, filtro: Filtro): Pais[] {
  return paises
    .filter((pais) => vistos.has(pais.id) && (filtro === 'todos' || pais.continente === filtro))
    .sort((a, b) => vistos.get(b.id)! - vistos.get(a.id)! || a.nome.localeCompare(b.nome));
}
