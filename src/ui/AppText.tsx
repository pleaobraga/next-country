import type { ReactNode } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';

import { colors, typography, type TypographyVariant } from '@/theme/tokens';

export type AppTextProps = {
  variant: TypographyVariant;
  color?: string;
  children: ReactNode;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  /** Shrinks the text until it fits in `numberOfLines`. */
  adjustsFontSizeToFit?: boolean;
  testID?: string;
  /** What a screen reader says in place of the text. */
  accessibilityLabel?: string;
};

/** Text in one of the app's type styles; the colour defaults to the main text colour. */
export function AppText({
  variant,
  color,
  children,
  style,
  numberOfLines,
  adjustsFontSizeToFit,
  testID,
  accessibilityLabel,
}: AppTextProps) {
  return (
    <Text
      style={[typography[variant], { color: color ?? colors.text }, style]}
      numberOfLines={numberOfLines}
      adjustsFontSizeToFit={adjustsFontSizeToFit}
      testID={testID}
      accessibilityLabel={accessibilityLabel}
    >
      {children}
    </Text>
  );
}
