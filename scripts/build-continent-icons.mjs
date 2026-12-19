// Draws one small silhouette per continent from the outlines the globe uses, for the icons of
// the list. Writes src/data/continent-shapes.json: { continent id: path data in a 96 x 96 box }.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const world = JSON.parse(readFileSync(at('../src/data/world-110m.json'), 'utf8'));
const countries = JSON.parse(readFileSync(at('../src/data/countries.json'), 'utf8'));
const continentOf = new Map(countries.map((country) => [country.id, country.continente]));

/** West, east, south and north of what each icon shows, in degrees. Far islands stay out. */
const WINDOW = {
  africa: [-19, 52, -36, 38],
  'america-norte': [-168, -52, 7, 83],
  'america-sul': [-82, -34, -56, 13],
  asia: [26, 146, -11, 56],
  europa: [-25, 45, 35, 71.5],
  oceania: [112, 180, -47, -1],
};
const SIZE = 96;
const PAD = 5;

const shapes = {};
for (const [id, [west, east, south, north]] of Object.entries(WINDOW)) {
  // Degrees of longitude are narrower away from the equator.
  const squeeze = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const width = (east - west) * squeeze;
  const height = north - south;
  const scale = (SIZE - 2 * PAD) / Math.max(width, height);
  const left = (SIZE - width * scale) / 2;
  const top = (SIZE - height * scale) / 2;
  let d = '';
  for (const country of world) {
    if (continentOf.get(country.id) !== id) continue;
    for (const ring of country.rings) {
      let sumLon = 0;
      let sumLat = 0;
      for (let i = 0; i < ring.length; i += 2) {
        sumLon += ring[i];
        sumLat += ring[i + 1];
      }
      const middleLon = sumLon / (ring.length / 2);
      const middleLat = sumLat / (ring.length / 2);
      if (middleLon < west || middleLon > east || middleLat < south || middleLat > north) continue;
      const points = [];
      for (let i = 0; i < ring.length; i += 2) {
        const lon = Math.min(east, Math.max(west, ring[i]));
        const lat = Math.min(north, Math.max(south, ring[i + 1]));
        const x = Math.round(left + (lon - west) * squeeze * scale);
        const y = Math.round(top + (north - lat) * scale);
        const point = `${x} ${y}`;
        if (points[points.length - 1] !== point) points.push(point);
      }
      if (new Set(points).size >= 3) d += `M${points.join('L')}Z`;
    }
  }
  if (!d) throw new Error(`No outline for ${id}`);
  shapes[id] = d;
}

writeFileSync(at('../src/data/continent-shapes.json'), `${JSON.stringify(shapes)}\n`);
console.log(`continent-shapes.json: ${Object.keys(shapes).join(', ')}`);
