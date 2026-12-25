import { Check, X } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import type { Pais } from '@/domain/paises';
import { colors, fontFamilies, radius, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { BigName } from '@/ui/BigName';
import { MIN_TOUCH } from '@/ui/layout';
import { useOpening } from '@/ui/useOpening';

type Props = {
  pais: Pais;
  onAbrir: () => void;
  onMarcar: () => void;
  /** Puts it aside, unseen: called once the strip has left the screen. */
  onTirar: () => void;
};

/** The room of the flag, and what is around the name besides it. */
const FLAG = 42;
const LEFT = 14;
/** How far a finger goes sideways before the strip follows it, in dp. */
const GRIP = 12;
/** Let go past this distance, or this fast (dp/s), the strip leaves; before it, it goes back. */
const FAR = 90;
const FAST = 300;
/** How long the strip takes to leave or to go back, in ms. */
const SLIDE = 200;

/**
 * The country drawn and still to be watched: touching it opens its result and the check marks it.
 * Dragging it to a side, or the X, puts it aside and leaves the globe alone. Give it the country as
 * `key`: it comes back in its place, and its buttons wait for a double tap on what was there.
 */
export function ProximoPais({ pais, onAbrir, onMarcar, onTirar }: Props) {
  const { width } = useSafeAreaFrame();
  const room = width - 2 * spacing.xl - 2 - LEFT - FLAG - spacing.md - 2 * MIN_TOUCH - spacing.xs;
  const abrindo = useOpening();
  const x = useSharedValue(0);
  const leaving = useSharedValue(false);

  const leave = (side: number) => {
    'worklet';
    if (leaving.get()) return;
    leaving.set(true);
    x.set(
      withTiming(side * width, { duration: SLIDE }, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(onTirar);
      }),
    );
  };
  const pan = usePanGesture({
    testID: 'proximo-arrasto',
    maxPointers: 1,
    activeOffsetX: [-GRIP, GRIP],
    failOffsetY: [-GRIP, GRIP],
    onUpdate: (event) => {
      if (!leaving.get()) x.set(event.translationX);
    },
    onDeactivate: (event) => {
      if (leaving.get()) return;
      // The distance counts from where the drag was recognized: zero, when the finger was that fast.
      const flung = Math.abs(event.velocityX) > FAST && event.velocityX * event.translationX >= 0;
      if (!event.canceled && (Math.abs(event.translationX) > FAR || flung)) {
        leave(Math.sign(flung ? event.velocityX : event.translationX));
      } else {
        x.set(withTiming(0, { duration: SLIDE }));
      }
    },
  });
  const slide = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(x.get()), [0, width], [1, 0.25], 'clamp'),
    transform: [{ translateX: x.get() }],
  }));
  /** A touch counts once the strip is in its place, and until it starts to leave. */
  const quieto = (run: () => void) => () => {
    if (!abrindo() && !leaving.get()) run();
  };

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.strip, slide]} testID="proximo-pais">
        <Pressable
          role="button"
          accessibilityLabel={`Abrir ${pais.nome}, seu próximo país`}
          onPress={quieto(onAbrir)}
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
          onPress={quieto(onMarcar)}
          style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
          testID="proximo-marcar"
        >
          <View style={styles.check}>
            <Check size={20} color={colors.accent} strokeWidth={2.6} />
          </View>
        </Pressable>
        <Pressable
          role="button"
          accessibilityLabel={`Tirar ${pais.nome} do próximo país`}
          onPress={quieto(() => leave(1))}
          style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
          testID="proximo-tirar"
        >
          <X size={20} color={colors.textMuted} />
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  strip: {
    minHeight: 68,
    paddingRight: spacing.xs,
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
