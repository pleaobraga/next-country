import { Check, Pencil, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { formatarDataLonga, formatarIdiomas, formatarPopulacao } from '@/domain/formatos';
import { nomeDoContinente, type Pais } from '@/domain/paises';
import { colors, fontFamilies, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { BigName } from '@/ui/BigName';
import { Button } from '@/ui/Button';
import { Fact } from '@/ui/Fact';
import { IconButton } from '@/ui/IconButton';
import { MIN_TOUCH } from '@/ui/layout';
import { Sheet } from '@/ui/Sheet';

type Props = {
  pais: Pais;
  /** When it was marked as seen, or `undefined` if it was not. */
  vistoEm: number | undefined;
  onMarcar: () => void;
  onDesmarcar: () => void;
  /** Asks for the calendar, to change the day it was seen on. */
  onTrocarData: () => void;
  onFechar: () => void;
  /** The notice of the last mark, over the card. */
  aviso?: ReactNode;
};

/** The room of the flag beside the name. */
const FLAG = 48;

/** The card of a country picked on the globe: what it is, and the button that marks it. */
export function PaisSheet({
  pais,
  vistoEm,
  onMarcar,
  onDesmarcar,
  onTrocarData,
  onFechar,
  aviso,
}: Props) {
  const idiomas = formatarIdiomas(pais.idiomas);
  const { width } = useSafeAreaFrame();
  return (
    <Sheet above={aviso} testID="pais-sheet">
      <View style={styles.handle} />
      <View style={styles.head}>
        <AppText variant="display" allowFontScaling={false} style={styles.flag}>
          {pais.bandeira}
        </AppText>
        <View style={styles.name}>
          <BigName
            width={width - 2 * spacing.xl - FLAG - MIN_TOUCH - 2 * spacing.md}
            size={46}
            testID="pais-nome"
          >
            {pais.nome}
          </BigName>
        </View>
        <IconButton label="Fechar o cartão" onPress={onFechar} testID="pais-fechar">
          <X size={22} color={colors.textMuted} />
        </IconButton>
      </View>

      {vistoEm !== undefined ? (
        <Pressable
          role="button"
          accessibilityLabel={`Visto em ${formatarDataLonga(vistoEm)}. Trocar a data`}
          onPress={onTrocarData}
          style={({ pressed }) => [styles.when, pressed && styles.pressed]}
          testID="pais-data"
        >
          <View style={styles.badge}>
            <Check size={16} color={colors.accent} strokeWidth={2.6} />
            <AppText variant="body" color={colors.accent} style={styles.badgeText}>
              Visto em {formatarDataLonga(vistoEm)}
            </AppText>
            <Pencil size={16} color={colors.accent} />
          </View>
        </Pressable>
      ) : (
        <View style={styles.when}>
          <AppText variant="body" color={colors.textMuted}>
            Você ainda não viu este país.
          </AppText>
        </View>
      )}
      {pais.soberano ? null : (
        <AppText variant="caption" color={colors.textMuted}>
          Território: pode ser marcado, mas não entra na conta dos 195 países.
        </AppText>
      )}

      <View style={styles.facts}>
        <View style={styles.row}>
          <Fact label="CAPITAL" value={pais.capital || '—'} />
          <Fact label="CONTINENTE" value={nomeDoContinente(pais.continente)} />
        </View>
        <View style={styles.row}>
          <Fact
            label={`POPULAÇÃO EM ${pais.populacaoEm}`}
            value={formatarPopulacao(pais.populacao)}
          />
          <Fact label={pais.idiomas.length > 1 ? 'IDIOMAS' : 'IDIOMA'} value={idiomas || '—'} />
        </View>
      </View>

      {vistoEm === undefined ? (
        <Button
          label="Marcar como visto"
          onPress={onMarcar}
          icon={(color) => <Check size={22} color={color} strokeWidth={2.4} />}
          testID="pais-marcar"
        />
      ) : (
        <Button
          label="Desmarcar como visto"
          onPress={onDesmarcar}
          variant="outline"
          testID="pais-desmarcar"
        />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.lineStrong,
    marginTop: -10,
    marginBottom: spacing.md,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xs },
  flag: { width: FLAG, fontSize: 36, lineHeight: 46 },
  name: { flex: 1 },
  // As tall seen or not, so the button under it does not move with a mark.
  when: {
    minHeight: MIN_TOUCH,
    // Large text breaks inside the tag instead of pushing the pencil off the screen.
    maxWidth: '100%',
    alignSelf: 'flex-start',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  pressed: { opacity: 0.6 },
  badge: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 19,
    backgroundColor: colors.badge,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  badgeText: { flexShrink: 1, fontFamily: fontFamilies.semiBold, lineHeight: 20 },
  facts: { gap: 14, marginTop: spacing.xs, marginBottom: spacing.lg },
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md, rowGap: 14 },
});
