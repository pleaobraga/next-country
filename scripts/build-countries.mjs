// Builds src/data/countries.json: what the app knows about each country.
// Sources: Natural Earth (public domain) for population, capitals, position and size;
// the world-countries package for UN membership, region, languages and flag; and the names
// Node itself has for countries and languages in pt-BR.
// Run `pnpm world` first: it downloads the Natural Earth outlines this script also reads.
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(root, '.cache/natural-earth');
const SOURCE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';
const worldCountries = createRequire(import.meta.url)('world-countries');

async function source(name) {
  const file = path.join(cacheDir, name);
  try {
    await stat(file);
  } catch {
    console.log(`Downloading ${name}`);
    const response = await fetch(`${SOURCE}/${name}`);
    if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
    await mkdir(cacheDir, { recursive: true });
    await writeFile(file, new Uint8Array(await response.arrayBuffer()));
  }
  return JSON.parse(await readFile(file, 'utf8'));
}

/** Natural Earth ids that differ from the ISO code world-countries uses. */
const ISO_OF = { SDS: 'SSD', PSX: 'PSE', KOS: 'UNK', SAH: 'ESH', ALD: 'ALA' };

/** Not members of the UN, but counted among the 195: the two observer states. */
const OBSERVERS = new Set(['VAT', 'PSE']);

/** Names where the app does not use the one Node has for pt-BR. */
const NAMES = {
  CZE: 'República Tcheca',
  PSE: 'Palestina',
  COD: 'República Democrática do Congo',
  COG: 'República do Congo',
  VAT: 'Vaticano',
  HKG: 'Hong Kong',
  MAC: 'Macau',
  MMR: 'Mianmar',
  ESH: 'Saara Ocidental',
  ALA: 'Ilhas Åland',
};

/**
 * Other names a search finds a country by: older or foreign ones still in use, and the countries
 * inside the United Kingdom. Not the ones that only differ in accents, or that the name contains.
 */
const OTHER_NAMES = {
  AZE: ['Azerbaidjão'],
  BHR: ['Bahrein', 'Bahrain'],
  BLR: ['Belarus'],
  BEN: ['Benim', 'Daomé'],
  BFA: ['Burkina Faso', 'Alto Volta'],
  BGD: ['Bangladeche'],
  BIH: ['Bósnia-Herzegovina'],
  BWA: ['Botswana'],
  CIV: ["Côte d'Ivoire"],
  COD: ['Zaire', 'Congo-Kinshasa', 'RDC'],
  COG: ['Congo-Brazzaville'],
  CZE: ['Tchéquia', 'Chéquia'],
  DJI: ['Djibouti'],
  ARE: ['EAU'],
  ETH: ['Abissínia'],
  FJI: ['Fidji'],
  FLK: ['Ilhas Falkland'],
  FRO: ['Ilhas Féroe'],
  GBR: ['Inglaterra', 'Grã-Bretanha', 'Escócia', 'País de Gales', 'Irlanda do Norte'],
  GUY: ['Guyana'],
  IRN: ['Irão', 'Pérsia'],
  KGZ: ['Quirguízia'],
  KHM: ['Kampuchea'],
  KIR: ['Kiribati'],
  KWT: ['Coveite'],
  LKA: ['Ceilão'],
  LSO: ['Lesotho'],
  MDA: ['Moldova'],
  MMR: ['Myanmar', 'Birmânia'],
  MUS: ['Ilhas Maurício', 'Maurícia'],
  MWI: ['Malawi'],
  NLD: ['Holanda'],
  PRI: ['Puerto Rico'],
  QAT: ['Qatar'],
  RWA: ['Rwanda'],
  SGP: ['Cingapura'],
  SMR: ['São Marinho'],
  SWZ: ['Suazilândia', 'Eswatini'],
  SYC: ['Seychelles'],
  TCD: ['Tchad'],
  THA: ['Sião'],
  TJK: ['Tajiquistão'],
  TKM: ['Turquemenistão'],
  TLS: ['Timor Oriental'],
  TTO: ['Trindade e Tobago'],
  TUR: ['Türkiye'],
  TWN: ['Formosa'],
  UNK: ['Cossovo'],
  USA: ['EUA', 'USA', 'Estados Unidos da América'],
  UZB: ['Usbequistão'],
  VAT: ['Santa Sé'],
  VNM: ['Vietnam', 'Vietname'],
  YEM: ['Yemen'],
  ZWE: ['Zimbabwe', 'Rodésia'],
};

