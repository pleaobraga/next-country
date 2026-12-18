import { useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';

import { getWorlds } from '@/data/world';
import {
  DOUBLE_TAP_ZOOM,
  Globe,
  MIN_ZOOM,
  useGlobeControls,
  type GlobeStats,
} from '@/features/globo/Globe';
import { colors, durations, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';

import { SmoothnessPanel } from './SmoothnessPanel';

/**
 * Countries painted as seen while the app cannot mark any yet: the ones used on the approved
 * screens. They leave when marking a country arrives.
 */
const SAMPLE_SEEN: ReadonlySet<string> = new Set(
  'PRT ESP FRA ITA DEU GBR NOR GRC JPN IND CHN THA TUR KOR EGY MAR ZAF USA MEX CAN BRA ARG AUS'.split(
    ' ',
  ),
);

/** Two full turns, fast at first and slowing to a stop, as the draw will do. */
const SPIN_TURNS = 2;

/** The Mapa tab. For now it holds the globe and the test of how smoothly it moves. */
export function MapaScreen() {
  const worlds = useMemo(() => getWorlds(), []);
  const controls = useGlobeControls();
  const points = useSharedValue(0);
  const buildMs = useSharedValue(0);
  const highDetail = useSharedValue(false);
  const stats: GlobeStats = useMemo(
    () => ({ points, buildMs, highDetail }),
    [points, buildMs, highDetail],
  );
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);

  const measure = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setBox((current) =>
      current && current.width === width && current.height === height ? current : { width, height },
    );
  };

  const spin = () => {
    controls.lon.set(
      withTiming(controls.lon.get() + SPIN_TURNS * 2 * Math.PI, {
        duration: durations.spin,
        easing: Easing.out(Easing.poly(4)),
      }),
    );
  };

  const toggleZoom = () => {
    controls.zoom.set(
      withTiming(controls.zoom.get() > MIN_ZOOM ? MIN_ZOOM : DOUBLE_TAP_ZOOM, { duration: 350 }),
    );
  };

  return (
    <Screen testID="mapa-screen">
      <View style={styles.header}>
        <AppText variant="title" style={styles.brand}>
          NEXT COUNTRY
        </AppText>
      </View>
      <View style={styles.globe} onLayout={measure} testID="globe-box">
        {box ? (
          <Globe
            low={worlds.low}
            high={worlds.high}
            seen={SAMPLE_SEEN}
            width={box.width}
            height={box.height}
            controls={controls}
            stats={stats}
          />
        ) : null}
      </View>
      <View style={styles.foot}>
        <AppText variant="caption" color={colors.textMuted} style={styles.hint}>
          Arraste para girar · dois toques para aproximar
        </AppText>
        <SmoothnessPanel stats={stats} />
        <View style={styles.buttons}>
          <View style={styles.button}>
            <Button label="Girar" onPress={spin} testID="spin-button" />
          </View>
          <View style={styles.button}>
            <Button label="Aproximar" onPress={toggleZoom} variant="outline" testID="zoom-button" />
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg },
  brand: { fontSize: 22, lineHeight: 26, letterSpacing: 2 },
  globe: { flex: 1 },
  foot: { paddingHorizontal: spacing.xl, paddingBottom: spacing.md, gap: spacing.md },
  hint: { textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: spacing.md },
  button: { flex: 1 },
});
