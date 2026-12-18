import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/theme/tokens';

import { MIN_TOUCH } from './layout';

type Props = {
  /** What a screen reader says: the button has no text. */
  label: string;
  onPress: () => void;
  children: ReactNode;
  /** Drawn on a filled circle, for a button that floats over the globe. */
  filled?: boolean;
  testID?: string;
};

/** A round button with only an icon. It looks 44 wide and takes touches on 48. */
export function IconButton({ label, onPress, children, filled, testID }: Props) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
    >
      <View style={[styles.circle, filled && styles.filled]}>{children}</View>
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
  pressed: { opacity: 0.7 },
});
