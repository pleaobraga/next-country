import { StyleSheet, View } from 'react-native';

import type { Progresso } from '@/domain/progresso';
import { colors, fontFamilies, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { ProgressBar } from '@/ui/ProgressBar';

import { ContinenteIcon } from './ContinenteIcon';

/** One line per continent: its silhouette, its name, a bar and "3 de 54". */
export function Continentes({ progresso }: { progresso: Progresso }) {
  return (
    <View style={styles.list} pointerEvents="none">
      <AppText variant="overline" color={colors.textMuted}>
        POR CONTINENTE
      </AppText>
      {progresso.porContinente.map((item) => (
        <View key={item.id} style={styles.row} testID={`continente-${item.id}`}>
          <ContinenteIcon id={item.id} color={colors.textMuted} />
          <AppText variant="body" numberOfLines={1} style={styles.name}>
            {item.nome}
          </AppText>
          <ProgressBar share={item.total === 0 ? 0 : item.vistos / item.total} />
          <AppText variant="body" color={colors.textMuted} style={styles.count}>
            {item.vistos} de {item.total}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: spacing.xl, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 24 },
  name: { width: 166, fontFamily: fontFamilies.medium, fontSize: 14, lineHeight: 20 },
  count: {
    width: 52,
    textAlign: 'right',
    fontSize: 14,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
});
