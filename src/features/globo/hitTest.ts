import type { Places } from './Globe';
import type { World } from './world';

/** A point of the unit sphere, in the axes `buildWorld` uses. */
export type Vector = { x: number; y: number; z: number };

const RAD = Math.PI / 180;

export function vectorOf(lonDegrees: number, latDegrees: number): Vector {
  const lon = lonDegrees * RAD;
  const lat = latDegrees * RAD;
  return { x: Math.cos(lat) * Math.sin(lon), y: Math.sin(lat), z: Math.cos(lat) * Math.cos(lon) };
}

/**
 * The point of the sphere under a touch, or `null` when the touch is outside it. `dx` and `dy`
 * are the touch's distance from the centre of the sphere, in radii, to the right and upwards;
 * `lon` and `lat` (radians) are where the globe is turned to.
 */
export function pointUnder(dx: number, dy: number, lon: number, lat: number): Vector | null {
  const square = dx * dx + dy * dy;
  if (square > 1) return null;
  const front = Math.sqrt(1 - square);
  const y = dy * Math.cos(lat) + front * Math.sin(lat);
  const depth = -dy * Math.sin(lat) + front * Math.cos(lat);
  return {
    x: dx * Math.cos(lon) + depth * Math.sin(lon),
    y,
    z: -dx * Math.sin(lon) + depth * Math.cos(lon),
  };
}

/**
 * The position in `world` of the country at `point`, or -1. A touch that misses every country
 * still picks a small island or microstate within `slack` radians of it, since those are too
 * small to hit.
 */
export function countryAt(world: World, point: Vector, slack: number): number {
  const { points, ringStart, caps, countryStart } = world;
  // Two axes of the plane that touches the sphere at the point.
  const side = Math.abs(point.y) < 0.99 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  let ux = side.y * point.z - side.z * point.y;
  let uy = side.z * point.x - side.x * point.z;
  let uz = side.x * point.y - side.y * point.x;
  const length = Math.hypot(ux, uy, uz);
  ux /= length;
  uy /= length;
  uz /= length;
  const vx = point.y * uz - point.z * uy;
  const vy = point.z * ux - point.x * uz;
  const vz = point.x * uy - point.y * ux;

  let nearest = -1;
  let nearestGap = slack;
  for (let country = 0; country < world.ids.length; country++) {
    let inside = false;
    const lastRing = countryStart[country + 1]!;
    for (let ring = countryStart[country]!; ring < lastRing; ring++) {
      const cap = ring * 5;
      const dot = caps[cap]! * point.x + caps[cap + 1]! * point.y + caps[cap + 2]! * point.z;
      const reach = caps[cap + 4]!;
      const gap = Math.acos(Math.max(-1, Math.min(1, dot))) - reach;
      if (gap > 0) {
        if (reach < 3 * slack && gap < nearestGap) {
          nearestGap = gap;
          nearest = country;
        }
        continue;
      }
      // Count how many edges of the ring a line from the point crosses, on the plane.
      const end = ringStart[ring + 1]!;
      const start = ringStart[ring]!;
      let previousA = 0;
      let previousB = 0;
      for (let i = start; i <= end; i++) {
        const p = (i === end ? start : i) * 3;
        const x = points[p]!;
        const y = points[p + 1]!;
        const z = points[p + 2]!;
        let a = x * ux + y * uy + z * uz;
        let b = x * vx + y * vy + z * vz;
        if (x * point.x + y * point.y + z * point.z < 0) {
          // Behind the point: pushed out to the edge, as the drawing does.
          const far = Math.hypot(a, b) || 1;
          a /= far;
          b /= far;
        }
        if (i > start && b > 0 !== previousB > 0) {
          const crossing = previousA + ((0 - previousB) * (a - previousA)) / (b - previousB);
          if (crossing > 0) inside = !inside;
        }
        previousA = a;
        previousB = b;
      }
    }
    if (inside) return country;
  }
  return nearest;
}

/**
 * The country of `places` that is too small to aim at and closest to `point`, or `null`. It has to
 * be within `slack` radians of the point, and closer to it than the middle of `under`, the country
 * the point is on: a touch in the middle of Belgium is Belgium, not Luxembourg.
 */
export function nearestTiny(
  places: Places,
  point: Vector,
  under: string | null,
  tinySine: number,
  slack: number,
): string | null {
  const { ids, xyz, size } = places;
  const nearness = (index: number) =>
    xyz[index * 3]! * point.x + xyz[index * 3 + 1]! * point.y + xyz[index * 3 + 2]! * point.z;
  const underAt = under === null ? -1 : ids.indexOf(under);
  let best = Math.max(Math.cos(slack), underAt >= 0 ? nearness(underAt) : -1);
  let nearest: string | null = null;
  for (let index = 0; index < ids.length; index++) {
    if (size[index]! >= tinySine) continue;
    const near = nearness(index);
    if (near > best) {
      best = near;
      nearest = ids[index]!;
    }
  }
  return nearest;
}
