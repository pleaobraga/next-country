import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors, radius, spacing } from '@/theme/tokens';

import { AppText } from './AppText';

type Props = {
  label: string;
  onPress: () => void;
  /** "primary" is the amber button; "outline" is the quieter second choice. */
  variant?: 'primary' | 'outline';
  /** Drawn before the label, in the label's colour. */
  icon?: (color: string) => ReactNode;
  disabled?: boolean;
  testID?: string;
};

export function Button({ label, onPress, variant = 'primary', icon, disabled, testID }: Props) {
  const primary = variant === 'primary';
  const color = primary ? colors.onAccent : colors.text;
  return (
    <Pressable
      role="button"
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.outline,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {icon?.(color)}
      <AppText variant="button" color={color} style={primary ? undefined : styles.outlineLabel}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    // Room around a label that large text broke in two lines.
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primary: { minHeight: 56, backgroundColor: colors.accent },
  outline: { minHeight: 52, borderWidth: 2, borderColor: colors.lineStrong },
  outlineLabel: { fontSize: 17 },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.4 },
});
