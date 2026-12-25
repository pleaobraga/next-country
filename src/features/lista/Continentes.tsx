import { StyleSheet, View, useWindowDimensions } from 'react-native';

import type { Progresso } from '@/domain/progresso';
import { colors, fontFamilies, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { ProgressBar } from '@/ui/ProgressBar';

import { ContinenteIcon } from './ContinenteIcon';

/** With text larger than this the bar goes under the name: they no longer fit on one line. */
const ONE_LINE_UP_TO = 1.15;
/** The width of the names and of the counts at the usual text size: the bars line up. */
const NAME_WIDTH = 166;
const COUNT_WIDTH = 52;

/** One line per continent: its silhouette, its name, a bar and "3 de 54". */
export function Continentes({ progresso }: { progresso: Progresso }) {
  const { fontScale } = useWindowDimensions();
  const oneLine = fontScale <= ONE_LINE_UP_TO;
  return (
    <View style={styles.list} pointerEvents="none">
      <AppText variant="overline" color={colors.textMuted}>
        POR CONTINENTE
      </AppText>
      {progresso.porContinente.map((item) => {
        const bar = <ProgressBar share={item.total === 0 ? 0 : item.vistos / item.total} />;
        return (
          <View key={item.id} style={styles.item} testID={`continente-${item.id}`}>
            <View style={styles.row}>
              <ContinenteIcon id={item.id} color={colors.textMuted} />
              <AppText
                variant="body"
                style={[styles.name, oneLine ? { width: NAME_WIDTH * fontScale } : styles.nameWide]}
              >
                {item.nome}
              </AppText>
              {oneLine ? bar : null}
              <AppText
                variant="body"
                color={colors.textMuted}
                style={[styles.count, oneLine && { width: COUNT_WIDTH * fontScale }]}
              >
                {item.vistos} de {item.total}
              </AppText>
            </View>
            {oneLine ? null : bar}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: spacing.xl, gap: 6 },
  item: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 24 },
  nameWide: { flex: 1 },
  name: { fontFamily: fontFamilies.medium, fontSize: 14, lineHeight: 20 },
  count: {
    textAlign: 'right',
    fontSize: 14,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
});
