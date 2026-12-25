import { Pointer } from 'lucide-react-native';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { colors, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';

/** Android's text size up to which the drawing fits between the globe and the text. */
const ICON_UP_TO = 1.4;

/** What to do first, under the globe while no country is marked. It lets touches through. */
export function DicaInicial() {
  const { fontScale } = useWindowDimensions();
  return (
    <View style={styles.hint} pointerEvents="none" testID="dica-inicial">
      {fontScale <= ICON_UP_TO ? (
        <Pointer size={30} color={colors.accent} strokeWidth={1.8} testID="dica-icone" />
      ) : null}
      <AppText variant="body" style={styles.text}>
        Toque num país para marcar os que você já viu.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { alignItems: 'center', gap: 10, paddingHorizontal: spacing.xl, paddingBottom: 22 },
  text: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
});
