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

/** Whether one of the words of `nome` starts the text searched for. */
const temPalavra = (nome: string, procurado: string) =>
  ` ${normalizar(nome)}`.includes(` ${procurado}`);

/** Where a search found a country, the best place first, and what to say when it is not the name. */
type Achado = { ordem: number; nota: string | null };

function achar(pais: Pais, procurado: string): Achado | null {
  const nome = normalizar(pais.nome);
  if (nome.startsWith(procurado)) return { ordem: 0, nota: null };
  if (nome.includes(procurado)) return { ordem: 1, nota: null };
  const outro = pais.outros?.find((item) => temPalavra(item, procurado));
  if (outro !== undefined) return { ordem: 2, nota: `também: ${outro}` };
  if (temPalavra(pais.capital, procurado)) return { ordem: 3, nota: `capital: ${pais.capital}` };
  return null;
}

/**
 * The countries of a continent the text typed finds, in the order given: first the names that start
 * with it, then the ones that contain it, then the countries with another name or a capital that
 * has it.
 */
export function buscarPaises(paises: readonly Pais[], texto: string, filtro: Filtro): Pais[] {
  const procurado = normalizar(texto);
  const noContinente = paises.filter((pais) => filtro === 'todos' || pais.continente === filtro);
  if (procurado === '') return noContinente;
  return noContinente
    .map((pais) => ({ pais, achado: achar(pais, procurado) }))
    .filter((item) => item.achado !== null)
    .sort((a, b) => a.achado!.ordem - b.achado!.ordem)
    .map((item) => item.pais);
}

/**
 * Why a search found a country whose name does not have the text: "também: Holanda" or
 * "capital: Honiara". `null` when the name says it.
 */
export function notaDaBusca(pais: Pais, texto: string): string | null {
  const procurado = normalizar(texto);
  return procurado === '' ? null : (achar(pais, procurado)?.nota ?? null);
}

/** The marked countries of a continent, the one seen last first. */
export function ordenarVistos(paises: readonly Pais[], vistos: Vistos, filtro: Filtro): Pais[] {
  return paises
    .filter((pais) => vistos.has(pais.id) && (filtro === 'todos' || pais.continente === filtro))
    .sort((a, b) => vistos.get(b.id)! - vistos.get(a.id)! || a.nome.localeCompare(b.nome));
}