/** Capitals whose name in Natural Earth is the one used in Portugal, or missing. */
const CAPITALS = {
  RUS: 'Moscou',
  DNK: 'Copenhague',
  THA: 'Bangcoc',
  FIN: 'Helsinque',
  NLD: 'Amsterdã',
  IRN: 'Teerã',
  IRQ: 'Bagdá',
  ESP: 'Madri',
  IND: 'Nova Délhi',
  ISR: 'Jerusalém',
  PSE: 'Ramallah',
  TUN: 'Túnis',
  KEN: 'Nairóbi',
  CAN: 'Ottawa',
  VNM: 'Hanói',
  SGP: 'Singapura',
  MCO: 'Mônaco',
  VAT: 'Cidade do Vaticano',
  NPL: 'Katmandu',
  BGD: 'Daca',
  AFG: 'Cabul',
  PAK: 'Islamabad',
  SAU: 'Riad',
  ARE: 'Abu Dhabi',
  HRV: 'Zagreb',
  SVN: 'Liubliana',
  MKD: 'Escópia',
  LVA: 'Riga',
  EST: 'Tallinn',
  LTU: 'Vilnius',
  BLR: 'Minsk',
  UKR: 'Kiev',
  MDA: 'Chisinau',
  ARM: 'Erevan',
  GEO: 'Tbilisi',
  AZE: 'Baku',
  KAZ: 'Astana',
  KGZ: 'Bishkek',
  TJK: 'Duchambé',
  TKM: 'Asgabate',
  UZB: 'Tashkent',
  MNG: 'Ulan Bator',
  PRK: 'Pyongyang',
  KOR: 'Seul',
  CHN: 'Pequim',
  JPN: 'Tóquio',
  PHL: 'Manila',
  IDN: 'Jacarta',
  MYS: 'Kuala Lumpur',
  KHM: 'Phnom Penh',
  LAO: 'Vientiane',
  MMR: 'Naypyidaw',
  LKA: 'Colombo',
  AUS: 'Camberra',
  NZL: 'Wellington',
  ZAF: 'Pretória',
  BOL: 'La Paz',
  URY: 'Montevidéu',
  PRY: 'Assunção',
  DOM: 'Santo Domingo',
  SLV: 'San Salvador',
  CRI: 'San José',
  HTI: 'Porto Príncipe',
  CUB: 'Havana',
  MEX: 'Cidade do México',
  GTM: 'Cidade da Guatemala',
  PAN: 'Cidade do Panamá',
  USA: 'Washington',
  CHE: 'Berna',
  SWE: 'Estocolmo',
  POL: 'Varsóvia',
  ROU: 'Bucareste',
  BGR: 'Sófia',
  SRB: 'Belgrado',
  GRC: 'Atenas',
  CZE: 'Praga',
  AUT: 'Viena',
  BEL: 'Bruxelas',
  GBR: 'Londres',
  IRL: 'Dublin',
  ITA: 'Roma',
  PRT: 'Lisboa',
  EGY: 'Cairo',
  DZA: 'Argel',
  LBY: 'Trípoli',
  ETH: 'Adis Abeba',
  SOM: 'Mogadíscio',
  SDN: 'Cartum',
  UGA: 'Kampala',
  ZMB: 'Lusaka',
  MWI: 'Lilongwe',
  BWA: 'Gaborone',
  NAM: 'Windhoek',
  CMR: 'Iaundé',
  GHA: 'Acra',
  SEN: 'Dacar',
  MLI: 'Bamako',
  BFA: 'Uagadugu',
  NER: 'Niamei',
  TCD: 'Jamena',
  GIN: 'Conacri',
  BEN: 'Porto-Novo',
  CIV: 'Yamoussoukro',
  NGA: 'Abuja',
  TZA: 'Dodoma',
  BDI: 'Gitega',
  SWZ: 'Mbabane',
  LSO: 'Maseru',
  COM: 'Moroni',
  SYC: 'Vitória',
  MUS: 'Port Louis',
  TUR: 'Ancara',
  SYR: 'Damasco',
  LBN: 'Beirute',
  JOR: 'Amã',
  KWT: 'Cidade do Kuwait',
  QAT: 'Doha',
  BHR: 'Manama',
  OMN: 'Mascate',
  YEM: 'Sanaa',
  CYP: 'Nicósia',
  MLT: 'Valeta',
  LUX: 'Luxemburgo',
  LIE: 'Vaduz',
  AND: 'Andorra-a-Velha',
  SMR: 'San Marino',
  ISL: 'Reykjavik',
  NOR: 'Oslo',
  BTN: 'Timbu',
  MDV: 'Malé',
  BRN: 'Bandar Seri Begawan',
  TLS: 'Díli',
  PNG: 'Port Moresby',
  FJI: 'Suva',
  TWN: 'Taipé',
  DJI: 'Djibuti',
  PLW: 'Ngerulmud',
  COG: 'Brazzaville',
  KIR: 'Tarawa',
  HKG: 'Hong Kong',
  MAC: 'Macau',
};

