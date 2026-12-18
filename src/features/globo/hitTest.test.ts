import { getWorlds } from '@/data/world';

import { countryAt, pointUnder, vectorOf } from './hitTest';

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
