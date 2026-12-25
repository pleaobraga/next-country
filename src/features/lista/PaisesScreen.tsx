import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { ChevronLeft, CircleCheck, Globe, List, ListFilter, Search, X } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PAISES, SOBERANOS, paisPorId } from '@/data/paises';
import { buscarPaises, notaDaBusca, ordenarVistos } from '@/domain/busca';
import { contarPaises, descreverMarcacao } from '@/domain/formatos';
import type { Filtro, Pais } from '@/domain/paises';
import { calcularProgresso } from '@/domain/progresso';
import { useLugarNaLista, type Mostrar } from '@/state/ListaProvider';
import { usePedidos } from '@/state/PedidosProvider';
import { useMarcacao } from '@/state/useMarcacao';
import { useVistos } from '@/state/VistosProvider';
import { colors, fontFamilies, radius, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { Aviso } from '@/ui/Aviso';
import { IconButton } from '@/ui/IconButton';
import { MIN_TOUCH } from '@/ui/layout';
import { Menu, type MenuOption } from '@/ui/Menu';
import { MenuButton } from '@/ui/MenuButton';
import { Screen } from '@/ui/Screen';
import { useOpening } from '@/ui/useOpening';

import { Continentes } from './Continentes';
import { OPCOES_DE_CONTINENTE } from './opcoesDeContinente';
import { PaisRow, paisRowHeight } from './PaisRow';
import { Resumo } from './Resumo';

const MOSTRAR: readonly MenuOption<Mostrar>[] = [
  { id: 'todos', label: 'Todos os países', icon: (color) => <List size={20} color={color} /> },
  { id: 'vistos', label: 'Só os vistos', icon: (color) => <CircleCheck size={20} color={color} /> },
];

/** The gaps of the top row: the menus hang under their buttons. */
const ROW_TOP = spacing.lg;
const ROW_RIGHT = spacing.md;
const ROW_GAP = spacing.sm;
const MENU_TOP = ROW_TOP + MIN_TOUCH + 6;
/** Rows drawn when the list opens: more than fit on the screen. */
const FIRST_ROWS = 12;
/** Room under the last row, so a notice never covers it for good. */
const END_ROOM = 76;

/**
 * The list of countries, opened from the globe: every country in alphabetical order, or only the
 * seen ones (the latest first, under the progress), with a search and a continent filter. It opens
 * where it was left.
 */
export function PaisesScreen() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { vistos } = useVistos();
  const { pedir } = usePedidos();
  const { marcar, desmarcar, desfazer, aviso } = useMarcacao();
  const { ler, lembrar } = useLugarNaLista();
  const [inicio] = useState(ler);
  const [texto, setTexto] = useState(inicio.texto);
  const [mostrar, setMostrar] = useState<Mostrar>(inicio.mostrar);
  const [filtro, setFiltro] = useState<Filtro>(inicio.filtro);
  const [focado, setFocado] = useState(false);
  const [menu, setMenu] = useState<'mostrar' | 'onde' | null>(null);
  const altura = paisRowHeight(useWindowDimensions().fontScale);

  // Another search or filter is another list: it starts from its top.
  const lista = useRef<FlatList<Pais>>(null);
  const aberta = useRef(false);
  useEffect(() => {
    if (!aberta.current) {
      aberta.current = true;
      return;
    }
    lembrar({ texto, mostrar, filtro, rolagem: 0 });
    lista.current?.scrollToOffset({ offset: 0, animated: false });
  }, [texto, mostrar, filtro, lembrar]);

  const procurando = texto.trim() !== '';
  const soVistos = mostrar === 'vistos';
  const paises = useMemo(() => {
    if (soVistos) return ordenarVistos(buscarPaises(PAISES, texto, filtro), vistos, 'todos');
    // Territories only show up when searched for by name.
    return buscarPaises(procurando ? PAISES : SOBERANOS, texto, filtro);
  }, [filtro, procurando, soVistos, texto, vistos]);
  const progresso = useMemo(() => calcularProgresso(PAISES, vistos), [vistos]);

  const abrir = useCallback(
    (pais: Pais) => {
      Keyboard.dismiss();
      pedir({ tipo: 'pais', id: pais.id });
      router.back();
    },
    [pedir, router],
  );
  const trocar = useCallback(
    (pais: Pais) => {
      // The notice comes up at the bottom, where the keyboard would hide it.
      Keyboard.dismiss();
      const mudou = vistos.has(pais.id) ? desmarcar(pais.id) : marcar(pais.id);
      if (mudou) void Haptics.selectionAsync();
    },
    [desmarcar, marcar, vistos],
  );
  const paisDoAviso = aviso ? paisPorId(aviso.id) : undefined;
  const fecharMenu = useCallback(() => setMenu(null), []);
  const abrindo = useOpening();
  const abrirMenu = (qual: 'mostrar' | 'onde') => {
    // The continent button lies where the one that opened this screen was.
    if (abrindo()) return;
    Keyboard.dismiss();
    setMenu((aberto) => (aberto === qual ? null : qual));
  };

  // The progress sits over the seen countries and scrolls with them; a search takes its place.
  const comProgresso = soVistos && !procurando;
  const conta = procurando
    ? paises.length === 1
      ? '1 RESULTADO'
      : `${paises.length} RESULTADOS`
    : `${contarPaises(paises.length).toLocaleUpperCase('pt-BR')} · ORDEM ALFABÉTICA`;

  return (
    <Screen testID="paises-screen">
      <View style={styles.top}>
        <IconButton label="Voltar ao globo" onPress={() => router.back()} testID="lista-voltar">
          <ChevronLeft size={24} color={colors.text} />
        </IconButton>
        <View style={[styles.search, focado && styles.searching]}>
          <Search size={20} color={colors.textMuted} />
          <TextInput
            value={texto}
            onChangeText={setTexto}
            onFocus={() => setFocado(true)}
            onBlur={() => setFocado(false)}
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
          {texto === '' ? null : (
            <Pressable
              role="button"
              accessibilityLabel="Limpar a busca"
              onPress={() => setTexto('')}
              style={({ pressed }) => [styles.clear, pressed && styles.pressed]}
              testID="paises-limpar"
            >
              <View style={styles.clearMark}>
                <X size={14} color={colors.text} strokeWidth={2.6} />
              </View>
            </Pressable>
          )}
        </View>
        <MenuButton
          label="Mostrar todos os países ou só os vistos"
          state={menu === 'mostrar' ? 'open' : soVistos ? 'active' : 'idle'}
          onPress={() => abrirMenu('mostrar')}
          testID="lista-mostrar"
        >
          {(color) => <ListFilter size={22} color={color} />}
        </MenuButton>
        <MenuButton
          label="Escolher o continente"
          state={menu === 'onde' ? 'open' : filtro === 'todos' ? 'idle' : 'active'}
          onPress={() => abrirMenu('onde')}
          testID="lista-continente"
        >
          {(color) => <Globe size={22} color={color} />}
        </MenuButton>
      </View>

      {comProgresso ? null : (
        <AppText
          variant="overline"
          color={colors.textMuted}
          style={styles.count}
          testID="paises-conta"
        >
          {conta}
        </AppText>
      )}
      <FlatList
        ref={lista}
        data={paises}
        keyExtractor={(pais) => pais.id}
        renderItem={({ item }) => (
          <PaisRow
            pais={item}
            vistoEm={vistos.get(item.id)}
            nota={notaDaBusca(item, texto)}
            height={altura}
            onPress={abrir}
            onTrocar={trocar}
          />
        )}
        // The rows only have a known place while nothing of another height sits above them.
        getItemLayout={
          comProgresso
            ? undefined
            : (_, index) => ({ length: altura, offset: altura * index, index })
        }
        ListHeaderComponent={
          comProgresso ? (
            <View style={styles.progress}>
              <Resumo progresso={progresso} />
              <Continentes progresso={progresso} />
              {paises.length > 0 ? (
                <AppText variant="overline" color={colors.textMuted} style={styles.latest}>
                  MAIS RECENTES PRIMEIRO
                </AppText>
              ) : null}
            </View>
          ) : undefined
        }
        // The list ends where Android's navigation buttons begin.
        style={{ marginBottom: bottom }}
        contentContainerStyle={styles.rows}
        contentOffset={{ x: 0, y: inicio.rolagem }}
        onScroll={(event) => lembrar({ rolagem: event.nativeEvent.contentOffset.y })}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        // Reopened far down: the rows there come first or, with no known place, all up to them.
        initialScrollIndex={
          comProgresso
            ? undefined
            : Math.max(0, Math.min(paises.length - 1, Math.floor(inicio.rolagem / altura)))
        }
        initialNumToRender={FIRST_ROWS + (comProgresso ? Math.ceil(inicio.rolagem / altura) : 0)}
        ListEmptyComponent={
          soVistos ? (
            <View style={styles.empty}>
              <AppText variant="heading">
                {vistos.size === 0
                  ? 'Você ainda não marcou nenhum país.'
                  : procurando
                    ? 'Nenhum país visto com esse nome.'
                    : 'Nenhum país visto neste continente.'}
              </AppText>
              {vistos.size === 0 ? (
                <AppText variant="body" color={colors.textMuted}>
                  Toque num país no globo, ou sorteie o próximo, e marque como visto depois de
                  assistir.
                </AppText>
              ) : null}
            </View>
          ) : (
            <AppText variant="body" color={colors.textMuted} style={styles.empty}>
              Nenhum país com esse nome{filtro === 'todos' ? '' : ' neste continente'}.
            </AppText>
          )
        }
        testID="paises-lista"
      />

      {aviso && paisDoAviso ? (
        <View style={[styles.notice, { bottom: bottom + spacing.lg }]} pointerEvents="box-none">
          <Aviso
            key={`${aviso.id}-${aviso.visto}`}
            texto={descreverMarcacao(paisDoAviso.nome, aviso.visto)}
            onDesfazer={desfazer}
          />
        </View>
      ) : null}

      {menu === 'mostrar' ? (
        <Menu
          label="O que mostrar"
          options={MOSTRAR}
          chosen={mostrar}
          onChoose={(id) => {
            setMostrar(id);
            setMenu(null);
          }}
          onClose={fecharMenu}
          top={top + MENU_TOP}
          right={ROW_RIGHT + MIN_TOUCH + ROW_GAP}
          width={232}
          testID="menu-mostrar"
        />
      ) : null}
      {menu === 'onde' ? (
        <Menu
          label="Continente"
          options={OPCOES_DE_CONTINENTE}
          chosen={filtro}
          onChoose={(id) => {
            setFiltro(id);
            setMenu(null);
          }}
          onClose={fecharMenu}
          top={top + MENU_TOP}
          right={ROW_RIGHT}
          width={300}
          testID="menu-continente"
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ROW_GAP,
    paddingTop: ROW_TOP,
    paddingLeft: spacing.xs,
    paddingRight: ROW_RIGHT,
  },
  search: {
    flex: 1,
    height: MIN_TOUCH,
    // The arrow's touch area already keeps its distance.
    marginLeft: -spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    paddingLeft: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searching: { borderColor: colors.accent },
  input: {
    flex: 1,
    height: MIN_TOUCH,
    padding: 0,
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontSize: 16,
  },
  // As tall and wide as the field leaves room for, inside its border.
  clear: {
    width: MIN_TOUCH - 2,
    height: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearMark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lineStrong,
  },
  pressed: { opacity: 0.6 },
  rows: { paddingBottom: END_ROOM },
  notice: { position: 'absolute', left: spacing.xl, right: spacing.xl },
  count: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: 6 },
  progress: { paddingTop: spacing.xl, gap: 18 },
  latest: { paddingHorizontal: spacing.xl, paddingTop: spacing.xs, paddingBottom: 6 },
  empty: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, gap: spacing.sm },
});
