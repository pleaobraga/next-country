import { Check, X } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { formatarDataLonga, formatarIdiomas, formatarPopulacao } from '@/domain/formatos';
import { nomeDoContinente, type Pais } from '@/domain/paises';
import { colors, fontFamilies, radius, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { Button } from '@/ui/Button';
import { Fact } from '@/ui/Fact';
import { IconButton } from '@/ui/IconButton';
import { Sheet } from '@/ui/Sheet';

type Props = {
  pais: Pais;
  /** When it was marked as seen, or `undefined` if it was not. */
  vistoEm: number | undefined;
  onMarcar: () => void;
  onDesmarcar: () => void;
  onFechar: () => void;
};

/** The card of a country picked on the globe: what it is, and the button that marks it. */
export function PaisSheet({ pais, vistoEm, onMarcar, onDesmarcar, onFechar }: Props) {
  const idiomas = formatarIdiomas(pais.idiomas);
  return (
    <Sheet testID="pais-sheet">
      <View style={styles.handle} />
      <View style={styles.head}>
        <AppText variant="display" style={styles.flag}>
          {pais.bandeira}
        </AppText>
        <AppText
          variant="display"
          style={styles.name}
          numberOfLines={2}
          adjustsFontSizeToFit
          testID="pais-nome"
        >
          {pais.nome.toLocaleUpperCase('pt-BR')}
        </AppText>
        <IconButton label="Fechar o cartão" onPress={onFechar} testID="pais-fechar">
          <X size={22} color={colors.textMuted} />
        </IconButton>
      </View>

      {vistoEm !== undefined ? (
        <View style={styles.badge}>
          <Check size={16} color={colors.accent} strokeWidth={2.6} />
          <AppText variant="body" color={colors.accent} style={styles.badgeText}>
            Visto em {formatarDataLonga(vistoEm)}
          </AppText>
        </View>
      ) : null}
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
          <Fact label="POPULAÇÃO" value={formatarPopulacao(pais.populacao)} />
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
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  flag: { fontSize: 36, lineHeight: 46 },
  name: { flex: 1, fontSize: 46, lineHeight: 46, letterSpacing: 0.5 },
  badge: {
    alignSelf: 'flex-start',
    height: 32,
    paddingLeft: 10,
    paddingRight: 12,
    borderRadius: radius.xl,
    backgroundColor: colors.badge,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.md,
  },
  badgeText: { fontFamily: fontFamilies.semiBold, fontSize: 14, lineHeight: 18 },
  facts: { gap: 14, marginTop: spacing.xs, marginBottom: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
});
