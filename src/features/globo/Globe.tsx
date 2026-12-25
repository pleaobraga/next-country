import {
  Canvas,
  Circle,
  FillType,
  Group,
  LinearGradient,
  Path,
  Rect as Area,
  Skia,
  rect,
  vec,
} from '@shopify/react-native-skia';
import { useCallback, useMemo } from 'react';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import {
  cancelAnimation,
  useDerivedValue,
  useSharedValue,
  withDecay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors } from '@/theme/tokens';

import { countryAt, nearestTiny, pointUnder } from './hitTest';
import { traceCountries } from './traceCountries';
import type { World } from './world';

/** A box of the canvas, in its units. */
export type Rect = { x: number; y: number; width: number; height: number };

/** Everything about the globe that moves: driven by the fingers and by the animations. */
export type GlobeValues = {
  /** Longitude and latitude, in radians, of the place facing the viewer. */
  lon: SharedValue<number>;
  lat: SharedValue<number>;
  /** 1 shows the whole globe. */
  zoom: SharedValue<number>;
  /** 0 with the globe in its place on the map screen, 1 with it taking the screen. */
  focusT: SharedValue<number>;
  /** How many of the seen countries are lit, oldest first: the opening lights them one by one. */
  reveal: SharedValue<number>;
  /** The country in focus: how white its fill and its outline are, from 0 to 1. */
  focusFill: SharedValue<number>;
  focusStroke: SharedValue<number>;
  /** The wave that leaves a country when it is marked: 0 at the start, 1 when it is gone. */
  pulse: SharedValue<number>;
  /** How bright the outline of the continent being celebrated is, from 0 to 1. */
  glow: SharedValue<number>;
  /** How much the countries outside the picked continent are dimmed, from 0 to 1. */
  dim: SharedValue<number>;
};

/** Where every country is and how big it looks, for the dots that stand for the tiny ones. */
export type Places = {
  ids: string[];
  /** x, y, z on the unit sphere, three per country. */
  xyz: Float32Array;
  /** The sine of the angle each one reaches from its middle. */
  size: Float32Array;
};

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 8;
/** Where a double tap zooms to; a second one goes back to the whole globe. */
export const DOUBLE_TAP_ZOOM = 3;
/** A value of `reveal` that lights every seen country, those marked later included. */
export const EVERY_ONE_LIT = 100000;
/** The detailed outlines are drawn once the sphere's radius passes this, in canvas units. */
const HIGH_DETAIL_RADIUS = 330;
/** The globe cannot be tipped all the way to a pole. */
const MAX_LAT = (80 * Math.PI) / 180;
/** The sphere's radius at zoom 1, as a share of the smaller side of its box. */
const RADIUS_SHARE = 0.47;
/** A country smaller than this on screen is drawn as a dot. */
const DOT_BELOW = 3;
/** How far from a small country a touch still picks it, in canvas units. */
const TOUCH_SLACK = 14;
/** The same for one inside a bigger country (the Vatican), which must stay easy to touch too. */
const TINY_SLACK = 10;
/** A country smaller than this on screen is tiny: a finger cannot aim inside it. */
const TINY_BELOW = 2 * DOT_BELOW;
/** The dot of the next country to watch: a country smaller than it is drawn as the dot. */
const NEXT_DOT = 4;
/** How far a finger may slide and still be a tap; farther, it is a drag. */
const TAP_SLIDE = 10;
/** How far apart, at most, the two taps of a double tap are. */
const DOUBLE_TAP_SPREAD = 40;
/** How much of the sea's colour covers a country outside the picked continent. */
const DIM_COVER = 0.62;

/** The Atlantic, as on the approved screen: where the globe faces when it starts. */
const START = { lon: -18, lat: 18 };

/** How far the shade under Android's clock takes to fade away, in canvas units. */
const SHADE_FADE = 25;
/** The shade is the background's colour, almost solid and then none of it. */
const SHADE = [`${colors.background}D1`, `${colors.background}D1`, `${colors.background}00`];

