import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/theme/tokens';

type Props = {
  /** From 0 to 1. */
  share: number;
  height?: number;
  testID?: string;
};

/** A thin bar that fills up; it grows smoothly when the share changes. */
export function ProgressBar({ share, height = 4, testID }: Props) {
  const filled = useSharedValue(share);
  useEffect(() => {
    filled.set(withTiming(share, { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [filled, share]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.min(1, filled.get()) * 100}%` }));
  const rounded = { height, borderRadius: height / 2 };
  return (
    <View
      testID={testID}
      role="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(share * 100) }}
      style={[styles.track, rounded]}
    >
      <Animated.View style={[styles.fill, rounded, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexGrow: 1, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { backgroundColor: colors.accent },
});
