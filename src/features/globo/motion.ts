import {
  Easing,
  ReduceMotion,
  cancelAnimation,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Pais } from '@/domain/paises';
import { durations } from '@/theme/tokens';

import { EVERY_ONE_LIT, MAX_ZOOM, type GlobeValues } from './Globe';

const RAD = Math.PI / 180;
const TURN = 2 * Math.PI;
/** Full turns the globe makes before it stops on the country that was drawn. */
const SPIN_TURNS = 2;
const MAX_LAT = 80 * RAD;

/*
 * Movement follows the Android "remove animations" setting on its own: Reanimated jumps to the
 * end of every animation below when it is on. Fades are the exception, marked `ReduceMotion.Never`,
 * so the screen still changes softly.
 */
const fade = { duration: durations.fade, reduceMotion: ReduceMotion.Never };

/** The zoom at which a country fills a good part of the globe's box. */
export function zoomFor(pais: Pais): number {
  return Math.max(1.3, Math.min(MAX_ZOOM - 3, 0.5 / Math.sin(pais.raio * RAD)));
}

const latOf = (place: { lat: number }) => Math.max(-MAX_LAT, Math.min(MAX_LAT, place.lat * RAD));

/**
 * How far to turn, in radians, from the longitude the globe is at to `target`, going the shorter
 * way round. `current` may have whole turns in it (the draw leaves them): they are kept.
 */
export function shorterTurn(current: number, target: number): number {
  let turn = (target - current) % TURN;
  if (turn > Math.PI) turn -= TURN;
  if (turn < -Math.PI) turn += TURN;
  return turn;
}

/** Turns the globe to a country by the shorter way and zooms in on it. */
export function flyTo(values: GlobeValues, pais: Pais, duration: number = durations.fly): void {
  const current = values.lon.get();
  const config = { duration, easing: Easing.inOut(Easing.cubic) };
  values.lon.set(withTiming(current + shorterTurn(current, pais.lon * RAD), config));
  values.lat.set(withTiming(latOf(pais), config));
  values.zoom.set(withTiming(zoomFor(pais), config));
}

/** Turns the whole globe, by the shorter way, until a place (in degrees) faces the viewer. */
export function turnTo(values: GlobeValues, place: { lon: number; lat: number }): void {
  const current = values.lon.get();
  const config = { duration: durations.fly, easing: Easing.inOut(Easing.cubic) };
  values.lon.set(withTiming(current + shorterTurn(current, place.lon * RAD), config));
  values.lat.set(withTiming(latOf(place), config));
  values.zoom.set(withTiming(1, config));
}

/** Dims the countries outside the picked continent, or brings them back. */
export function setDim(values: GlobeValues, on: boolean): void {
  values.dim.set(withTiming(on ? 1 : 0, { ...fade, duration: 350 }));
}

/**
 * The draw: the globe spins fast, slows down and stops with the country facing the viewer, then
 * closes in on it. `onStop` is called when it stops.
 */
export function spinTo(values: GlobeValues, pais: Pais, onStop: () => void): void {
  const current = values.lon.get();
  const ahead = (((pais.lon * RAD - current) % TURN) + TURN) % TURN;
  const spin = { duration: durations.spin, easing: Easing.out(Easing.poly(4)) };
  values.zoom.set(
    withSequence(
      withTiming(1.05, { duration: 400 }),
      withDelay(
        durations.spin - 400,
        withTiming(zoomFor(pais), { duration: 700, easing: Easing.inOut(Easing.cubic) }),
      ),
    ),
  );
  values.lat.set(withTiming(latOf(pais), spin));
  values.lon.set(
    withTiming(current + ahead + SPIN_TURNS * TURN, spin, (finished) => {
      'worklet';
      if (finished) scheduleOnRN(onStop);
    }),
  );
}

/** Moves the globe between its place on the map screen (0) and the whole screen (1). */
export function setFocus(values: GlobeValues, focused: boolean): void {
  values.focusT.set(
    withTiming(focused ? 1 : 0, { duration: durations.focus, easing: Easing.inOut(Easing.cubic) }),
  );
}

/** Stops the globe where it is: a draw or a flight that was given up. */
export function hold(values: GlobeValues): void {
  cancelAnimation(values.lon);
  cancelAnimation(values.lat);
}

/** Back to the whole globe in view, keeping the side it is turned to. */
export function zoomOut(values: GlobeValues): void {
  values.zoom.set(withTiming(1, { duration: durations.focus, easing: Easing.inOut(Easing.cubic) }));
}

/** How the country in focus is shown: outlined (picked on the map) or lit in white (drawn). */
export function showFocus(values: GlobeValues, look: 'none' | 'outline' | 'lit'): void {
  values.focusStroke.set(withTiming(look === 'none' ? 0 : 1, fade));
  values.focusFill.set(withTiming(look === 'lit' ? 1 : 0, { ...fade, duration: 350 }));
}

/** The wave that leaves a country when it is marked as seen. */
export function pulse(values: GlobeValues): void {
  values.pulse.set(0);
  values.pulse.set(withTiming(1, { duration: durations.lightUp, easing: Easing.out(Easing.quad) }));
}

/**
 * The opening: the `count` countries seen so far light up one after the other. Then the limit goes
 * away, so a country marked later lights up too.
 */
export function reveal(values: GlobeValues, count: number): void {
  values.reveal.set(0);
  values.reveal.set(
    withSequence(
      // The wait is a step of its own: Reanimated starts a sequence from the wrong value when a
      // `withDelay` comes first in it.
      withTiming(0, { duration: 250 }),
      withTiming(count, { duration: durations.reveal, easing: Easing.linear }),
      withTiming(EVERY_ONE_LIT, { duration: 0 }),
    ),
  );
}

/** The outline of a completed continent shines three times and fades. */
export function shine(values: GlobeValues): void {
  const up = { duration: 450, reduceMotion: ReduceMotion.Never };
  values.glow.set(
    withSequence(
      withTiming(1, up),
      withTiming(0.35, up),
      withTiming(1, up),
      withTiming(0.35, up),
      withTiming(1, up),
      withDelay(900, withTiming(0, { duration: 700, reduceMotion: ReduceMotion.Never })),
    ),
  );
}