/** Starts facing `start` (in degrees), with every seen country lit. */
export function useGlobeValues(start: { lon: number; lat: number } = START): GlobeValues {
  const lon = useSharedValue((start.lon * Math.PI) / 180);
  const lat = useSharedValue(Math.max(-MAX_LAT, Math.min(MAX_LAT, (start.lat * Math.PI) / 180)));
  const zoom = useSharedValue(1);
  const focusT = useSharedValue(0);
  const reveal = useSharedValue(EVERY_ONE_LIT);
  const focusFill = useSharedValue(0);
  const focusStroke = useSharedValue(0);
  const pulse = useSharedValue(1);
  const glow = useSharedValue(0);
  const dim = useSharedValue(0);
  return useMemo(
    () => ({ lon, lat, zoom, focusT, reveal, focusFill, focusStroke, pulse, glow, dim }),
    [lon, lat, zoom, focusT, reveal, focusFill, focusStroke, pulse, glow, dim],
  );
}

/** Centre and radius (at zoom 1) of the sphere, `t` of the way from its home box to its focus box. */
export function placeGlobe(home: Rect, focus: Rect, t: number) {
  'worklet';
  const homeRadius = Math.min(home.width, home.height) * RADIUS_SHARE;
  const focusRadius = Math.min(focus.width, focus.height) * RADIUS_SHARE;
  const homeX = home.x + home.width / 2;
  const homeY = home.y + home.height / 2;
  return {
    cx: homeX + (focus.x + focus.width / 2 - homeX) * t,
    cy: homeY + (focus.y + focus.height / 2 - homeY) * t,
    radius: homeRadius + (focusRadius - homeRadius) * t,
  };
}

/** The positions in `world` of the listed countries, in the order listed. */
function positions(world: World, ids: readonly string[]): Int32Array {
  const at = new Map(world.ids.map((id, index) => [id, index]));
  return Int32Array.from(ids.map((id) => at.get(id) ?? -1).filter((index) => index >= 0));
}

function lists(
  world: World,
  seen: readonly string[],
  glow: readonly string[],
  lit: readonly string[],
) {
  const seenSet = new Set(seen);
  return {
    seen: positions(world, seen),
    unseen: positions(
      world,
      world.ids.filter((id) => !seenSet.has(id)),
    ),
    glow: positions(world, glow),
    lit: positions(world, lit),
  };
}

type Props = {
  /** Outlines for the whole globe in view, and for when it is zoomed in. */
  low: World;
  high: World;
  places: Places;
  /** Ids of the countries drawn in the "seen" colour, the one seen first coming first. */
  seen: readonly string[];
  /** The country in focus: selected on the map, or the one that was drawn. */
  focusId: string | null;
  /** The next country to watch, which stays white. */
  nextId: string | null;
  /** The countries whose outline glows: a continent that was just completed. */
  glowIds: readonly string[];
  /** The countries that stay bright while `values.dim` dims the rest: a picked continent. */
  litIds: readonly string[];
  /** How tall Android's status bar is: a shade over the globe keeps the clock readable there. */
  statusBar: number;
  /** Size of the canvas. */
  width: number;
  height: number;
  /** Where the globe sits on the map screen, and where it sits when it takes the screen. */
  home: Rect;
  focus: Rect;
  values: GlobeValues;
  /** Whether the fingers move it. Off while the draw spins it. */
  interactive: boolean;
  /** A touch on a country (its id) or on anything else (`null`). */
  onTap: (id: string | null) => void;
};

/**
 * The globe: drag to turn it, pinch or double tap to zoom, tap a country to pick it. Every frame
 * it moves, the outlines of the countries facing the viewer are projected again on the UI thread
 * and handed to Skia as a few paths, one per colour.
 */
