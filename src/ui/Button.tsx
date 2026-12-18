import { Pressable, StyleSheet } from 'react-native';

import { colors, radius, spacing } from '@/theme/tokens';

import { AppText } from './AppText';

type Props = {
  label: string;
  onPress: () => void;
  /** "primary" is the amber button; "outline" is the quieter second choice. */
  variant?: 'primary' | 'outline';
  testID?: string;
};

export function Button({ label, onPress, variant = 'primary', testID }: Props) {
  const primary = variant === 'primary';
  return (
    <Pressable
      role="button"
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.outline,
        pressed && styles.pressed,
      ]}
    >
      <AppText variant="button" color={primary ? colors.onAccent : colors.text}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 56,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.accent },
  outline: { borderWidth: 2, borderColor: '#3A5174' },
  pressed: { opacity: 0.8 },
});
