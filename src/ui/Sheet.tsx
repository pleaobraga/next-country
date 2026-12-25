import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, durations, radius, spacing } from '@/theme/tokens';

type Props = {
  children: ReactNode;
  /** Shown over the panel, on the globe: a notice. It comes and goes without moving the panel. */
  above?: ReactNode;
  testID?: string;
};

/** How far below its place the panel starts: more than any panel is tall. */
const START = 480;
/** How far the panel goes on under the screen's edge, so its bounce never shows a gap there. */
const UNDER = 24;

/**
 * A panel that comes up from the bottom of the screen with a spring and leaves the same way.
 * It keeps clear of the Android navigation buttons.
 */
export function Sheet({ children, above, testID }: Props) {
  const { bottom } = useSafeAreaInsets();
  const offset = useSharedValue(START);
  useEffect(() => {
    offset.set(withSpring(0, { mass: 1, damping: 22, stiffness: 190 }));
  }, [offset]);
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));

  return (
    <Animated.View
      testID={testID}
      exiting={SlideOutDown.duration(durations.sheet / 2)}
      style={[styles.place, rise]}
      pointerEvents="box-none"
    >
      {above ? <View style={styles.above}>{above}</View> : null}
      <View style={[styles.sheet, { paddingBottom: spacing.xl + bottom + UNDER }]}>{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, bottom: -UNDER },
  above: { paddingHorizontal: spacing.xl, paddingBottom: spacing.md },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderTopWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
});
