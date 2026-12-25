import { Check, Shuffle } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { formatarIdiomas, formatarPopulacao } from '@/domain/formatos';
import { nomeDoContinente, type Pais } from '@/domain/paises';
import { colors, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { BigName } from '@/ui/BigName';
import { Button } from '@/ui/Button';
import { Fact } from '@/ui/Fact';
import { Sheet } from '@/ui/Sheet';

type Props = {
  pais: Pais;
  onMarcar: () => void;
  onSortearOutro: () => void;
};

/** The country the draw landed on, with its name as large as it fits. */
export function ResultadoSheet({ pais, onMarcar, onSortearOutro }: Props) {
  const { width } = useSafeAreaFrame();
  return (
    <Sheet testID="resultado-sheet">
      <View style={styles.head}>
        <AppText variant="display" allowFontScaling={false} style={styles.flag}>
          {pais.bandeira}
        </AppText>
        <AppText variant="overline" color={colors.textMuted} style={styles.overline}>
          SEU PRÓXIMO PAÍS · {nomeDoContinente(pais.continente).toLocaleUpperCase('pt-BR')}
        </AppText>
      </View>
      <Animated.View entering={FadeInDown.delay(150).duration(350)} style={styles.name}>
        <BigName width={width - 2 * spacing.xl} size={64} testID="resultado-nome">
          {pais.nome}
        </BigName>
      </Animated.View>
      <View style={styles.facts}>
        <Fact label="CAPITAL" value={pais.capital || '—'} />
        <Fact label="POPULAÇÃO" value={formatarPopulacao(pais.populacao)} />
        <Fact
          label={pais.idiomas.length > 1 ? 'IDIOMAS' : 'IDIOMA'}
          value={formatarIdiomas(pais.idiomas) || '—'}
        />
      </View>
      <View style={styles.buttons}>
        <Button
          label="Marcar como visto"
          onPress={onMarcar}
          icon={(color) => <Check size={22} color={color} strokeWidth={2.4} />}
          testID="resultado-marcar"
        />
        <Button
          label="Sortear outro"
          onPress={onSortearOutro}
          variant="outline"
          icon={(color) => <Shuffle size={20} color={color} />}
          testID="resultado-outro"
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flag: { fontSize: 32, lineHeight: 40 },
  overline: { flex: 1 },
  name: { marginTop: spacing.sm },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.md,
    rowGap: 14,
    marginTop: spacing.md,
  },
  buttons: { gap: 10, marginTop: spacing.lg },
});
