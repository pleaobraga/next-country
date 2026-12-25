import { Pressable, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { colors, durations, fontFamilies, radius, spacing } from '@/theme/tokens';

import { AppText } from './AppText';
import { MIN_TOUCH } from './layout';
import { useOpening } from './useOpening';

type Props = {
  texto: string;
  onDesfazer: () => void;
};

/**
 * What was just done, with a way back. Give it a `key` that changes with what it says: it comes up
 * under the finger that did it, so its button waits a moment before it takes touches.
 */
export function Aviso({ texto, onDesfazer }: Props) {
  const abrindo = useOpening();
  return (
    <Animated.View
      entering={FadeIn.duration(durations.fade).reduceMotion(ReduceMotion.Never)}
      exiting={FadeOut.duration(durations.fade).reduceMotion(ReduceMotion.Never)}
      accessibilityLiveRegion="polite"
      style={styles.box}
      testID="aviso"
    >
      <AppText variant="body" style={styles.text}>
        {texto}
      </AppText>
      <Pressable
        role="button"
        onPress={() => {
          if (!abrindo()) onDesfazer();
        }}
        style={({ pressed }) => [styles.undo, pressed && styles.pressed]}
        testID="aviso-desfazer"
      >
        <AppText variant="body" color={colors.accent} style={styles.undoText}>
          Desfazer
        </AppText>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 52,
    paddingLeft: spacing.lg,
    paddingRight: 6,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.lineSoft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  text: { flex: 1, lineHeight: 20, paddingVertical: 6 },
  undo: { minHeight: MIN_TOUCH, paddingHorizontal: spacing.md, justifyContent: 'center' },
  undoText: { fontFamily: fontFamilies.semiBold },
  pressed: { opacity: 0.6 },
});
