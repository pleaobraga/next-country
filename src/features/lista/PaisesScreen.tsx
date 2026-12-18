import { useLocalSearchParams, useRouter } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { FlatList, Keyboard, StyleSheet, TextInput, View } from 'react-native';

import { PAISES, SOBERANOS } from '@/data/paises';
import { buscarPaises } from '@/domain/busca';
import { contarPaises } from '@/domain/formatos';
import type { Filtro, Pais } from '@/domain/paises';
import { usePedidos } from '@/state/PedidosProvider';
import { useVistos } from '@/state/VistosProvider';
import { colors, fontFamilies, radius, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { Screen } from '@/ui/Screen';

import { ContinenteChips } from './ContinenteChips';
import { PAIS_ROW_HEIGHT, PaisRow } from './PaisRow';

/** The Países tab: every country in alphabetical order, with a search and a continent filter. */
export function PaisesScreen() {
  const router = useRouter();
  const { busca } = useLocalSearchParams<{ busca?: string }>();
  const { vistos } = useVistos();
  const { pedir } = usePedidos();
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const campo = useRef<ComponentRef<typeof TextInput>>(null);

  // Opened from the magnifier on the map: the search is ready to type in.
  useEffect(() => {
    if (!busca) return;
    campo.current?.focus();
    router.setParams({ busca: undefined });
  }, [busca, router]);

  // Territories only show up when searched for by name.
  const procurando = texto.trim() !== '';
  const paises = useMemo(
    () => buscarPaises(procurando ? PAISES : SOBERANOS, texto, filtro),
    [filtro, procurando, texto],
  );

  const abrir = useCallback(
    (pais: Pais) => {
      Keyboard.dismiss();
      pedir({ tipo: 'pais', id: pais.id });
      router.navigate('/');
    },
    [pedir, router],
  );

  return (
    <Screen testID="paises-screen">
      <View style={styles.head}>
        <AppText variant="title">PAÍSES</AppText>
        <View style={styles.search}>
          <Search size={20} color={colors.textMuted} />
          <TextInput
            ref={campo}
            value={texto}
            onChangeText={setTexto}
            placeholder="Buscar país"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Buscar país"
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            selectionColor={colors.accent}
            style={styles.input}
            testID="paises-busca"
          />
        </View>
      </View>
      <ContinenteChips escolhido={filtro} onEscolher={setFiltro} />
      <AppText
        variant="overline"
        color={colors.textMuted}
        style={styles.count}
        testID="paises-conta"
      >
        {procurando
          ? paises.length === 1
            ? '1 RESULTADO'
            : `${paises.length} RESULTADOS`
          : `${contarPaises(paises.length).toLocaleUpperCase('pt-BR')} · ORDEM ALFABÉTICA`}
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
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={12}
        ListEmptyComponent={
          <AppText variant="body" color={colors.textMuted} style={styles.empty}>
            Nenhum país com esse nome{filtro === 'todos' ? '' : ' neste continente'}.
          </AppText>
        }
        testID="paises-lista"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, gap: 14 },
  search: {
    height: 48,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    height: 48,
    padding: 0,
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontSize: 16,
  },
  count: { paddingHorizontal: spacing.xl, paddingTop: 18, paddingBottom: 6 },
  empty: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl },
});
