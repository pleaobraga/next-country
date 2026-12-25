/** The six continents the app groups countries by. */
export type ContinenteId =
  'africa' | 'america-norte' | 'america-sul' | 'asia' | 'europa' | 'oceania';

/** A continent, or every one of them, as picked for a draw or a filter. */
export type Filtro = ContinenteId | 'todos';

/** A country (or a territory) as `scripts/build-countries.mjs` writes it. */
export type Pais = {
  /** The id its outline has in the globe's data. */
  id: string;
  nome: string;
  /** Other names a search finds it by. */
  outros?: string[];
  continente: ContinenteId;
  /** One of the 195 that count and can be drawn. Territories can be marked, but are not. */
  soberano: boolean;
  capital: string;
  populacao: number;
  /** The year the population is from. */
  populacaoEm: number;
  /** Names in pt-BR, lower case. */
  idiomas: string[];
  /** The flag as an emoji. */
  bandeira: string;
  /** Where the globe turns to show it, in degrees, and how far it reaches from there. */
  lat: number;
  lon: number;
  raio: number;
};

export type Continente = {
  id: ContinenteId;
  nome: string;
  /** The label of the button that draws from it. */
  sortear: string;
};

export const CONTINENTES: readonly Continente[] = [
  { id: 'africa', nome: 'África', sortear: 'Sortear na África' },
  {
    id: 'america-norte',
    nome: 'América do Norte e Central',
    sortear: 'Sortear na América do Norte',
  },
  { id: 'america-sul', nome: 'América do Sul', sortear: 'Sortear na América do Sul' },
  { id: 'asia', nome: 'Ásia', sortear: 'Sortear na Ásia' },
  { id: 'europa', nome: 'Europa', sortear: 'Sortear na Europa' },
  { id: 'oceania', nome: 'Oceania', sortear: 'Sortear na Oceania' },
];

export const TODOS = { id: 'todos', nome: 'Todos os continentes', sortear: 'Sortear entre todos' };

export function nomeDoContinente(id: ContinenteId): string {
  return CONTINENTES.find((continente) => continente.id === id)!.nome;
}

/** When each marked country was seen, in ms since 1970, by country id. */
export type Vistos = ReadonlyMap<string, number>;
