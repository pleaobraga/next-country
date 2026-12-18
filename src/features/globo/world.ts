/** A country as `scripts/build-world.mjs` writes it: rings of flat [lon, lat, lon, lat, …] degrees. */
export type RawCountry = { id: string; rings: number[][] };

/**
 * The outlines packed for drawing. Every number lives in a typed array, so the whole thing is
 * copied once to the UI thread and read there without allocating.
 */
export type World = {
  /** Country ids, in the order the other arrays use. */
  ids: string[];
  /** x, y, z on the unit sphere for every point of every ring. */
  points: Float32Array;
  /** The point where each ring starts, plus a last entry for the end. */
  ringStart: Int32Array;
  /**
   * Five numbers per ring: the unit vector to its middle (3), minus the sine of its angular
   * radius (a ring is wholly behind the horizon when the dot product of its middle with the
   * view direction is below this), and the angular radius in radians.
   */
  caps: Float32Array;
  /** The ring where each country starts, plus a last entry for the end. */
  countryStart: Int32Array;
};

const RAD = Math.PI / 180;

/** Packs the generated outlines for `traceCountries`. */
export function buildWorld(countries: readonly RawCountry[]): World {
  let pointCount = 0;
  let ringCount = 0;
  for (const country of countries) {
    ringCount += country.rings.length;
    for (const ring of country.rings) pointCount += ring.length / 2;
  }

  const points = new Float32Array(pointCount * 3);
  const ringStart = new Int32Array(ringCount + 1);
  const caps = new Float32Array(ringCount * 5);
  const countryStart = new Int32Array(countries.length + 1);

  let point = 0;
  let ring = 0;
  countries.forEach((country, index) => {
    countryStart[index] = ring;
    for (const coordinates of country.rings) {
      ringStart[ring] = point;
      let sumX = 0;
      let sumY = 0;
      let sumZ = 0;
      for (let i = 0; i < coordinates.length; i += 2) {
        const lon = coordinates[i]! * RAD;
        const lat = coordinates[i + 1]! * RAD;
        const x = Math.cos(lat) * Math.sin(lon);
        const y = Math.sin(lat);
        const z = Math.cos(lat) * Math.cos(lon);
        points[point * 3] = x;
        points[point * 3 + 1] = y;
        points[point * 3 + 2] = z;
        sumX += x;
        sumY += y;
        sumZ += z;
        point++;
      }
      // The middle of the ring and how far its farthest point is from it.
      const length = Math.hypot(sumX, sumY, sumZ) || 1;
      const middleX = sumX / length;
      const middleY = sumY / length;
      const middleZ = sumZ / length;
      let smallestDot = 1;
      for (let p = ringStart[ring]!; p < point; p++) {
        const dot =
          points[p * 3]! * middleX + points[p * 3 + 1]! * middleY + points[p * 3 + 2]! * middleZ;
        if (dot < smallestDot) smallestDot = dot;
      }
      const angle = Math.acos(Math.max(-1, Math.min(1, smallestDot)));
      caps[ring * 5] = middleX;
      caps[ring * 5 + 1] = middleY;
      caps[ring * 5 + 2] = middleZ;
      caps[ring * 5 + 3] = angle >= Math.PI / 2 ? -1 : -Math.sin(angle);
      caps[ring * 5 + 4] = angle;
      ring++;
    }
  });
  ringStart[ring] = point;
  countryStart[countries.length] = ring;

  return { ids: countries.map((country) => country.id), points, ringStart, caps, countryStart };
}

/** The positions in `world` of the countries whose id is in `ids`, and of all the others. */
export function splitCountries(
  world: World,
  ids: ReadonlySet<string>,
): { inside: Int32Array; outside: Int32Array } {
  const inside: number[] = [];
  const outside: number[] = [];
  world.ids.forEach((id, index) => (ids.has(id) ? inside : outside).push(index));
  return { inside: Int32Array.from(inside), outside: Int32Array.from(outside) };
}