export function Globe({
  low,
  high,
  places,
  seen,
  focusId,
  nextId,
  glowIds,
  litIds,
  statusBar,
  width,
  height,
  home,
  focus,
  values,
  interactive,
  onTap,
}: Props) {
  const { lon, lat, zoom, focusT, reveal, focusFill, focusStroke, pulse, glow, dim } = values;

  const drawn = useMemo(() => {
    const seenSet = new Set(seen);
    const litSet = new Set(litIds);
    const indexes = places.ids.map((_, index) => index);
    return {
      low: lists(low, seen, glowIds, litIds),
      high: lists(high, seen, glowIds, litIds),
      seenDots: Int32Array.from(indexes.filter((index) => seenSet.has(places.ids[index]!))),
      litPlace: Uint8Array.from(places.ids, (id) => (litSet.has(id) ? 1 : 0)),
      unseenDots: Int32Array.from(indexes.filter((index) => !seenSet.has(places.ids[index]!))),
      focusLow: focusId === null ? -1 : low.ids.indexOf(focusId),
      focusHigh: focusId === null ? -1 : high.ids.indexOf(focusId),
      focusPlace: focusId === null ? -1 : places.ids.indexOf(focusId),
      nextLow: nextId === null ? -1 : low.ids.indexOf(nextId),
      nextHigh: nextId === null ? -1 : high.ids.indexOf(nextId),
      nextPlace: nextId === null ? -1 : places.ids.indexOf(nextId),
    };
  }, [low, high, places, seen, glowIds, litIds, focusId, nextId]);

  const frame = useDerivedValue(() => {
    const spot = placeGlobe(home, focus, focusT.get());
    const radius = spot.radius * zoom.get();
    const detailed = radius >= HIGH_DETAIL_RADIUS;
    const world = detailed ? high : low;
    const list = detailed ? drawn.high : drawn.low;
    const view = {
      lon: lon.get(),
      lat: lat.get(),
      cx: spot.cx,
      cy: spot.cy,
      radius,
      width,
      height,
    };
    const lit = Math.max(0, Math.min(list.seen.length, Math.floor(reveal.get())));

    const landBuilder = Skia.PathBuilder.Make();
    landBuilder.setFillType(FillType.EvenOdd);
    traceCountries(landBuilder, world, list.unseen, view);
    traceCountries(landBuilder, world, list.seen, view, lit);
    const seenBuilder = Skia.PathBuilder.Make();
    seenBuilder.setFillType(FillType.EvenOdd);
    traceCountries(seenBuilder, world, list.seen, view, 0, lit);
    const focusBuilder = Skia.PathBuilder.Make();
    focusBuilder.setFillType(FillType.EvenOdd);
    const focusAt = detailed ? drawn.focusHigh : drawn.focusLow;
    if (focusAt >= 0) traceCountries(focusBuilder, world, [focusAt], view);
    const nextBuilder = Skia.PathBuilder.Make();
    nextBuilder.setFillType(FillType.EvenOdd);
    const nextAt = detailed ? drawn.nextHigh : drawn.nextLow;
    if (nextAt >= 0 && places.size[drawn.nextPlace]! * radius >= NEXT_DOT) {
      traceCountries(nextBuilder, world, [nextAt], view);
    }
    const glowBuilder = Skia.PathBuilder.Make();
    glowBuilder.setFillType(FillType.EvenOdd);
    if (glow.get() > 0) traceCountries(glowBuilder, world, list.glow, view);
    // The picked continent, which gets brighter, and the whole sphere with it cut out, which
    // gets dimmed.
    const litBuilder = Skia.PathBuilder.Make();
    litBuilder.setFillType(FillType.EvenOdd);
    const dimBuilder = Skia.PathBuilder.Make();
    dimBuilder.setFillType(FillType.EvenOdd);
    const dimming = dim.get() > 0 && list.lit.length > 0;
    if (dimming) traceCountries(litBuilder, world, list.lit, view);
    const litPath = litBuilder.detach();
    if (dimming) {
      dimBuilder.addCircle(spot.cx, spot.cy, radius);
      dimBuilder.addPath(litPath);
    }

    // Countries too small to see get a dot; the ones not seen yet only when zoomed in.
    const sinLon = Math.sin(view.lon);
    const cosLon = Math.cos(view.lon);
    const sinLat = Math.sin(view.lat);
    const cosLat = Math.cos(view.lat);
    const seenDots = Skia.PathBuilder.Make();
    // The seen dots outside the picked continent: drawn under what dims the rest.
    const dimmedDots = Skia.PathBuilder.Make();
    const unseenDots = Skia.PathBuilder.Make();
    const nextDot = Skia.PathBuilder.Make();
    // The seen, the unseen, the one in focus and the next one.
    for (let pass = 0; pass < 4; pass++) {
      const dots = pass === 0 ? drawn.seenDots : drawn.unseenDots;
      if (pass === 1 && !detailed) continue;
      // During the opening the dots wait for the countries to finish lighting up.
      if (pass === 0 && lit < list.seen.length) continue;
      const count = pass >= 2 ? 1 : dots.length;
      const below = pass === 2 ? 2 * DOT_BELOW : pass === 3 ? NEXT_DOT : DOT_BELOW;
      for (let k = 0; k < count; k++) {
        const index = pass === 2 ? drawn.focusPlace : pass === 3 ? drawn.nextPlace : dots[k]!;
        if (index < 0) continue;
        const size = places.size[index]! * radius;
        if (size >= below) continue;
        const x = places.xyz[index * 3]!;
        const y = places.xyz[index * 3 + 1]!;
        const z = places.xyz[index * 3 + 2]!;
        const depth = x * sinLon + z * cosLon;
        if (y * sinLat + depth * cosLat < 0.05) continue;
        const dotX = spot.cx + radius * (x * cosLon - z * sinLon);
        const dotY = spot.cy - radius * (y * cosLat - depth * sinLat);
        const under = dimming && drawn.litPlace[index] === 0;
        if (pass === 0) (under ? dimmedDots : seenDots).addCircle(dotX, dotY, 3);
        else if (pass === 1) unseenDots.addCircle(dotX, dotY, 2.5);
        else if (pass === 2) focusBuilder.addCircle(dotX, dotY, 7);
        else (under ? nextBuilder : nextDot).addCircle(dotX, dotY, NEXT_DOT);
      }
    }

    return {
      land: landBuilder.detach(),
      seen: seenBuilder.detach(),
      focus: focusBuilder.detach(),
      next: nextBuilder.detach(),
      nextDot: nextDot.detach(),
      glow: glowBuilder.detach(),
      lit: litPath,
      dim: dimBuilder.detach(),
      seenDots: seenDots.detach(),
      dimmedDots: dimmedDots.detach(),
      unseenDots: unseenDots.detach(),
      cx: spot.cx,
      cy: spot.cy,
      radius,
    };
  });
  const landPath = useDerivedValue(() => frame.get().land);
  const seenPath = useDerivedValue(() => frame.get().seen);
  const focusPath = useDerivedValue(() => frame.get().focus);
  const nextPath = useDerivedValue(() => frame.get().next);
  const nextDotPath = useDerivedValue(() => frame.get().nextDot);
  const glowPath = useDerivedValue(() => frame.get().glow);
  const litPath = useDerivedValue(() => frame.get().lit);
  const dimPath = useDerivedValue(() => frame.get().dim);
  const seenDotsPath = useDerivedValue(() => frame.get().seenDots);
  const dimmedDotsPath = useDerivedValue(() => frame.get().dimmedDots);
  const unseenDotsPath = useDerivedValue(() => frame.get().unseenDots);
  const cx = useDerivedValue(() => frame.get().cx);
  const cy = useDerivedValue(() => frame.get().cy);
  const radius = useDerivedValue(() => frame.get().radius);
  // On the map screen the globe is cut to its box; in focus it has the whole canvas.
  const clip = useDerivedValue(() => {
    const t = focusT.get();
    return rect(
      home.x * (1 - t),
      home.y * (1 - t),
      home.width + (width - home.width) * t,
      home.height + (height - home.height) * t,
    );
  });
  const pulseWidth = useDerivedValue(() => 2 + pulse.get() * 22);
  const pulseOpacity = useDerivedValue(() => (pulse.get() >= 1 ? 0 : 0.85 * (1 - pulse.get())));
  const glowFill = useDerivedValue(() => glow.get() * 0.3);
  // The picked continent stands out less and less as a country takes the screen.
  const litShow = useDerivedValue(() => dim.get() * (1 - focusT.get()));
  const dimCover = useDerivedValue(() => litShow.get() * DIM_COVER);

  /** Whether a touch is on the part of the canvas the globe has to itself. */
  const reaches = (x: number, y: number) => {
    'worklet';
    const box = focusT.get() > 0.5 ? focus : home;
    return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
  };

  const pick = useCallback(
    (x: number, y: number) => {
      const spot = placeGlobe(home, focus, focusT.get());
      const size = spot.radius * zoom.get();
      const point = pointUnder((x - spot.cx) / size, (spot.cy - y) / size, lon.get(), lat.get());
      if (!point) {
        onTap(null);
        return;
      }
      const index = countryAt(high, point, TOUCH_SLACK / size);
      const under = index >= 0 ? high.ids[index]! : null;
      // The tiny countries have a dot once the globe is near enough: a touch by it means them.
      const tiny =
        size >= HIGH_DETAIL_RADIUS
          ? nearestTiny(places, point, under, TINY_BELOW / size, TINY_SLACK / size)
          : null;
      onTap(tiny ?? under);
    },
    [home, focus, focusT, zoom, lon, lat, high, places, onTap],
  );

  const held = useSharedValue(false);
  const pan = usePanGesture({
    enabled: interactive,
    maxPointers: 1,
    onBegin: (event) => {
      held.set(reaches(event.x, event.y));
      if (held.get()) {
        cancelAnimation(lon);
        cancelAnimation(lat);
      }
    },
    onUpdate: (event) => {
      if (!held.get()) return;
      const perRadian = placeGlobe(home, focus, focusT.get()).radius * zoom.get();
      lon.set(lon.get() - event.changeX / perRadian);
      lat.set(Math.max(-MAX_LAT, Math.min(MAX_LAT, lat.get() + event.changeY / perRadian)));
    },
    onDeactivate: (event) => {
      if (!held.get()) return;
      // Let go while moving: the globe keeps turning and slows down.
      const perRadian = placeGlobe(home, focus, focusT.get()).radius * zoom.get();
      lon.set(withDecay({ velocity: -event.velocityX / perRadian, deceleration: 0.996 }));
      lat.set(
        withDecay({
          velocity: event.velocityY / perRadian,
          deceleration: 0.996,
          clamp: [-MAX_LAT, MAX_LAT],
        }),
      );
    },
  });
  const pinch = usePinchGesture({
    enabled: interactive,
    onUpdate: (event) => {
      zoom.set(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom.get() * event.scaleChange)));
    },
  });
  const doubleTap = useTapGesture({
    enabled: interactive,
    numberOfTaps: 2,
    maxDelay: 220,
    maxDistance: DOUBLE_TAP_SPREAD,
    onActivate: (event) => {
      if (!reaches(event.x, event.y)) return;
      zoom.set(
        withTiming(zoom.get() > MIN_ZOOM * 1.2 ? MIN_ZOOM : DOUBLE_TAP_ZOOM, { duration: 350 }),
      );
    },
  });
  const tap = useTapGesture({
    enabled: interactive,
    // Without a limit, a quick drag would end as a tap on whatever is under the finger.
    maxDistance: TAP_SLIDE,
    onActivate: (event) => {
      if (reaches(event.x, event.y)) scheduleOnRN(pick, event.x, event.y);
    },
  });
  const taps = useExclusiveGestures(doubleTap, tap);
  const gesture = useSimultaneousGestures(pan, pinch, taps);

  const border = { color: colors.background, style: 'stroke', strokeWidth: 0.6 } as const;
  return (
    <GestureDetector gesture={gesture}>
      <Canvas testID="globe" style={{ position: 'absolute', left: 0, top: 0, width, height }}>
        <Group clip={clip}>
          <Circle cx={cx} cy={cy} r={radius} color={colors.sphere} />
          <Path path={landPath} color={colors.land} />
          <Path path={landPath} {...border} />
          <Path path={litPath} color={colors.landPicked} opacity={litShow} />
          <Path path={litPath} {...border} opacity={litShow} />
          <Path path={unseenDotsPath} color={colors.dot} />
          <Path path={seenPath} color={colors.seen} />
          <Path path={seenPath} {...border} />
          <Path path={nextPath} color={colors.picked} />
          <Path path={dimmedDotsPath} color={colors.seen} />
          <Path path={dimPath} color={colors.sphere} opacity={dimCover} />
          <Path path={seenDotsPath} color={colors.seen} />
          <Path path={nextDotPath} color={colors.picked} />
          <Path path={glowPath} color={colors.picked} opacity={glowFill} />
          <Path
            path={glowPath}
            color={colors.picked}
            style="stroke"
            strokeWidth={2.5}
            strokeJoin="round"
            opacity={glow}
          />
          <Path path={focusPath} color={colors.picked} opacity={focusFill} />
          <Path
            path={focusPath}
            color={colors.picked}
            style="stroke"
            strokeWidth={1.5}
            strokeJoin="round"
            opacity={focusStroke}
          />
          <Path
            path={focusPath}
            color={colors.seen}
            style="stroke"
            strokeWidth={pulseWidth}
            strokeJoin="round"
            opacity={pulseOpacity}
          />
          <Circle cx={cx} cy={cy} r={radius} color={colors.rim} style="stroke" strokeWidth={1.5} />
        </Group>
        {statusBar > 0 ? (
          <Area x={0} y={0} width={width} height={statusBar + SHADE_FADE}>
            <LinearGradient
              start={vec(0, 0)}
              end={vec(0, statusBar + SHADE_FADE)}
              colors={SHADE}
              positions={[0, statusBar / (statusBar + SHADE_FADE), 1]}
            />
          </Area>
        ) : null}
      </Canvas>
    </GestureDetector>
  );
}
