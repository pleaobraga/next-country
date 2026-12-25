import { PAISES } from '@/data/paises';
import { getPlaces, getWorlds } from '@/data/world';

import { countryAt, nearestTiny, pointUnder, vectorOf } from './hitTest';

const world = getWorlds().high;
const at = (lon: number, lat: number, slack = 0) =>
  world.ids[countryAt(world, vectorOf(lon, lat), slack)] ?? null;

describe('countryAt', () => {
  it('finds the country under a point', () => {
    expect(at(-47.9, -15.8)).toBe('BRA');
    expect(at(139.7, 35.7)).toBe('JPN');
    expect(at(37.6, 55.75)).toBe('RUS');
    expect(at(-100, 40)).toBe('USA');
    expect(at(134, -25)).toBe('AUS');
  });

  it('finds nothing in the middle of the ocean', () => {
    expect(at(-30, 0)).toBeNull();
    expect(at(-140, 30, 0.02)).toBeNull();
  });

  it('tells an enclave from the country around it', () => {
    expect(at(28.2, -29.6)).toBe('LSO');
    expect(at(24, -30)).toBe('ZAF');
  });

  it('picks a tiny country near the touch, but only with slack', () => {
    expect(at(12.6, 41.9)).toBe('ITA');
    expect(at(179.1, -8.6)).toBeNull();
    expect(at(179.1, -8.6, 0.03)).toBe('TUV');
  });
});

describe('pointUnder', () => {
  it('gives the place facing the viewer for a touch on the centre', () => {
    const point = pointUnder(0, 0, (139 * Math.PI) / 180, (35 * Math.PI) / 180)!;
    const expected = vectorOf(139, 35);
    expect(point.x).toBeCloseTo(expected.x);
    expect(point.y).toBeCloseTo(expected.y);
    expect(point.z).toBeCloseTo(expected.z);
  });

  it('goes north for a touch above the centre and east for one to the right', () => {
    expect(pointUnder(0, 0.5, 0, 0)!.y).toBeCloseTo(0.5);
    expect(pointUnder(0.5, 0, 0, 0)!.x).toBeCloseTo(0.5);
  });

  it('is nothing outside the sphere', () => {
    expect(pointUnder(0.9, 0.9, 0, 0)).toBeNull();
  });
});

describe('nearestTiny', () => {
  const places = getPlaces();
  const RAD = Math.PI / 180;
  /** What a touch `off` units to the right of a country's middle picks, with a globe of `radius`. */
  const touch = (id: string, off: number, radius: number) => {
    const pais = PAISES.find((item) => item.id === id)!;
    const point = pointUnder(off / radius, 0, pais.lon * RAD, pais.lat * RAD)!;
    const under = world.ids[countryAt(world, point, 14 / radius)] ?? null;
    return nearestTiny(places, point, under, 6 / radius, 10 / radius) ?? under;
  };

  it.each(['VAT', 'SMR', 'AND', 'LIE', 'MCO', 'LUX'])(
    'picks %s with the finger 6 units off its middle',
    (id) => {
      for (const radius of [340, 700, 1350]) expect(touch(id, 6, radius)).toBe(id);
    },
  );

  it('leaves the big country around it easy to touch', () => {
    expect(touch('ITA', 0, 340)).toBe('ITA');
    expect(touch('ITA', 0, 1350)).toBe('ITA');
    expect(touch('BEL', 0, 340)).toBe('BEL');
    expect(touch('VAT', 14, 1350)).toBe('ITA');
  });

  it('picks every country touched on its middle', () => {
    for (const radius of [340, 700, 1350]) {
      const wrong = PAISES.filter((pais) => {
        const point = vectorOf(pais.lon, pais.lat);
        const under = world.ids[countryAt(world, point, 14 / radius)] ?? null;
        const tiny = nearestTiny(places, point, under, 6 / radius, 10 / radius);
        // New Zealand's middle is in the sea between its islands; no tiny country may take it.
        return tiny !== null && tiny !== pais.id;
      });
      expect(wrong.map((pais) => pais.nome)).toEqual([]);
    }
  });
});