/** Language names Node does not have, or has in a form too long for a card. */
const LANGUAGES = {
  nno: 'norueguês',
  nob: 'norueguês',
  smi: 'sami',
  nrf: 'normando',
  bwg: 'barwe',
  cmn: 'mandarim',
  zho: 'chinês',
  prs: 'dari',
  pus: 'pastó',
  kal: 'groenlandês',
  hgm: 'haiǁom',
  kck: 'kalanga',
  khi: 'khoisan',
  ndc: 'ndau',
  toi: 'tonga',
  zib: 'língua de sinais zimbabuense',
  nzs: 'língua de sinais neozelandesa',
  bsl: 'língua de sinais boliviana',
  bar: 'alemão',
  ber: 'berbere',
  cnr: 'montenegrino',
};

const WIDESPREAD = ['espanhol', 'português', 'inglês', 'francês'];
/** Where the card, which shows three languages, would leave out the ones most used. */
const LANGUAGE_ORDER = {
  ISR: ['hebraico', 'árabe'],
  CHE: ['alemão', 'francês', 'italiano'],
  ZAF: ['zulu', 'xhosa', 'africâner'],
  ZWE: ['xona', 'ndebele do norte', 'inglês'],
  NAM: ['inglês', 'dongo', 'africâner'],
  COD: ['francês', 'lingala', 'suaíli'],
  SGP: ['inglês', 'chinês', 'malaio'],
};

const CONTINENT_OF = (country) => {
  if (country.region === 'Africa') return 'africa';
  if (country.region === 'Asia') return 'asia';
  if (country.region === 'Europe') return 'europa';
  if (country.region === 'Oceania') return 'oceania';
  if (country.region === 'Americas') {
    return country.subregion === 'South America' ? 'america-sul' : 'america-norte';
  }
  return null;
};

const RAD = Math.PI / 180;
const unit = (lon, lat) => [
  Math.cos(lat * RAD) * Math.sin(lon * RAD),
  Math.sin(lat * RAD),
  Math.cos(lat * RAD) * Math.cos(lon * RAD),
];
const angleBetween = (a, b) =>
  Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / RAD;

/** Countries that are a chain of big islands: the globe shows all of them, not the biggest one. */
const WHOLE = new Set(['IDN']);

/** The middle of a whole country, from the box around it, and how far it reaches from there. */
function placeWhole(geometry) {
  const points = geometry.coordinates.flat(2);
  const middleOf = (values) => (Math.min(...values) + Math.max(...values)) / 2;
  const lon = middleOf(points.map((point) => point[0]));
  const lat = middleOf(points.map((point) => point[1]));
  const reach = Math.max(...points.map((point) => angleBetween(unit(lon, lat), unit(...point))));
  const round = (value) => Math.round(value * 100) / 100;
  return { lat: round(lat), lon: round(lon), raio: round(reach) };
}

/** The middle of the biggest piece of a country and how far that piece reaches from it. */
function place(geometry, label) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  let best = null;
  for (const polygon of polygons) {
    const ring = polygon[0];
    const sum = [0, 0, 0];
    for (const [lon, lat] of ring) {
      const p = unit(lon, lat);
      sum[0] += p[0];
      sum[1] += p[1];
      sum[2] += p[2];
    }
    const length = Math.hypot(...sum) || 1;
    const middle = sum.map((v) => v / length);
    let reach = 0;
    for (const [lon, lat] of ring) reach = Math.max(reach, angleBetween(middle, unit(lon, lat)));
    if (!best || reach > best.reach) best = { middle, reach, ring };
  }
  // Natural Earth's label point sits inside the country; use it when it is in the biggest piece.
  let centre = best.middle;
  if (label && angleBetween(best.middle, unit(label[0], label[1])) <= best.reach) {
    centre = unit(label[0], label[1]);
  }
  let reach = 0;
  for (const [lon, lat] of best.ring) reach = Math.max(reach, angleBetween(centre, unit(lon, lat)));
  return {
    lat: Math.round((Math.asin(centre[1]) / RAD) * 100) / 100,
    lon: Math.round((Math.atan2(centre[0], centre[2]) / RAD) * 100) / 100,
    raio: Math.max(0.05, Math.round(reach * 100) / 100),
  };
}

