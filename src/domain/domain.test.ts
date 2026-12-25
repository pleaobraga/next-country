import { PAISES, SOBERANOS, paisPorId } from '@/data/paises';
import { getWorlds } from '@/data/world';

import { buscarPaises, normalizar, notaDaBusca, ordenarVistos } from './busca';
import {
  contarPaises,
  descreverDispensa,
  descreverMarcacao,
  formatarDataCurta,
  formatarDataLonga,
  formatarDiaEMes,
  formatarIdiomas,
  formatarMes,
  formatarPopulacao,
} from './formatos';
import { CONTINENTES, type Pais } from './paises';
import { calcularProgresso, continentesCompletados, porcentagem } from './progresso';
import { candidatos, sortearPais } from './sorteio';

const pais = (id: string, continente: Pais['continente'], soberano = true): Pais => ({
  id,
  nome: id,
  continente,
  soberano,
  capital: '',
  populacao: 0,
  populacaoEm: 2019,
  idiomas: [],
  bandeira: '',
  lat: 0,
  lon: 0,
  raio: 1,
});

const MUNDO = [
  pais('A1', 'africa'),
  pais('A2', 'africa'),
  pais('E1', 'europa'),
  pais('T1', 'europa', false),
];

describe('the generated country data', () => {
  it('has the 195 countries that count, spread over the six continents', () => {
    expect(SOBERANOS).toHaveLength(195);
    const progresso = calcularProgresso(PAISES, new Map());
    expect(progresso.total).toBe(195);
    expect(progresso.porContinente.map((item) => item.total)).toEqual([54, 23, 12, 47, 45, 14]);
    expect(progresso.porContinente.map((item) => item.nome)).toEqual(
      CONTINENTES.map((continente) => continente.nome),
    );
  });

  it('counts the Vatican and Palestine, but not Taiwan, Kosovo or Greenland', () => {
    expect(paisPorId('VAT')?.soberano).toBe(true);
    expect(paisPorId('PSX')?.soberano).toBe(true);
    for (const id of ['TWN', 'KOS', 'GRL']) expect(paisPorId(id)?.soberano).toBe(false);
  });

  it('gives every country a name, a flag and an outline on the globe', () => {
    const outlines = new Set(getWorlds().high.ids);
    for (const item of PAISES) {
      expect(item.nome).not.toBe('');
      expect(item.bandeira).not.toBe('');
      expect(outlines.has(item.id)).toBe(true);
    }
    expect(paisPorId('JPN')).toMatchObject({
      nome: 'Japão',
      capital: 'Tóquio',
      continente: 'asia',
    });
  });
});

describe('the year of the populations', () => {
  it('is known for every country', () => {
    for (const item of PAISES) {
      expect(item.populacaoEm).toBeGreaterThanOrEqual(2011);
      expect(item.populacaoEm).toBeLessThanOrEqual(2020);
    }
    expect(paisPorId('JPN')!.populacaoEm).toBe(2019);
    expect(paisPorId('ERI')!.populacaoEm).toBe(2020);
  });
});

describe('facts the sources had wrong or in a misleading order', () => {
  it('shows the languages most used among the three on the card', () => {
    expect(formatarIdiomas(paisPorId('ZWE')!.idiomas)).toBe('Xona, ndebele do norte e inglês');
    expect(formatarIdiomas(paisPorId('NAM')!.idiomas)).toBe('Inglês, dongo e africâner');
    expect(formatarIdiomas(paisPorId('COD')!.idiomas)).toBe('Francês, lingala e suaíli');
    expect(formatarIdiomas(paisPorId('SGP')!.idiomas)).toBe('Inglês, chinês e malaio');
    expect(formatarIdiomas(paisPorId('MNE')!.idiomas)).toBe('Montenegrino');
  });

  it('names Hong Kong, Macau and Åland right', () => {
    expect(paisPorId('HKG')!.capital).toBe('Hong Kong');
    expect(paisPorId('MAC')!.capital).toBe('Macau');
    expect(paisPorId('ALD')!.nome).toBe('Ilhas Åland');
  });

  it('puts the middle of Indonesia between Sumatra and New Guinea', () => {
    const { lon, lat, raio } = paisPorId('IDN')!;
    expect(lon).toBeCloseTo(118, 0);
    expect(lat).toBeCloseTo(-2.5, 0);
    expect(raio).toBeGreaterThan(22);
  });
});

