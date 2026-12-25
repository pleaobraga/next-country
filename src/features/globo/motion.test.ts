import { makeMutable } from 'react-native-reanimated';

import type { GlobeValues } from './Globe';
import { flyTo, hold, reveal, shorterTurn } from './motion';
import { paisPorId } from '@/data/paises';

const RAD = Math.PI / 180;

describe('shorterTurn', () => {
  it('goes forward across the date line when that is the shorter way', () => {
    expect(shorterTurn(350 * RAD, 10 * RAD)).toBeCloseTo(20 * RAD);
  });

  it('goes back when that is the shorter way', () => {
    expect(shorterTurn(10 * RAD, 350 * RAD)).toBeCloseTo(-20 * RAD);
  });

  it('keeps the turns the globe has already made', () => {
    expect(shorterTurn(730 * RAD, 20 * RAD)).toBeCloseTo(10 * RAD);
    expect(shorterTurn(-350 * RAD, -20 * RAD)).toBeCloseTo(-30 * RAD);
  });

  it('never turns more than half way round', () => {
    for (let target = -720; target <= 720; target += 35) {
      expect(Math.abs(shorterTurn(123 * RAD, target * RAD))).toBeLessThanOrEqual(Math.PI + 1e-9);
    }
  });
});

const values = () =>
  ({
    lon: makeMutable(0),
    lat: makeMutable(0),
    zoom: makeMutable(1),
    reveal: makeMutable(0),
  }) as unknown as GlobeValues;

describe('the animations of the globe', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('stops limiting how many countries are lit once the opening ends', () => {
    const globe = values();
    reveal(globe, 5);

    jest.advanceTimersByTime(700);
    expect(globe.reveal.get()).toBeLessThan(5);

    jest.advanceTimersByTime(2000);
    // A sixth country, marked later, is lit too.
    expect(globe.reveal.get()).toBeGreaterThan(195);
  });

  it('holds the globe where it is when a flight is given up', () => {
    const globe = values();
    flyTo(globe, paisPorId('JPN')!);
    jest.advanceTimersByTime(400);

    hold(globe);
    const { lon, lat } = { lon: globe.lon.get(), lat: globe.lat.get() };
    expect(lon).toBeGreaterThan(0);
    jest.advanceTimersByTime(2000);

    expect(globe.lon.get()).toBe(lon);
    expect(globe.lat.get()).toBe(lat);
  });
});
