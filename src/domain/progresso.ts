import { CONTINENTES, type ContinenteId, type Pais, type Vistos } from './paises';

export type Contagem = { vistos: number; total: number };

export type Progresso = Contagem & {
  porContinente: (Contagem & { id: ContinenteId; nome: string })[];
};

/** How many of the countries that count were seen, in all and in each continent. */
export function calcularProgresso(paises: readonly Pais[], vistos: Vistos): Progresso {
  const porContinente = CONTINENTES.map((continente) => ({
    id: continente.id,
    nome: continente.nome,
    vistos: 0,
    total: 0,
  }));
  const linha = new Map(porContinente.map((item) => [item.id, item]));
  let total = 0;
  let marcados = 0;
  for (const pais of paises) {
    if (!pais.soberano) continue;
    const item = linha.get(pais.continente)!;
    item.total++;
    total++;
    if (vistos.has(pais.id)) {
      item.vistos++;
      marcados++;
    }
  }
  return { vistos: marcados, total, porContinente };
}

/** The share seen, as a whole percentage. Anything seen shows at least 1%. */
export function porcentagem({ vistos, total }: Contagem): number {
  if (total === 0 || vistos === 0) return 0;
  return Math.max(1, Math.round((vistos / total) * 100));
}

/**
 * The continents that `depois` has complete and `antes` did not: what to celebrate after a
 * country is marked.
 */
export function continentesCompletados(antes: Progresso, depois: Progresso): ContinenteId[] {
  return depois.porContinente
    .filter((item, index) => {
      const anterior = antes.porContinente[index]!;
      return item.total > 0 && item.vistos === item.total && anterior.vistos < anterior.total;
    })
    .map((item) => item.id);
}
