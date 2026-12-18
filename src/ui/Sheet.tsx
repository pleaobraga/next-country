import { useEffect, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, durations, radius, spacing } from '@/theme/tokens';

type Props = { children: ReactNode; testID?: string };

/** How far below its place the panel starts: more than any panel is tall. */
const START = 480;

/**
 * A panel that comes up from the bottom of the screen with a spring and leaves the same way.
 * It keeps clear of the Android navigation buttons.
 */
export function Sheet({ children, testID }: Props) {
  const { bottom } = useSafeAreaInsets();
  // Moved by hand, not by a layout animation: the screen grows while the panel comes up (the
  // tab bar leaves), and a layout animation would keep aiming at where the bottom used to be.
  const offset = useSharedValue(START);
  useEffect(() => {
    offset.set(withSpring(0, { damping: 22, stiffness: 190 }));
  }, [offset]);
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));

  return (
    <Animated.View
      testID={testID}
      exiting={SlideOutDown.duration(durations.sheet / 2)}
      style={[styles.sheet, { paddingBottom: spacing.xl + bottom }, rise]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderTopWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
});