const regionNames = new Intl.DisplayNames('pt-BR', { type: 'region' });
const languageNames = new Intl.DisplayNames('pt-BR', { type: 'language' });
const unknownLanguages = new Set();

function languagesOf(country) {
  const names = [];
  for (const code of Object.keys(country.languages ?? {})) {
    let name = LANGUAGES[code];
    if (!name) {
      try {
        name = languageNames.of(code);
      } catch {
        name = code;
      }
      if (!name || name === code) {
        unknownLanguages.add(`${code} (${country.languages[code]})`);
        continue;
      }
    }
    name = name.toLocaleLowerCase('pt-BR');
    if (!names.includes(name) && !name.startsWith('língua de sinais')) names.push(name);
  }
  if (LANGUAGE_ORDER[country.cca3]) return LANGUAGE_ORDER[country.cca3];
  // The source lists languages by code. Where a European language is the one most spoken
  // (the Americas and Oceania) it goes first; elsewhere the local languages do.
  const brought = (name) => WIDESPREAD.includes(name);
  const first = ['Americas', 'Oceania'].includes(country.region);
  return [
    ...names.filter((name) => brought(name) === first),
    ...names.filter((name) => brought(name) !== first),
  ];
}

const outlines = await source('ne_50m_admin_0_countries.geojson');
const places = await source('ne_110m_populated_places.geojson');

const capitalOf = new Map();
for (const feature of places.features) {
  const p = feature.properties;
  if (p.FEATURECLA !== 'Admin-0 capital') continue;
  if (!capitalOf.has(p.ADM0_A3)) capitalOf.set(p.ADM0_A3, p.NAME_PT || p.NAME);
}

const byIso = new Map(worldCountries.map((country) => [country.cca3, country]));
const countries = [];
const skipped = [];
for (const feature of outlines.features) {
  const p = feature.properties;
  const id = p.ADM0_A3;
  const iso = ISO_OF[id] ?? id;
  const country = byIso.get(iso);
  // Disputed strips, bases and reefs Natural Earth lists apart: drawn, but not something to mark.
  if (!country) {
    skipped.push(id);
    continue;
  }
  const continente = CONTINENT_OF(country);
  if (!continente) continue;
  const label = Number.isFinite(p.LABEL_X) ? [p.LABEL_X, p.LABEL_Y] : null;
  countries.push({
    id,
    nome: NAMES[iso] ?? regionNames.of(country.cca2),
    ...(OTHER_NAMES[iso] && { outros: OTHER_NAMES[iso] }),
    continente,
    soberano: country.unMember || OBSERVERS.has(iso),
    capital: CAPITALS[iso] ?? capitalOf.get(id) ?? country.capital?.[0] ?? '',
    populacao: Math.round(p.POP_EST),
    populacaoEm: p.POP_YEAR,
    idiomas: languagesOf(country),
    bandeira: country.flag,
    ...(WHOLE.has(iso) ? placeWhole(feature.geometry) : place(feature.geometry, label)),
  });
}

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base' });
countries.sort((a, b) => collator.compare(a.nome, b.nome));

const file = path.join(root, 'src/data/countries.json');
const text = '[\n' + countries.map((country) => JSON.stringify(country)).join(',\n') + '\n]\n';
await writeFile(file, text);

const lost = Object.keys(OTHER_NAMES).filter(
  (iso) => !countries.some((country) => (ISO_OF[country.id] ?? country.id) === iso),
);
if (lost.length) console.log('Other names for no country:', lost.join(' '));

const sovereign = countries.filter((country) => country.soberano);
const perContinent = {};
for (const country of sovereign) {
  perContinent[country.continente] = (perContinent[country.continente] ?? 0) + 1;
}
console.log(
  `src/data/countries.json: ${countries.length} entries, ${sovereign.length} sovereign`,
  perContinent,
);
console.log('Not in the list:', skipped.join(' '));
if (unknownLanguages.size) console.log('Languages left out:', [...unknownLanguages].join(', '));
