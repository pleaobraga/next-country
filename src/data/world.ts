import type { Places } from '@/features/globo/Globe';
import { buildWorld, type RawCountry, type World } from '@/features/globo/world';

import high from './world-50m.json';
import low from './world-110m.json';
import { PAISES } from './paises';

let worlds: { low: World; high: World } | undefined;

/**
 * The outlines the globe draws, packed once on first use: `low` for the whole globe in view,
 * `high` for when it is zoomed in.
 */
export function getWorlds(): { low: World; high: World } {
  worlds ??= {
    low: buildWorld(low as RawCountry[]),
    high: buildWorld(high as RawCountry[]),
  };
  return worlds;
}

let places: Places | undefined;

/** Where each country of the list is on the sphere and how big it is, for the globe's dots. */
export function getPlaces(): Places {
  if (!places) {
    const RAD = Math.PI / 180;
    const xyz = new Float32Array(PAISES.length * 3);
    const size = new Float32Array(PAISES.length);
    PAISES.forEach((pais, index) => {
      const lon = pais.lon * RAD;
      const lat = pais.lat * RAD;
      xyz[index * 3] = Math.cos(lat) * Math.sin(lon);
      xyz[index * 3 + 1] = Math.sin(lat);
      xyz[index * 3 + 2] = Math.cos(lat) * Math.cos(lon);
      size[index] = Math.sin(pais.raio * RAD);
    });
    places = { ids: PAISES.map((pais) => pais.id), xyz, size };
  }
  return places;
}
