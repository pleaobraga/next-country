import { CalendarDays, Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatarDataCurta } from '@/domain/formatos';
import type { Pais } from '@/domain/paises';
import { colors, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';

export const PAIS_ROW_HEIGHT = 54;

type Props = {
  pais: Pais;
  vistoEm: number | undefined;
  onPress: (pais: Pais) => void;
};

/** A country in a list: a check when it was seen, its name, and a calendar with the day. */
export function PaisRow({ pais, vistoEm, onPress }: Props) {
  const visto = vistoEm !== undefined;
  const nota = visto ? `visto em ${formatarDataCurta(vistoEm)}` : pais.soberano ? '' : 'território';
  return (
    <Pressable
      role="button"
      accessibilityLabel={`${pais.nome}${nota ? `, ${nota}` : ''}`}
      onPress={() => onPress(pais)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      testID={`pais-${pais.id}`}
    >
      {visto ? (
        <View style={[styles.mark, styles.seen]}>
          <Check size={14} color={colors.onAccent} strokeWidth={3.2} />
        </View>
      ) : (
        <View style={[styles.mark, styles.unseen]} />
      )}
      <AppText variant="bodyStrong" numberOfLines={1} style={styles.name}>
        {pais.nome}
      </AppText>
      {visto ? (
        <View style={styles.when}>
          <CalendarDays size={15} color={colors.textMuted} />
          <AppText variant="body" color={colors.textMuted} style={styles.note}>
            {formatarDataCurta(vistoEm)}
          </AppText>
        </View>
      ) : nota ? (
        <AppText variant="body" color={colors.textMuted} style={styles.note}>
          {nota}
        </AppText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    height: PAIS_ROW_HEIGHT,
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
  when: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  note: { fontSize: 14, lineHeight: 18, fontVariant: ['tabular-nums'] },
});
