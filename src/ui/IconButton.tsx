import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/theme/tokens';

import { MIN_TOUCH } from './layout';
import type { MenuButtonState } from './MenuButton';

type Props = {
  /** What a screen reader says: the button has no text. */
  label: string;
  onPress: () => void;
  children: ReactNode;
  /** Drawn on a filled circle, for a button that floats over the globe. */
  filled?: boolean;
  /** For a filled button that opens a menu: `active` with a choice on, `open` with the menu showing. */
  state?: MenuButtonState;
  testID?: string;
};

/** A round button with only an icon. It looks 44 wide and takes touches on 48. */
export function IconButton({ label, onPress, children, filled, state, testID }: Props) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      accessibilityState={
        state ? { selected: state === 'active', expanded: state === 'open' } : undefined
      }
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
    >
      <View style={[styles.circle, filled && styles.filled, state && styles[state]]}>
        {children}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  touch: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  circle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  idle: {},
  active: { backgroundColor: colors.badge, borderColor: colors.accent },
  open: { backgroundColor: colors.line, borderColor: colors.lineStrong },
  pressed: { opacity: 0.7 },
});
