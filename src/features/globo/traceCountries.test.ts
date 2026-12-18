import { traceCountries, type GlobeView, type PathSink } from './traceCountries';
import { buildWorld, splitCountries } from './world';

/** A square of `size` degrees a side around a place. */
const square = (lon: number, lat: number, size = 10) => {
  const h = size / 2;
  return [lon - h, lat - h, lon + h, lat - h, lon + h, lat + h, lon - h, lat + h];
};

const world = buildWorld([
  { id: 'FRONT', rings: [square(0, 0)] },
  { id: 'BACK', rings: [square(180, 0)] },
  { id: 'EDGE', rings: [square(90, 0, 20)] },
]);

const view: GlobeView = { lon: 0, lat: 0, cx: 100, cy: 100, radius: 100, width: 200, height: 200 };

function record() {
  const calls: (['moveTo' | 'lineTo', number, number] | ['close'])[] = [];
  const sink: PathSink = {
    moveTo: (x, y) => calls.push(['moveTo', x, y]),
    lineTo: (x, y) => calls.push(['lineTo', x, y]),
    close: () => calls.push(['close']),
  };
  return { sink, calls };
}

describe('buildWorld', () => {
  it('packs every point as a unit vector and marks where rings and countries start', () => {
    expect(world.ids).toEqual(['FRONT', 'BACK', 'EDGE']);
    expect(Array.from(world.ringStart)).toEqual([0, 4, 8, 12]);
    expect(Array.from(world.countryStart)).toEqual([0, 1, 2, 3]);
    for (let p = 0; p < world.points.length; p += 3) {
      expect(Math.hypot(world.points[p]!, world.points[p + 1]!, world.points[p + 2]!)).toBeCloseTo(
        1,
        5,
      );
    }
    // The middle of the first square faces the viewer at longitude 0, latitude 0.
    expect(world.caps[0]).toBeCloseTo(0, 5);
    expect(world.caps[1]).toBeCloseTo(0, 5);
    expect(world.caps[2]).toBeCloseTo(1, 5);
  });
});

describe('splitCountries', () => {
  it('separates the listed ids from the others', () => {
    const { inside, outside } = splitCountries(world, new Set(['BACK']));
    expect(Array.from(inside)).toEqual([1]);
    expect(Array.from(outside)).toEqual([0, 2]);
  });
});

describe('traceCountries', () => {
  it('draws a country facing the viewer around the middle of the sphere', () => {
    const { sink, calls } = record();

    const written = traceCountries(sink, world, [0], view);

    expect(written).toBe(4);
    expect(calls.map((call) => call[0])).toEqual(['moveTo', 'lineTo', 'lineTo', 'lineTo', 'close']);
    for (const call of calls) {
      if (call[0] === 'close') continue;
      // 5 degrees from the middle is about 8.7 units on a sphere of radius 100.
      expect(Math.abs(call[1] - 100)).toBeCloseTo(8.7, 0);
      expect(Math.abs(call[2] - 100)).toBeCloseTo(8.7, 0);
    }
    // North is up: the first corner (south-west) is left of and below the middle.
    expect(calls[0]).toEqual(['moveTo', expect.any(Number), expect.any(Number)]);
    expect((calls[0] as [string, number, number])[1]).toBeLessThan(100);
    expect((calls[0] as [string, number, number])[2]).toBeGreaterThan(100);
  });

  it('skips a country on the far side', () => {
    const { sink, calls } = record();

    expect(traceCountries(sink, world, [1], view)).toBe(0);
    expect(calls).toEqual([]);
  });

  it('pulls the hidden part of a country that crosses the horizon onto the rim', () => {
    const { sink, calls } = record();

    traceCountries(sink, world, [2], view);

    const drawn = calls.filter((call) => call[0] !== 'close') as [string, number, number][];
    expect(drawn).toHaveLength(4);
    for (const [, x, y] of drawn) {
      expect(Math.hypot(x - 100, y - 100)).toBeLessThanOrEqual(100.001);
    }
    // The two corners beyond 90 degrees of longitude sit exactly on the edge of the sphere.
    const onRim = drawn.filter(([, x, y]) => Math.abs(Math.hypot(x - 100, y - 100) - 100) < 0.001);
    expect(onRim).toHaveLength(2);
  });

  it('turns with the view: the far side comes to the front', () => {
    const { sink, calls } = record();

    traceCountries(sink, world, [1], { ...view, lon: Math.PI });

    expect(calls.filter((call) => call[0] !== 'close')).toHaveLength(4);
  });

  it('skips a ring that is off the canvas or too small to see', () => {
    const offCanvas = record();
    traceCountries(offCanvas.sink, world, [0], { ...view, cx: -500 });
    expect(offCanvas.calls).toEqual([]);

    const tiny = record();
    traceCountries(tiny.sink, world, [0], { ...view, radius: 2 });
    expect(tiny.calls).toEqual([]);
  });

  it('leaves out points closer than a pixel to the last one drawn', () => {
    const dense = buildWorld([
      { id: 'DENSE', rings: [[0, 0, 0.001, 0, 0.002, 0, 10, 0, 10, 10, 0, 10]] },
    ]);
    const { sink, calls } = record();

    const written = traceCountries(sink, dense, [0], view);

    expect(written).toBe(4);
    expect(calls.map((call) => call[0])).toEqual(['moveTo', 'lineTo', 'lineTo', 'lineTo', 'close']);
  });
});