describe('sortearPais', () => {
  it('only draws countries that count, are not seen and belong to the continent', () => {
    const vistos = new Map([['A1', 1]]);
    expect(candidatos(MUNDO, vistos, 'todos').map((item) => item.id)).toEqual(['A2', 'E1']);
    expect(candidatos(MUNDO, vistos, 'africa').map((item) => item.id)).toEqual(['A2']);
    expect(sortearPais(MUNDO, vistos, 'europa', () => 0.99)?.id).toBe('E1');
  });

  it('uses the random number to pick', () => {
    expect(sortearPais(MUNDO, new Map(), 'todos', () => 0)?.id).toBe('A1');
    expect(sortearPais(MUNDO, new Map(), 'todos', () => 0.5)?.id).toBe('A2');
    expect(sortearPais(MUNDO, new Map(), 'todos', () => 0.999)?.id).toBe('E1');
  });

  it('avoids the country on screen unless it is the last one', () => {
    expect(sortearPais(MUNDO, new Map(), 'africa', () => 0, 'A1')?.id).toBe('A2');
    expect(sortearPais(MUNDO, new Map([['A2', 1]]), 'africa', () => 0, 'A1')?.id).toBe('A1');
  });

  it('draws nothing from a continent that is complete', () => {
    const vistos = new Map([
      ['A1', 1],
      ['A2', 2],
    ]);
    expect(sortearPais(MUNDO, vistos, 'africa')).toBeNull();
  });
});

describe('progress', () => {
  it('counts the seen countries in all and by continent, leaving territories out', () => {
    const progresso = calcularProgresso(
      MUNDO,
      new Map([
        ['A1', 1],
        ['T1', 2],
      ]),
    );
    expect(progresso).toMatchObject({ vistos: 1, total: 3 });
    expect(progresso.porContinente[0]).toMatchObject({ id: 'africa', vistos: 1, total: 2 });
    expect(progresso.porContinente[4]).toMatchObject({ id: 'europa', vistos: 0, total: 1 });
  });

  it('rounds the percentage and never shows 0% once something is seen', () => {
    expect(porcentagem({ vistos: 23, total: 195 })).toBe(12);
    expect(porcentagem({ vistos: 0, total: 195 })).toBe(0);
    expect(porcentagem({ vistos: 1, total: 195 })).toBe(1);
  });

  it('tells which continents were completed by the last mark', () => {
    const antes = calcularProgresso(MUNDO, new Map([['A1', 1]]));
    const depois = calcularProgresso(
      MUNDO,
      new Map([
        ['A1', 1],
        ['A2', 2],
      ]),
    );
    expect(continentesCompletados(antes, depois)).toEqual(['africa']);
    expect(continentesCompletados(depois, depois)).toEqual([]);
  });
});

