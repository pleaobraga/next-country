import { Canvas, Circle, FillType, Path, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import {
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { colors } from '@/theme/tokens';

import { traceCountries } from './traceCountries';
import { splitCountries, type World } from './world';

/** Where the globe is turned to and how close it is, driven by the fingers and by animations. */
export type GlobeControls = {
  /** Longitude and latitude, in radians, of the place facing the viewer. */
  lon: SharedValue<number>;
  lat: SharedValue<number>;
  /** 1 shows the whole globe. */
  zoom: SharedValue<number>;
};

/** What the last frame cost, for the smoothness test. */
export type GlobeStats = {
  /** Points written to the paths. */
  points: SharedValue<number>;
  /** Time spent building the paths, in ms. */
  buildMs: SharedValue<number>;
  /** Whether the detailed outlines were used. */
  highDetail: SharedValue<boolean>;
};

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 8;
/** Where a double tap zooms to; a second one goes back to the whole globe. */
export const DOUBLE_TAP_ZOOM = 3;
/** From this zoom on the detailed outlines are drawn. */
export const HIGH_DETAIL_ZOOM = 2.2;
/** The globe cannot be tipped all the way to a pole. */
const MAX_LAT = (80 * Math.PI) / 180;
/** The sphere's radius at zoom 1, as a share of the smaller side of its box. */
const RADIUS_SHARE = 0.47;

/** Starts facing the Atlantic, as on the approved screen. */
export function useGlobeControls(): GlobeControls {
  const lon = useSharedValue((-18 * Math.PI) / 180);
  const lat = useSharedValue((18 * Math.PI) / 180);
  const zoom = useSharedValue(1);
  return useMemo(() => ({ lon, lat, zoom }), [lon, lat, zoom]);
}

type Props = {
  /** Outlines for the whole globe in view, and for when it is zoomed in. */
  low: World;
  high: World;
  /** Ids of the countries drawn in the "seen" colour. */
  seen: ReadonlySet<string>;
  width: number;
  height: number;
  controls: GlobeControls;
  stats?: GlobeStats;
};

/**
 * The globe: drag to turn it, pinch or double tap to zoom. Every frame it moves, the outlines of the countries
 * facing the viewer are projected again on the UI thread and handed to Skia as two paths, one per
 * colour.
 */
export function Globe({ low, high, seen, width, height, controls, stats }: Props) {
  const { lon, lat, zoom } = controls;
  const cx = width / 2;
  const cy = height / 2;
  const baseRadius = Math.min(width, height) * RADIUS_SHARE;

  const lists = useMemo(
    () => ({ low: splitCountries(low, seen), high: splitCountries(high, seen) }),
    [low, high, seen],
  );

  const frame = useDerivedValue(() => {
    const started = performance.now();
    const scale = zoom.get();
    const detailed = scale >= HIGH_DETAIL_ZOOM;
    const world = detailed ? high : low;
    const list = detailed ? lists.high : lists.low;
    const view = {
      lon: lon.get(),
      lat: lat.get(),
      cx,
      cy,
      radius: baseRadius * scale,
      width,
      height,
    };
    const landBuilder = Skia.PathBuilder.Make();
    landBuilder.setFillType(FillType.EvenOdd);
    const seenBuilder = Skia.PathBuilder.Make();
    seenBuilder.setFillType(FillType.EvenOdd);
    const points =
      traceCountries(landBuilder, world, list.outside, view) +
      traceCountries(seenBuilder, world, list.inside, view);
    const paths = { land: landBuilder.detach(), seen: seenBuilder.detach() };
    if (stats) {
      stats.points.set(points);
      stats.buildMs.set(performance.now() - started);
      stats.highDetail.set(detailed);
    }
    return paths;
  });
  const landPath = useDerivedValue(() => frame.get().land);
  const seenPath = useDerivedValue(() => frame.get().seen);
  const radius = useDerivedValue(() => baseRadius * zoom.get());

  const pan = usePanGesture({
    maxPointers: 1,
    onUpdate: (event) => {
      const perRadian = baseRadius * zoom.get();
      lon.set(lon.get() - event.changeX / perRadian);
      lat.set(Math.max(-MAX_LAT, Math.min(MAX_LAT, lat.get() + event.changeY / perRadian)));
    },
  });
  const pinch = usePinchGesture({
    onUpdate: (event) => {
      zoom.set(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom.get() * event.scaleChange)));
    },
  });
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      zoom.set(withTiming(zoom.get() > MIN_ZOOM ? MIN_ZOOM : DOUBLE_TAP_ZOOM, { duration: 350 }));
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch, doubleTap);

  return (
    <GestureDetector gesture={gesture}>
      <Canvas testID="globe" style={{ width, height }}>
        <Circle cx={cx} cy={cy} r={radius} color={colors.sphere} />
        <Path path={landPath} color={colors.land} />
        <Path path={landPath} color={colors.background} style="stroke" strokeWidth={0.6} />
        <Path path={seenPath} color={colors.seen} />
        <Path path={seenPath} color={colors.background} style="stroke" strokeWidth={0.6} />
        <Circle cx={cx} cy={cy} r={radius} color={colors.rim} style="stroke" strokeWidth={1.5} />
      </Canvas>
    </GestureDetector>
  );
}
