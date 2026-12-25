import { CalendarDays, Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatarDataCurta } from '@/domain/formatos';
import type { Pais } from '@/domain/paises';
import { colors, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { MIN_TOUCH } from '@/ui/layout';

/** How tall every row is: as on the approved screens, and taller when Android's text is larger. */
export function paisRowHeight(fontScale: number): number {
  return Math.max(54, Math.ceil(42 * fontScale) + 6);
}

type Props = {
  pais: Pais;
  vistoEm: number | undefined;
  /** Why a search found it, when its name does not say so. */
  nota: string | null;
  height: number;
  onPress: (pais: Pais) => void;
  /** Marks it, or unmarks it. */
  onTrocar: (pais: Pais) => void;
};

/**
 * A country in a list: a circle that marks it, checked when it was seen, its name, and a calendar
 * with the day. Touching anything but the circle opens the country. A territory says so, since it
 * is not in the count.
 */
export function PaisRow({ pais, vistoEm, nota, height, onPress, onTrocar }: Props) {
  const visto = vistoEm !== undefined;
  const territorio = pais.soberano ? null : 'território';
  const juntar = (partes: (string | null)[], entre: string) =>
    partes.filter((parte) => parte !== null).join(entre);
  const embaixo = juntar([visto ? territorio : null, nota], ' · ');
  return (
    <View style={[styles.row, { height }]} testID={`linha-${pais.id}`}>
      <Pressable
        role="button"
        accessibilityLabel={`${visto ? 'Tirar dos vistos' : 'Marcar como visto'}: ${pais.nome}`}
        onPress={() => onTrocar(pais)}
        style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
        testID={`trocar-${pais.id}`}
      >
        {visto ? (
          <View style={[styles.mark, styles.seen]}>
            <Check size={14} color={colors.onAccent} strokeWidth={3.2} />
          </View>
        ) : (
          <View style={[styles.mark, styles.unseen]} />
        )}
      </Pressable>
      <Pressable
        role="button"
        accessibilityLabel={juntar(
          [pais.nome, nota, territorio, visto ? `visto em ${formatarDataCurta(vistoEm)}` : null],
          ', ',
        )}
        onPress={() => onPress(pais)}
        style={({ pressed }) => [styles.open, pressed && styles.pressed]}
        testID={`pais-${pais.id}`}
      >
        <View style={styles.name}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {pais.nome}
          </AppText>
          {embaixo === '' ? null : (
            <AppText
              variant="caption"
              color={colors.textMuted}
              numberOfLines={1}
              style={styles.under}
            >
              {embaixo}
            </AppText>
          )}
        </View>
        {visto ? (
          <View style={styles.when}>
            <CalendarDays size={15} color={colors.textMuted} />
            <AppText variant="body" color={colors.textMuted} style={styles.note}>
              {formatarDataCurta(vistoEm)}
            </AppText>
          </View>
        ) : territorio ? (
          <AppText variant="body" color={colors.textMuted} style={styles.note}>
            {territorio}
          </AppText>
        ) : null}
      </Pressable>
      <View style={styles.line} />
    </View>
  );
}

/** The circle, and the room of its touch area around it. */
const CIRCLE = 24;
const AROUND = (MIN_TOUCH - CIRCLE) / 2;

const styles = StyleSheet.create({
  // The circle lines up with the texts of the screen, and its touch area goes past them.
  row: { paddingLeft: spacing.xl - AROUND, paddingRight: spacing.xl, flexDirection: 'row' },
  touch: { width: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  open: { flex: 1, paddingLeft: 2, flexDirection: 'row', alignItems: 'center', gap: 14 },
  line: {
    position: 'absolute',
    left: spacing.xl,
    right: spacing.xl,
    bottom: 0,
    height: 1,
    backgroundColor: colors.rowLine,
  },
  pressed: { opacity: 0.6 },
  mark: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seen: { backgroundColor: colors.accent },
  unseen: { borderWidth: 2, borderColor: colors.ring },
  name: { flex: 1 },
  under: { lineHeight: 16 },
  when: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  note: { fontSize: 14, lineHeight: 18, fontVariant: ['tabular-nums'] },
});