describe('search and order', () => {
  it('ignores accents and capitals', () => {
    expect(normalizar('  ÁFRICA do Sul ')).toBe('africa do sul');
    expect(buscarPaises(PAISES, 'japao', 'todos').map((item) => item.nome)).toEqual(['Japão']);
  });

  it('takes a hyphen for a space, and many spaces for one', () => {
    const nomes = (texto: string) => buscarPaises(PAISES, texto, 'todos').map((item) => item.nome);
    expect(nomes('guine bissau')).toEqual(['Guiné-Bissau']);
    expect(nomes('timor leste')).toEqual(['Timor-Leste']);
    expect(nomes('papua nova guine')).toEqual(['Papua-Nova Guiné']);
    expect(nomes('Guiné-Bissau')).toEqual(['Guiné-Bissau']);
    expect(nomes('estados   unidos')).toContain('Estados Unidos');
  });

  it.each([
    ['holanda', 'Países Baixos', 'também: Holanda'],
    ['EUA', 'Estados Unidos', 'também: EUA'],
    ['inglat', 'Reino Unido', 'também: Inglaterra'],
    ['gales', 'Reino Unido', 'também: País de Gales'],
    ['cingapura', 'Singapura', 'também: Cingapura'],
    ['vietnam', 'Vietnã', 'também: Vietnam'],
    ['honiara', 'Ilhas Salomão', 'capital: Honiara'],
    ['delhi', 'Índia', 'capital: Nova Délhi'],
  ])('finds %s: %s, and says why', (texto, nome, nota) => {
    const achados = buscarPaises(PAISES, texto, 'todos');
    expect(achados.map((item) => item.nome)).toEqual([nome]);
    expect(notaDaBusca(achados[0]!, texto)).toBe(nota);
  });

  it('puts what the name says before other names and capitals', () => {
    const achados = buscarPaises(SOBERANOS, 'ho', 'todos');
    const nomes = achados.map((item) => item.nome);
    expect(nomes[0]).toBe('Honduras');
    expect(nomes.slice(-2)).toEqual(['Países Baixos', 'Ilhas Salomão']);
    expect(notaDaBusca(achados[0]!, 'ho')).toBeNull();
    expect(notaDaBusca(achados[0]!, '')).toBeNull();
  });

  it('gives other names only where they add something to the name', () => {
    for (const item of PAISES) {
      for (const outro of item.outros ?? []) {
        expect(normalizar(item.nome)).not.toContain(normalizar(outro));
      }
    }
  });

  it('puts names that start with the text first and respects the continent', () => {
    const nomes = buscarPaises(PAISES, 'guin', 'todos').map((item) => item.nome);
    expect(nomes.slice(0, 3)).toEqual(['Guiné', 'Guiné Equatorial', 'Guiné-Bissau']);
    expect(nomes).toContain('Papua-Nova Guiné');
    expect(buscarPaises(PAISES, 'guin', 'oceania').map((item) => item.nome)).toEqual([
      'Papua-Nova Guiné',
    ]);
    expect(buscarPaises(SOBERANOS, '', 'america-sul')).toHaveLength(12);
  });

  it('lists the seen countries with the latest first', () => {
    const vistos = new Map([
      ['BRA', 100],
      ['JPN', 300],
      ['FRA', 200],
    ]);
    expect(ordenarVistos(PAISES, vistos, 'todos').map((item) => item.id)).toEqual([
      'JPN',
      'FRA',
      'BRA',
    ]);
    expect(ordenarVistos(PAISES, vistos, 'asia').map((item) => item.id)).toEqual(['JPN']);
  });
});

describe('formats', () => {
  it('writes dates as on the approved screens', () => {
    const dia = new Date(2026, 10, 3, 15).getTime();
    expect(formatarDataLonga(dia)).toBe('3 de novembro de 2026');
    expect(formatarDataCurta(dia, new Date(2026, 11, 18).getTime())).toBe('3 nov');
    expect(formatarDataCurta(dia, new Date(2027, 0, 2).getTime())).toBe('3 nov 2026');
    expect(formatarDiaEMes(3, 10)).toBe('3 de novembro');
    expect(formatarMes(2026, 10)).toBe('novembro de 2026');
  });

  it('rounds populations', () => {
    expect(formatarPopulacao(124_500_000)).toBe('125 milhões');
    expect(formatarPopulacao(1_408_000_000)).toBe('1,4 bilhão');
    expect(formatarPopulacao(1_000_000)).toBe('1 milhão');
    expect(formatarPopulacao(2_800_000)).toBe('2,8 milhões');
    expect(formatarPopulacao(825_400)).toBe('825 mil');
    expect(formatarPopulacao(640)).toBe('640 habitantes');
  });

  it('tells a mark from an unmark, with the verb the name asks for', () => {
    expect(descreverMarcacao('Japão', true)).toBe('Japão entrou nos vistos');
    expect(descreverMarcacao('Honduras', false)).toBe('Honduras saiu dos vistos');
    expect(descreverMarcacao('Filipinas', true)).toBe('Filipinas entraram nos vistos');
    expect(descreverMarcacao('Estados Unidos', false)).toBe('Estados Unidos saíram dos vistos');
    expect(descreverMarcacao('Ilha de Man', true)).toBe('Ilha de Man entrou nos vistos');
    expect(descreverDispensa('Japão')).toBe('Japão voltou para o sorteio');
    expect(descreverDispensa('Maldivas')).toBe('Maldivas voltaram para o sorteio');
  });

  it('joins languages and counts countries', () => {
    expect(formatarIdiomas(['malgaxe', 'francês'])).toBe('Malgaxe e francês');
    expect(formatarIdiomas(['japonês'])).toBe('Japonês');
    expect(formatarIdiomas(['a', 'b', 'c', 'd'])).toBe('A, b e c');
    expect(formatarIdiomas([])).toBe('');
    expect(contarPaises(1)).toBe('1 país');
    expect(contarPaises(195)).toBe('195 países');
  });
});
