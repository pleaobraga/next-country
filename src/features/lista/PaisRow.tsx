import { CalendarDays, Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatarDataCurta } from '@/domain/formatos';
import type { Pais } from '@/domain/paises';
import { colors, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';

/** How tall every row is: as on the approved screens, and taller when Android's text is larger. */
export function paisRowHeight(fontScale: number): number {
  return Math.max(54, Math.ceil(42 * fontScale) + 6);
}

type Props = {
  pais: Pais;
  vistoEm: number | undefined;
  height: number;
  onPress: (pais: Pais) => void;
};

/**
 * A country in a list: a check when it was seen, its name, and a calendar with the day. A
 * territory says so, since it is not in the count.
 */
export function PaisRow({ pais, vistoEm, height, onPress }: Props) {
  const visto = vistoEm !== undefined;
  const notas = [
    pais.nome,
    pais.soberano ? null : 'território',
    visto ? `visto em ${formatarDataCurta(vistoEm)}` : null,
  ];
  return (
    <Pressable
      role="button"
      accessibilityLabel={notas.filter((nota) => nota !== null).join(', ')}
      onPress={() => onPress(pais)}
      style={({ pressed }) => [styles.row, { height }, pressed && styles.pressed]}
      testID={`pais-${pais.id}`}
    >
      {visto ? (
        <View style={[styles.mark, styles.seen]}>
          <Check size={14} color={colors.onAccent} strokeWidth={3.2} />
        </View>
      ) : (
        <View style={[styles.mark, styles.unseen]} />
      )}
      <View style={styles.name}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {pais.nome}
        </AppText>
        {visto && !pais.soberano ? (
          <AppText variant="caption" color={colors.textMuted} style={styles.under}>
            território
          </AppText>
        ) : null}
      </View>
      {visto ? (
        <View style={styles.when}>
          <CalendarDays size={15} color={colors.textMuted} />
          <AppText variant="body" color={colors.textMuted} style={styles.note}>
            {formatarDataCurta(vistoEm)}
          </AppText>
        </View>
      ) : pais.soberano ? null : (
        <AppText variant="body" color={colors.textMuted} style={styles.note}>
          território
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    marginHorizontal: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.rowLine,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  pressed: { opacity: 0.6 },
  mark: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  seen: { backgroundColor: colors.accent },
  unseen: { borderWidth: 2, borderColor: colors.ring },
  name: { flex: 1 },
  under: { lineHeight: 16 },
  when: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  note: { fontSize: 14, lineHeight: 18, fontVariant: ['tabular-nums'] },
});
