import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { porcentagem, type Progresso } from '@/domain/progresso';
import { colors, fontFamilies, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { ProgressBar } from '@/ui/ProgressBar';

/** How many countries were seen, in large figures, with the share of the world under it. */
export function Resumo({ progresso }: { progresso: Progresso }) {
  const { vistos, total } = progresso;
  const scale = useSharedValue(1);
  const shown = useRef(vistos);
  // The count jumps a little when it changes.
  useEffect(() => {
    if (shown.current === vistos) return;
    shown.current = vistos;
    scale.set(withSequence(withTiming(1.2, { duration: 160 }), withTiming(1, { duration: 280 })));
  }, [scale, vistos]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <View style={styles.resumo}>
      <View style={styles.line}>
        <Animated.Text style={[styles.count, pop]} testID="resumo-vistos">
          {vistos}
        </Animated.Text>
        <View style={styles.texts}>
          <AppText variant="heading">de {total} países vistos</AppText>
          <AppText variant="body" color={colors.textMuted} style={styles.share}>
            {porcentagem(progresso)}% do mundo · faltam {total - vistos}
          </AppText>
        </View>
      </View>
      <ProgressBar share={total === 0 ? 0 : vistos / total} height={6} />
    </View>
  );
}

const styles = StyleSheet.create({
  resumo: { paddingHorizontal: spacing.xl, gap: 10 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  count: {
    fontFamily: fontFamilies.condensedBold,
    fontSize: 60,
    lineHeight: 56,
    color: colors.accent,
    fontVariant: ['tabular-nums'],
  },
  texts: { flex: 1, gap: 2 },
  share: { fontSize: 14, lineHeight: 18 },
});
