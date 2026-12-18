import { StyleSheet, View } from 'react-native';

import { colors, fontFamilies } from '@/theme/tokens';

import { AppText } from './AppText';

type Props = { label: string; value: string };

/** A small label over a value: "CAPITAL / Tóquio". */
export function Fact({ label, value }: Props) {
  return (
    <View style={styles.fact}>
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
