import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors, radius } from '@/theme/tokens';

import { MIN_TOUCH } from './layout';

/** `active`: a choice other than the usual one is on. `open`: its menu is showing. */
export type MenuButtonState = 'idle' | 'active' | 'open';

type Props = {
  /** What a screen reader says: the button has no text. */
  label: string;
  state: MenuButtonState;
  onPress: () => void;
  /** The icon, given the colour that goes with the state. */
  children: (color: string) => ReactNode;
  testID?: string;
};

const TINT: Record<MenuButtonState, string> = {
  idle: colors.text,
  active: colors.accent,
  open: colors.picked,
};

/** A square button with only an icon, as tall as the search field beside it, that opens a menu. */
export function MenuButton({ label, state, onPress, children, testID }: Props) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded: state === 'open' }}
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[state], pressed && styles.pressed]}
    >
      {children(TINT[state])}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idle: { backgroundColor: colors.surface, borderColor: colors.line },
  active: { backgroundColor: colors.badge, borderColor: colors.accent },
  open: { backgroundColor: colors.line, borderColor: colors.lineStrong },
  pressed: { opacity: 0.7 },
});
