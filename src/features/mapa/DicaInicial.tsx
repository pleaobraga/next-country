import { Pointer } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';

/** What to do first, under the globe while no country is marked. It lets touches through. */
export function DicaInicial() {
  return (
    <View style={styles.hint} pointerEvents="none" testID="dica-inicial">
      <Pointer size={30} color={colors.accent} strokeWidth={1.8} />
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
