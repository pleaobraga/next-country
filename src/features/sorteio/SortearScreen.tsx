import { useLocalSearchParams, useRouter } from 'expo-router';
import { Shuffle, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SOBERANOS } from '@/data/paises';
import { CONTINENTES, TODOS, type Filtro } from '@/domain/paises';
import { candidatos } from '@/domain/sorteio';
import { usePedidos } from '@/state/PedidosProvider';
import { useSorteio } from '@/state/SorteioProvider';
import { useVistos } from '@/state/VistosProvider';
import { colors, fontFamilies, radius, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';
import { useOpening } from '@/ui/useOpening';

const OPCOES = [TODOS, ...CONTINENTES] as { id: Filtro; nome: string }[];

/** With text larger than this a continent's name may take more than one line. */
const ONE_LINE_UP_TO = 1.15;
/** The room of the longest word ("continentes"): without it, the count goes under the name. */
const NAME_WIDTH = 90;

/**
 * Where the next country comes from: every continent, or one of them. The last one drawn from comes
 * picked, while it has countries left.
 */
export function SortearScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ filtro?: string }>();
  const { vistos } = useVistos();
  const { pedir } = usePedidos();
  const { ultimoContinente, lembrarContinente } = useSorteio();
  const abrindo = useOpening();
  const { fontScale } = useWindowDimensions();
  const umaLinha = fontScale <= ONE_LINE_UP_TO;

  const faltam = useMemo(
    () =>
      new Map(OPCOES.map((opcao) => [opcao.id, candidatos(SOBERANOS, vistos, opcao.id).length])),
    [vistos],
  );
  const pedido =
    OPCOES.find((opcao) => opcao.id === params.filtro)?.id ?? ultimoContinente ?? 'todos';
  const [escolhido, setEscolhido] = useState<Filtro>(
    (faltam.get(pedido) ?? 0) > 0 ? pedido : 'todos',
  );
  const acabou = faltam.get('todos') === 0;

  const sortear = () => {
    // A double tap on the first screen's button would draw before a continent could be picked.
    if (abrindo()) return;
    lembrarContinente(escolhido);
    pedir({ tipo: 'sorteio', filtro: escolhido });
    router.back();
  };

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      testID="sortear-screen"
    >
      <View style={styles.close}>
        <IconButton
          label="Fechar e voltar ao globo"
          onPress={() => router.back()}
          testID="sortear-fechar"
        >
          <X size={22} color={colors.text} />
        </IconButton>
      </View>
      <View style={styles.head}>
        <AppText variant="title" style={styles.title}>
          DE ONDE VEM O PRÓXIMO PAÍS?
        </AppText>
        <AppText variant="body" color={colors.textMuted}>
          {acabou
            ? 'Você já viu todos os 195 países. Não sobrou nenhum para sortear.'
            : 'Só entram no sorteio os países que você ainda não viu.'}
        </AppText>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.options}
        showsVerticalScrollIndicator={false}
      >
        {OPCOES.map((item) => {
          const restam = faltam.get(item.id) ?? 0;
          const on = item.id === escolhido && restam > 0;
          // Says why a continent comes picked; "todos" is where everyone starts.
          const ultimo = item.id === ultimoContinente && item.id !== 'todos' && restam > 0;
          return (
            <Pressable
              key={item.id}
              role="radio"
              accessibilityState={{ checked: on, disabled: restam === 0 }}
              disabled={restam === 0}
              onPress={() => setEscolhido(item.id)}
              style={[styles.option, on && styles.optionOn, restam === 0 && styles.optionDone]}
              testID={`opcao-${item.id}`}
            >
              <View style={[styles.radio, on && styles.radioOn]}>
                {on ? <View style={styles.dot} /> : null}
              </View>
              <View style={styles.texts}>
                <View style={[styles.names, { minWidth: NAME_WIDTH * fontScale }]}>
                  <AppText
                    variant="body"
                    numberOfLines={umaLinha ? 1 : undefined}
                    adjustsFontSizeToFit={umaLinha}
                    style={styles.name}
                  >
                    {item.nome}
                  </AppText>
                  {ultimo ? (
                    <AppText variant="caption" color={colors.textMuted} style={styles.last}>
                      sua última escolha
                    </AppText>
                  ) : null}
                </View>
                <AppText variant="body" color={colors.textMuted} style={styles.left}>
                  {restam === 0 ? 'completo' : restam === 1 ? 'falta 1' : `faltam ${restam}`}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={styles.foot}>
        <Button
          label={escolhido === 'todos' ? 'Sortear entre todos' : 'Sortear neste continente'}
          onPress={sortear}
          disabled={acabou || (faltam.get(escolhido) ?? 0) === 0}
          icon={(color) => <Shuffle size={22} color={color} />}
          testID="sortear-confirmar"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  close: { paddingHorizontal: spacing.sm, paddingTop: spacing.xs },
  head: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
    gap: 6,
  },
  title: { fontSize: 32, lineHeight: 34, letterSpacing: 0.5 },
  scroll: { flex: 1 },
  options: { paddingHorizontal: spacing.xl, gap: 6 },
  option: {
    minHeight: 52,
    paddingVertical: 6,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.lineSoft,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  optionOn: { borderColor: colors.accent, backgroundColor: colors.surfacePicked },
  optionDone: { opacity: 0.5 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.radio,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.accent },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  texts: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacing.md,
  },
  names: { flex: 1 },
  name: { fontFamily: fontFamilies.semiBold, fontSize: 16 },
  last: { lineHeight: 17 },
  left: { fontSize: 14, fontVariant: ['tabular-nums'] },
  foot: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.lg },
});
