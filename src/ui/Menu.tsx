import { Check } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { colors, durations, fontFamilies, radius } from '@/theme/tokens';

import { AppText } from './AppText';
import { MIN_TOUCH } from './layout';

export type MenuOption<T extends string> = {
  id: T;
  label: string;
  /** The icon before the label, given its colour. */
  icon: (color: string) => ReactNode;
};

type Props<T extends string> = {
  /** What a screen reader calls the group of options. */
  label: string;
  options: readonly MenuOption<T>[];
  chosen: T;
  onChoose: (id: T) => void;
  onClose: () => void;
  /** Where the box hangs, from the top and the right of the screen it is in. */
  top: number;
  right: number;
  width: number;
  /** Each option gets `${testID}-${id}`. */
  testID: string;
};

/**
 * A short list of options that hangs under the button that opened it, one of them checked.
 * It covers the screen it is rendered in: a touch outside the box, or Android's back, closes it.
 */
export function Menu<T extends string>({
  label,
  options,
  chosen,
  onChoose,
  onClose,
  top,
  right,
  width,
  testID,
}: Props<T>) {
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [onClose]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Pressable
        accessibilityLabel="Fechar o menu"
        onPress={onClose}
        style={StyleSheet.absoluteFill}
        testID="menu-fundo"
      />
      <Animated.View
        entering={FadeIn.duration(durations.fade).reduceMotion(ReduceMotion.Never)}
        exiting={FadeOut.duration(durations.fade).reduceMotion(ReduceMotion.Never)}
        role="radiogroup"
        accessibilityLabel={label}
        style={[styles.box, { top, right, width }]}
      >
        {options.map((option, index) => {
          const on = option.id === chosen;
          return (
            <Pressable
              key={option.id}
              role="radio"
              accessibilityState={{ checked: on }}
              onPress={() => onChoose(option.id)}
              style={({ pressed }) => [
                styles.option,
                index > 0 && styles.divided,
                pressed && styles.pressed,
              ]}
              testID={`${testID}-${option.id}`}
            >
              <View style={styles.icon}>{option.icon(on ? colors.accent : colors.textMuted)}</View>
              <AppText
                variant="body"
                numberOfLines={1}
                color={on ? colors.picked : colors.text}
                style={[styles.label, on && styles.labelOn]}
              >
                {option.label}
              </AppText>
              {on ? <Check size={18} color={colors.accent} strokeWidth={3} /> : null}
            </Pressable>
          );
        })}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    elevation: 12,
  },
  option: {
    height: MIN_TOUCH,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  divided: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  pressed: { backgroundColor: colors.line },
  icon: { width: 22, alignItems: 'center' },
  label: { flex: 1, fontFamily: fontFamilies.medium, fontSize: 16, lineHeight: 22 },
  labelOn: { fontFamily: fontFamilies.semiBold },
});
