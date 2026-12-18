// Builds the country outlines the globe draws, from Natural Earth (public domain).
// Writes src/data/world-110m.json (the whole globe in view) and src/data/world-50m.json (zoomed
// in). The sources are downloaded once into .cache/natural-earth/, which is not committed; the
// generated files are.
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(root, '.cache/natural-earth');
const dataDir = path.join(root, 'src/data');
const SOURCE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';

async function source(scale) {
  const name = `ne_${scale}_admin_0_countries.geojson`;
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

const round = (value) => Math.round(value * 100) / 100;

/** A ring as flat [lon, lat, lon, lat, …], rounded, without repeated points or the closing one. */
function flatten(ring) {
  const out = [];
  for (const [lon, lat] of ring) {
    const x = round(lon);
    const y = round(lat);
    if (out.length >= 2 && out[out.length - 2] === x && out[out.length - 1] === y) continue;
    out.push(x, y);
  }
  if (out.length >= 4 && out[0] === out[out.length - 2] && out[1] === out[out.length - 1]) {
    out.length -= 2;
  }
  return out;
}

/** France's polygons outside Europe (French Guiana, Réunion, …) are drawn as their own entry. */
const isMainlandFrance = (polygon) => polygon[0][0][0] > -30 && polygon[0][0][1] > 30;

async function build(scale) {
  const geo = await source(scale);
  const countries = [];
  const add = (id, polygons) => {
    // Every ring, holes included: the globe fills with the even-odd rule, so an enclave such as
    // Lesotho stays visible when the country around it changes colour.
    const rings = polygons.flatMap((polygon) => polygon.map(flatten)).filter((r) => r.length >= 6);
    if (rings.length) countries.push({ id, rings });
  };
  for (const feature of geo.features) {
    const id = feature.properties.ADM0_A3;
    const { type, coordinates } = feature.geometry;
    const polygons = type === 'Polygon' ? [coordinates] : coordinates;
    if (id === 'FRA') {
      add('FRA', polygons.filter(isMainlandFrance));
      add(
        'FRA_OVERSEAS',
        polygons.filter((polygon) => !isMainlandFrance(polygon)),
      );
    } else {
      add(id, polygons);
    }
  }
  countries.sort((a, b) => (a.id < b.id ? -1 : 1));
  const file = path.join(dataDir, `world-${scale}.json`);
  // One array, one country per line.
  const text = '[\n' + countries.map((country) => JSON.stringify(country)).join(',\n') + '\n]\n';
  await mkdir(dataDir, { recursive: true });
  await writeFile(file, text);
  const points = countries.reduce((n, c) => n + c.rings.reduce((m, r) => m + r.length / 2, 0), 0);
  const rings = countries.reduce((n, c) => n + c.rings.length, 0);
  console.log(
    `src/data/world-${scale}.json: ${countries.length} entries, ${rings} rings, ${points} points, ${Math.round(text.length / 1024)} KB`,
  );
}

await build('110m');
await build('50m');
