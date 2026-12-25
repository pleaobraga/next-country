import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import {
  andarMeses,
  compararDias,
  diaDe,
  diasDoMes,
  momentoDoDia,
  type Dia,
} from '@/domain/calendario';
import { formatarDataLonga, formatarDiaEMes, formatarMes } from '@/domain/formatos';
import { colors, durations, fontFamilies, radius, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { MIN_TOUCH } from '@/ui/layout';

type Props = {
  /** When the country was seen, in ms since 1970. */
  quando: number;
  onSalvar: (quando: number) => void;
  onFechar: () => void;
};

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
/** A month takes six weeks at most. Every one gets that room, so the arrows stay in place. */
const WEEKS = 6;

/** A calendar over the screen, to say on which day a country was seen. No day after today. */
export function DataDialog({ quando, onSalvar, onFechar }: Props) {
  const [hoje] = useState(() => diaDe(Date.now()));
  const [escolhido, setEscolhido] = useState<Dia>(() => diaDe(quando));
  const [mes, setMes] = useState(() => ({ ano: escolhido.ano, mes: escolhido.mes }));
  const temMais = mes.ano * 12 + mes.mes < hoje.ano * 12 + hoje.mes;

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onFechar();
      return true;
    });
    return () => subscription.remove();
  }, [onFechar]);

  const seta = (passos: 1 | -1, on: boolean) => {
    const Icone = passos === 1 ? ChevronRight : ChevronLeft;
    return (
      <Pressable
        role="button"
        accessibilityLabel={passos === 1 ? 'Próximo mês' : 'Mês anterior'}
        accessibilityState={{ disabled: !on }}
        disabled={!on}
        onPress={() => setMes((atual) => andarMeses(atual.ano, atual.mes, passos))}
        style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
      >
        <Icone size={22} color={on ? colors.text : colors.ring} />
      </Pressable>
    );
  };

  return (
    <Animated.View
      entering={FadeIn.duration(durations.fade).reduceMotion(ReduceMotion.Never)}
      exiting={FadeOut.duration(durations.fade).reduceMotion(ReduceMotion.Never)}
      style={[StyleSheet.absoluteFill, styles.over]}
      testID="data-dialog"
    >
      <Pressable
        accessibilityLabel="Fechar o calendário"
        onPress={onFechar}
        style={[StyleSheet.absoluteFill, styles.scrim]}
        testID="data-fundo"
      />
      <View role="dialog" accessibilityLabel="Quando você viu?" style={styles.box}>
        <View style={styles.head}>
          <AppText variant="overline" color={colors.textMuted}>
            QUANDO VOCÊ VIU?
          </AppText>
          <AppText variant="title" allowFontScaling={false} style={styles.day} testID="data-dia">
            {formatarDiaEMes(escolhido.dia, escolhido.mes)}
          </AppText>
        </View>
        <View style={styles.month}>
          {seta(-1, true)}
          <AppText variant="body" style={styles.monthName} testID="data-mes">
            {formatarMes(mes.ano, mes.mes)}
          </AppText>
          {seta(1, temMais)}
        </View>
        <View>
          <View style={styles.week}>
            {SEMANA.map((letra, index) => (
              <AppText
                key={index}
                variant="caption"
                allowFontScaling={false}
                color={colors.textMuted}
                style={styles.letter}
              >
                {letra}
              </AppText>
            ))}
          </View>
          <View style={styles.days}>
            {diasDoMes(mes.ano, mes.mes).map((dia, index) => {
              if (dia === null) return <View key={`vazio-${index}`} style={styles.cell} />;
              const este = { ...mes, dia };
              const on = compararDias(este, escolhido) === 0;
              const futuro = compararDias(este, hoje) > 0;
              return (
                <Pressable
                  key={dia}
                  role="radio"
                  accessibilityLabel={formatarDataLonga(
                    new Date(mes.ano, mes.mes, dia, 12).getTime(),
                  )}
                  accessibilityState={{ checked: on, disabled: futuro }}
                  disabled={futuro}
                  onPress={() => setEscolhido(este)}
                  style={styles.cell}
                  testID={`dia-${dia}`}
                >
                  {/* Mounted with its colour: Android draws a square when the colour comes later. */}
                  {on ? <View style={styles.circle} testID="dia-escolhido" /> : null}
                  <AppText
                    variant="body"
                    allowFontScaling={false}
                    color={on ? colors.onAccent : futuro ? colors.ring : colors.text}
                    style={[styles.number, on && styles.numberOn]}
                  >
                    {dia}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
        <View style={styles.buttons}>
          <Pressable
            role="button"
            onPress={onFechar}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <AppText variant="body" style={styles.buttonText}>
              Cancelar
            </AppText>
          </Pressable>
          <Pressable
            role="button"
            onPress={() => onSalvar(momentoDoDia(escolhido, quando, Date.now()))}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <AppText variant="body" color={colors.accent} style={styles.buttonText}>
              Salvar
            </AppText>
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

/** Seven touch areas side by side, which leave the box little room at its sides. */
const GRID = 7 * MIN_TOUCH;

const styles = StyleSheet.create({
  over: { alignItems: 'center', justifyContent: 'center' },
  scrim: { backgroundColor: colors.scrim, opacity: 0.72 },
  box: {
    borderRadius: radius.sheet,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingTop: 22,
    paddingBottom: spacing.md,
    paddingHorizontal: 2,
    gap: spacing.sm,
  },
  head: { paddingHorizontal: spacing.lg, gap: spacing.xs },
  day: { fontSize: 34, lineHeight: 38, letterSpacing: 0 },
  month: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthName: { fontFamily: fontFamilies.semiBold, fontSize: 16 },
  arrow: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  week: { width: GRID, flexDirection: 'row' },
  letter: { width: MIN_TOUCH, textAlign: 'center', fontFamily: fontFamilies.semiBold },
  days: { width: GRID, height: WEEKS * MIN_TOUCH, flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  circle: {
    position: 'absolute',
    top: (MIN_TOUCH - 40) / 2,
    left: (MIN_TOUCH - 40) / 2,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
  },
  number: { fontFamily: fontFamilies.medium, fontSize: 16, fontVariant: ['tabular-nums'] },
  numberOn: { fontFamily: fontFamilies.semiBold },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.xs },
  button: {
    minHeight: MIN_TOUCH,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  buttonText: { fontFamily: fontFamilies.semiBold, fontSize: 16 },
  pressed: { opacity: 0.6 },
});
