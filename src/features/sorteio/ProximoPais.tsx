import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import type { Pais } from '@/domain/paises';
import { colors, fontFamilies, radius, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { BigName } from '@/ui/BigName';
import { MIN_TOUCH } from '@/ui/layout';

type Props = {
  pais: Pais;
  onAbrir: () => void;
  onMarcar: () => void;
};

/** The room of the flag, and what is around the name besides it. */
const FLAG = 42;
const LEFT = 14;

/** The country drawn and still to be watched: touching it opens its result, the check marks it. */
export function ProximoPais({ pais, onAbrir, onMarcar }: Props) {
  const { width } = useSafeAreaFrame();
  const room = width - 2 * spacing.xl - 2 - LEFT - FLAG - spacing.md - MIN_TOUCH - spacing.sm;
  return (
    <View style={styles.strip} testID="proximo-pais">
      <Pressable
        role="button"
        accessibilityLabel={`Abrir ${pais.nome}, seu próximo país`}
        onPress={onAbrir}
        style={({ pressed }) => [styles.open, pressed && styles.pressed]}
        testID="proximo-abrir"
      >
        <AppText variant="display" allowFontScaling={false} style={styles.flag}>
          {pais.bandeira}
        </AppText>
        <View style={styles.texts}>
          <AppText variant="caption" color={colors.textMuted} style={styles.overline}>
            SEU PRÓXIMO PAÍS
          </AppText>
          <BigName width={room} size={26} testID="proximo-nome">
            {pais.nome}
          </BigName>
        </View>
      </Pressable>
      <Pressable
        role="button"
        accessibilityLabel={`Marcar ${pais.nome} como visto`}
        onPress={onMarcar}
        style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
        testID="proximo-marcar"
      >
        <View style={styles.check}>
          <Check size={20} color={colors.accent} strokeWidth={2.6} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    minHeight: 68,
    paddingRight: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
  },
  open: {
    flex: 1,
    alignSelf: 'stretch',
    paddingLeft: LEFT,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  flag: { width: FLAG, fontSize: 32, lineHeight: 40 },
  texts: { flex: 1, gap: 1 },
  overline: { fontFamily: fontFamilies.semiBold, fontSize: 12, lineHeight: 16, letterSpacing: 1 },
  touch: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  check: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
});
