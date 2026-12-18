import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { PAISES } from '@/data/paises';
import { ordenarVistos } from '@/domain/busca';
import type { Filtro, Pais } from '@/domain/paises';
import { calcularProgresso, porcentagem } from '@/domain/progresso';
import { usePedidos } from '@/state/PedidosProvider';
import { useVistos } from '@/state/VistosProvider';
import { colors, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { Screen } from '@/ui/Screen';

import { ContinenteChips } from './ContinenteChips';
import { PAIS_ROW_HEIGHT, PaisRow } from './PaisRow';

/** The Vistos tab: only the countries marked as seen, the latest first. */
export function VistosScreen() {
  const router = useRouter();
  const { vistos } = useVistos();
  const { pedir } = usePedidos();
  const [filtro, setFiltro] = useState<Filtro>('todos');

  const progresso = useMemo(() => calcularProgresso(PAISES, vistos), [vistos]);
  const paises = useMemo(() => ordenarVistos(PAISES, vistos, filtro), [filtro, vistos]);

  const abrir = useCallback(
    (pais: Pais) => {
      pedir({ tipo: 'pais', id: pais.id });
      router.navigate('/');
    },
    [pedir, router],
  );

  return (
    <Screen testID="vistos-screen">
      <View style={styles.head}>
        <AppText variant="title">VISTOS</AppText>
        <AppText variant="body" color={colors.textMuted} testID="vistos-resumo">
          {progresso.vistos} de {progresso.total} países · {porcentagem(progresso)}% do mundo
        </AppText>
      </View>
      <ContinenteChips escolhido={filtro} onEscolher={setFiltro} />
      <AppText variant="overline" color={colors.textMuted} style={styles.count}>
        MAIS RECENTES PRIMEIRO
      </AppText>
      <FlatList
        data={paises}
        keyExtractor={(pais) => pais.id}
        renderItem={({ item }) => (
          <PaisRow pais={item} vistoEm={vistos.get(item.id)} onPress={abrir} />
        )}
        getItemLayout={(_, index) => ({
          length: PAIS_ROW_HEIGHT,
          offset: PAIS_ROW_HEIGHT * index,
          index,
        })}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <AppText variant="heading">
              {vistos.size === 0
                ? 'Você ainda não marcou nenhum país.'
                : 'Nenhum país visto neste continente.'}
            </AppText>
            <AppText variant="body" color={colors.textMuted}>
              Toque num país no globo, ou sorteie o próximo, e marque como visto depois de assistir.
            </AppText>
          </View>
        }
        testID="vistos-lista"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, gap: spacing.xs },
  count: { paddingHorizontal: spacing.xl, paddingTop: 18, paddingBottom: 6 },
  empty: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, gap: spacing.sm },
});
