import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { colors, fontFamilies } from '@/theme/tokens';

import { AppText } from './AppText';

type Props = { label: string; value: string };

/** The room a fact needs for its longest word at the usual text size. */
const MIN_WIDTH = 88;

/**
 * A small label over a value: "CAPITAL / Tóquio". Facts share a row that wraps: with larger text
 * fewer of them fit side by side.
 */
export function Fact({ label, value }: Props) {
  const { fontScale } = useWindowDimensions();
  return (
    <View style={[styles.fact, { minWidth: MIN_WIDTH * fontScale }]}>
      <AppText variant="caption" color={colors.textMuted} style={styles.label}>
        {label}
      </AppText>
      <AppText variant="body" style={styles.value}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  fact: { flex: 1, gap: 2 },
  label: { fontFamily: fontFamilies.semiBold, fontSize: 12, lineHeight: 16, letterSpacing: 1 },
  value: { fontFamily: fontFamilies.medium, fontSize: 15, lineHeight: 20 },
});
