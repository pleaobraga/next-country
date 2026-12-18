import type { World } from './world';

/** What the outlines are written to: a Skia path builder on the phone, a recorder in the tests. */
export type PathSink = {
  moveTo(x: number, y: number): unknown;
  lineTo(x: number, y: number): unknown;
  close(): unknown;
};

/** How the globe is being looked at, and where it sits on the canvas. */
export type GlobeView = {
  /** Longitude and latitude, in radians, of the place facing the viewer. */
  lon: number;
  lat: number;
  /** Centre and radius of the sphere, in canvas units. */
  cx: number;
  cy: number;
  radius: number;
  /** Size of the canvas: rings wholly outside it are skipped. */
  width: number;
  height: number;
};

/** A ring that would cover less than this many canvas units is not drawn. */
const SMALLEST_RING = 0.6;
/** Square of the shortest step drawn: points closer than this to the last one are skipped. */
const SHORTEST_STEP_SQUARED = 0.5;

/**
 * Writes to `sink` the outline of the listed countries as seen from `view` (orthographic), and
 * returns how many points it wrote. `from` and `to` limit it to a part of the list. Rings behind the horizon, off the canvas or too small to see
 * are skipped; a ring that crosses the horizon has its hidden points pulled onto the rim, which
 * closes it along the edge of the sphere.
 *
 * Runs on the UI thread for every frame the globe moves, so it only reads typed arrays and
 * allocates nothing.
 */
export function traceCountries(
  sink: PathSink,
  world: World,
  countries: ArrayLike<number>,
  view: GlobeView,
  from = 0,
  to = countries.length,
): number {
  'worklet';
  const { points, ringStart, caps, countryStart } = world;
  const { cx, cy, radius, width, height } = view;
  const sinLon = Math.sin(view.lon);
  const cosLon = Math.cos(view.lon);
  const sinLat = Math.sin(view.lat);
  const cosLat = Math.cos(view.lat);
  // The direction the viewer looks from.
  const viewX = cosLat * sinLon;
  const viewY = sinLat;
  const viewZ = cosLat * cosLon;
  let written = 0;

  for (let k = from; k < to; k++) {
    const country = countries[k]!;
    const lastRing = countryStart[country + 1]!;
    for (let ring = countryStart[country]!; ring < lastRing; ring++) {
      const cap = ring * 5;
      const middleX = caps[cap]!;
      const middleY = caps[cap + 1]!;
      const middleZ = caps[cap + 2]!;
      if (middleX * viewX + middleY * viewY + middleZ * viewZ < caps[cap + 3]!) continue;

      const reach = caps[cap + 4]! * radius;
      if (reach < SMALLEST_RING) continue;

      const turnedZ = middleX * sinLon + middleZ * cosLon;
      const screenX = cx + radius * (middleX * cosLon - middleZ * sinLon);
      const screenY = cy - radius * (middleY * cosLat - turnedZ * sinLat);
      if (
        screenX + reach < 0 ||
        screenX - reach > width ||
        screenY + reach < 0 ||
        screenY - reach > height
      ) {
        continue;
      }

      const end = ringStart[ring + 1]!;
      let started = false;
      let lastX = 0;
      let lastY = 0;
      for (let i = ringStart[ring]!; i < end; i++) {
        const p = i * 3;
        const x = points[p]!;
        const y = points[p + 1]!;
        const z = points[p + 2]!;
        let flatX = x * cosLon - z * sinLon;
        const depth = x * sinLon + z * cosLon;
        let flatY = y * cosLat - depth * sinLat;
        if (y * sinLat + depth * cosLat < 0) {
          const length = Math.sqrt(flatX * flatX + flatY * flatY) || 1;
          flatX /= length;
          flatY /= length;
        }
        const drawX = cx + radius * flatX;
        const drawY = cy - radius * flatY;
        if (!started) {
          sink.moveTo(drawX, drawY);
          started = true;
        } else {
          const stepX = drawX - lastX;
          const stepY = drawY - lastY;
          if (stepX * stepX + stepY * stepY < SHORTEST_STEP_SQUARED) continue;
          sink.lineTo(drawX, drawY);
        }
        lastX = drawX;
        lastY = drawY;
        written++;
      }
      if (started) sink.close();
    }
  }
  return written;
}
