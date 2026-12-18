import { buildWorld, type RawCountry, type World } from '@/features/globo/world';

import high from './world-50m.json';
import low from './world-110m.json';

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
