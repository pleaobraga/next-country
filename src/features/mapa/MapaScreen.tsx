import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { ChevronLeft, Globe as GlobeIcon, List, Shuffle, Trophy, X } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  FadeIn,
  FadeInUp,
  FadeOut,
  FadeOutUp,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PAISES, SOBERANOS, paisPorId } from '@/data/paises';
import { getPlaces, getWorlds } from '@/data/world';
import { CONTINENTES, TODOS, nomeDoContinente } from '@/domain/paises';
import type { ContinenteId, Filtro } from '@/domain/paises';
import { calcularProgresso, continentesCompletados } from '@/domain/progresso';
import { sortearPais } from '@/domain/sorteio';
import { Globe, useGlobeValues, type Rect } from '@/features/globo/Globe';
import {
  flyTo,
  pulse,
  reveal,
  setDim,
  setFocus,
  shine,
  showFocus,
  spinTo,
  turnTo,
  zoomOut,
} from '@/features/globo/motion';
import { OPCOES_DE_CONTINENTE } from '@/features/lista/opcoesDeContinente';
import { PaisSheet } from '@/features/pais/PaisSheet';
import { ResultadoSheet } from '@/features/sorteio/ResultadoSheet';
import { usePedidos } from '@/state/PedidosProvider';
import { useVistos } from '@/state/VistosProvider';
import { colors, durations, radius, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { MIN_TOUCH } from '@/ui/layout';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';
import { Menu } from '@/ui/Menu';

/** What the screen is showing: the globe with its two buttons, or a country over it. */
type Modo =
  | { tipo: 'mapa' }
  /** A country picked on the globe or in a list, with its card. */
  | { tipo: 'pais'; id: string }
  /** The draw spinning the globe towards the country it landed on. */
  | { tipo: 'sorteando'; id: string; filtro: Filtro }
  | { tipo: 'sorteado'; id: string; filtro: Filtro };

/** Room kept for the card at the bottom when the globe moves up for a country. */
const SHEET_ROOM = 340;
/** Room kept at the bottom for the draw button, with its margins. */
const DRAW_ROOM = 88;
/** The gap between the two buttons at the top, and between them and the menu under them. */
const BUTTON_GAP = 4;
/** How long a marked country keeps the screen before the map comes back, in ms. */
const AFTER_MARK = 750;
/** How long the notice of a completed continent stays, in ms. */
const CELEBRATION = 5200;

/** Where the globe turns to show a whole continent. */
const MIDDLE_OF: Record<ContinenteId, { lon: number; lat: number }> = {
  africa: { lon: 20, lat: 3 },
  'america-norte': { lon: -95, lat: 32 },
  'america-sul': { lon: -60, lat: -18 },
  asia: { lon: 90, lat: 35 },
  europa: { lon: 15, lat: 50 },
  oceania: { lon: 150, lat: -20 },
};

const NONE: readonly string[] = [];

/**
 * The first screen: the app name, the globe with the seen countries lit, a button that opens the
 * list and the button that draws the next country. A country's card and the draw's result come over it.
 */
export function MapaScreen() {
  const insets = useSafeAreaInsets();
  const frame = useSafeAreaFrame();
  const router = useRouter();
  const worlds = useMemo(() => getWorlds(), []);
  const places = useMemo(() => getPlaces(), []);
  const values = useGlobeValues();
  const { vistos, marcar, desmarcar } = useVistos();
  const { assinar } = usePedidos();

  const [modo, setModo] = useState<Modo>({ tipo: 'mapa' });
  /** The last country in focus: kept after its card closes, for the wave that leaves it. */
  const [focoId, setFocoId] = useState<string | null>(null);
  const [canvas, setCanvas] = useState<{ width: number; height: number } | null>(null);
  const [completo, setCompleto] = useState<ContinenteId | null>(null);
  /** The continent picked on this screen: the globe faces it and the rest is dimmed. */
  const [continente, setContinente] = useState<Filtro>('todos');
  /** The last continent picked: it stays cut out of the dimming while that fades away. */
  const [iluminado, setIluminado] = useState<ContinenteId | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);
  /** Counts the draws and closings, so a spin that ends after the screen moved on is ignored. */
  const vez = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const progresso = useMemo(() => calcularProgresso(PAISES, vistos), [vistos]);
  const seen = useMemo(() => [...vistos].sort((a, b) => a[1] - b[1]).map(([id]) => id), [vistos]);
  const glowIds = useMemo(
    () =>
      completo
        ? SOBERANOS.filter((pais) => pais.continente === completo).map((pais) => pais.id)
        : NONE,
    [completo],
  );
  const litIds = useMemo(
    () =>
      iluminado
        ? PAISES.filter((pais) => pais.continente === iluminado).map((pais) => pais.id)
        : NONE,
    [iluminado],
  );
  const home: Rect = useMemo(
    () => ({
      // As wide as the screen: the whole globe shows, with a little air at the sides.
      x: 0,
      y: insets.top,
      width: frame.width,
      height: Math.max(180, frame.height - insets.top - insets.bottom - DRAW_ROOM),
    }),
    [frame.width, frame.height, insets.top, insets.bottom],
  );
  const focus: Rect = useMemo(
    () => ({
      x: 0,
      y: insets.top,
      width: frame.width,
      height: Math.max(180, frame.height - insets.top - insets.bottom - SHEET_ROOM),
    }),
    [frame.width, frame.height, insets.top, insets.bottom],
  );

  const later = useCallback((run: () => void, ms: number) => {
    timers.current.push(setTimeout(run, ms));
  }, []);
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  // The opening: the countries already seen light up in the order they were seen.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    if (seen.length > 0) reveal(values, seen.length);
  }, [seen.length, values]);

  const voltarAoMapa = useCallback(() => {
    vez.current++;
    setModo({ tipo: 'mapa' });
    setFocus(values, false);
    // With a continent picked the globe goes back to it: a country elsewhere would leave only
    // dimmed land in view.
    if (continente === 'todos') zoomOut(values);
    else turnTo(values, MIDDLE_OF[continente]);
    showFocus(values, 'none');
  }, [continente, values]);

  const abrirPais = useCallback(
    (id: string) => {
      const pais = paisPorId(id);
      if (!pais) return;
      vez.current++;
      setMenuAberto(false);
      setFocoId(id);
      setModo({ tipo: 'pais', id });
      setFocus(values, true);
      flyTo(values, pais);
      showFocus(values, 'outline');
    },
    [values],
  );

  const sortear = useCallback(
    (filtro: Filtro, exceto?: string) => {
      const pais = sortearPais(SOBERANOS, vistos, filtro, Math.random, exceto);
      if (!pais) {
        voltarAoMapa();
        return;
      }
      const estaVez = ++vez.current;
      setMenuAberto(false);
      setFocoId(pais.id);
      setModo({ tipo: 'sorteando', id: pais.id, filtro });
      setFocus(values, true);
      showFocus(values, 'none');
      spinTo(values, pais, () => {
        if (vez.current !== estaVez) return;
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        showFocus(values, 'lit');
        setModo({ tipo: 'sorteado', id: pais.id, filtro });
      });
    },
    [values, vistos, voltarAoMapa],
  );

  const fecharMenu = useCallback(() => setMenuAberto(false), []);

  /** Turns the globe to the continent picked in the menu and dims the others, or brings them back. */
  const escolherContinente = useCallback(
    (id: Filtro) => {
      setMenuAberto(false);
      setContinente(id);
      if (id === 'todos') {
        setDim(values, false);
        return;
      }
      setIluminado(id);
      turnTo(values, MIDDLE_OF[id]);
      setDim(values, true);
    },
    [values],
  );

  /** Shows a continent that was just completed: the globe turns to it and its outline shines. */
  const comemorar = useCallback(
    (feito: ContinenteId) => {
      setCompleto(feito);
      // Another continent was picked: the pick gives way, so the one that shines is not dimmed.
      if (continente !== 'todos' && continente !== feito) {
        setContinente('todos');
        setDim(values, false);
      }
      flyTo(values, { ...SOBERANOS[0]!, ...MIDDLE_OF[feito], raio: 24 });
      shine(values);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      later(() => setCompleto((atual) => (atual === feito ? null : atual)), CELEBRATION);
    },
    [continente, later, values],
  );

  /** Marks the country in focus. Returns the continent this completed, if any. */
  const marcarEmFoco = useCallback(
    (id: string): ContinenteId | undefined => {
      const depois = calcularProgresso(PAISES, new Map(vistos).set(id, Date.now()));
      marcar(id);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      pulse(values);
      return continentesCompletados(progresso, depois)[0];
    },
    [marcar, progresso, values, vistos],
  );

  const marcarSorteado = useCallback(
    (id: string) => {
      const continente = marcarEmFoco(id);
      showFocus(values, 'none');
      const estaVez = ++vez.current;
      later(() => {
        if (vez.current !== estaVez) return;
        voltarAoMapa();
        if (continente) comemorar(continente);
      }, AFTER_MARK);
    },
    [comemorar, later, marcarEmFoco, values, voltarAoMapa],
  );

  const marcarNoCartao = useCallback(
    (id: string) => {
      const continente = marcarEmFoco(id);
      if (!continente) return;
      const estaVez = ++vez.current;
      later(() => {
        if (vez.current !== estaVez) return;
        voltarAoMapa();
        comemorar(continente);
      }, AFTER_MARK);
    },
    [comemorar, later, marcarEmFoco, voltarAoMapa],
  );

  const tocar = useCallback(
    (id: string | null) => {
      if (modo.tipo === 'sorteando' || modo.tipo === 'sorteado') return;
      if (id !== null && paisPorId(id)) abrirPais(id);
      else if (modo.tipo === 'pais') voltarAoMapa();
    },
    [abrirPais, modo.tipo, voltarAoMapa],
  );

  // A country picked in a list, or a draw asked for on the continent screen.
  useEffect(
    () =>
      assinar((pedido) => {
        if (pedido.tipo === 'pais') abrirPais(pedido.id);
        else sortear(pedido.filtro);
      }),
    [abrirPais, assinar, sortear],
  );

  // The Android back button closes what is over the map before it leaves the app.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (modo.tipo === 'mapa') return false;
        voltarAoMapa();
        return true;
      });
      return () => subscription.remove();
    }, [modo.tipo, voltarAoMapa]),
  );

  const measureCanvas = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setCanvas((now) =>
      now && now.width === width && now.height === height ? now : { width, height },
    );
  };

  const homeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(values.focusT.get(), [0, 0.6], [1, 0], 'clamp'),
  }));

  const noMapa = modo.tipo === 'mapa';
  const pais = noMapa ? undefined : paisPorId(modo.id);
  const filtroAtual = modo.tipo === 'sorteando' || modo.tipo === 'sorteado' ? modo.filtro : 'todos';
  const ondeSorteia = (
    filtroAtual === 'todos' ? TODOS : CONTINENTES.find((item) => item.id === filtroAtual)!
  ).sortear.replace('Sortear ', '');

  return (
    <View style={styles.root} onLayout={measureCanvas} testID="mapa-screen">
      {canvas ? (
        <Globe
          low={worlds.low}
          high={worlds.high}
          places={places}
          seen={seen}
          focusId={focoId}
          glowIds={glowIds}
          litIds={litIds}
          width={canvas.width}
          height={canvas.height}
          home={home}
          focus={focus}
          values={values}
          interactive={modo.tipo !== 'sorteando'}
          onTap={tocar}
        />
      ) : null}

      <Animated.View
        style={[StyleSheet.absoluteFill, homeStyle]}
        pointerEvents={noMapa ? 'box-none' : 'none'}
        testID="mapa-home"
      >
        <View style={[styles.name, { top: insets.top + spacing.sm }]} pointerEvents="none">
          <AppText variant="title">NEXT COUNTRY</AppText>
        </View>
        <View style={[styles.continent, { top: insets.top + spacing.sm }]}>
          <IconButton
            label="Escolher o continente"
            onPress={() => setMenuAberto((aberto) => !aberto)}
            filled
            state={menuAberto ? 'open' : continente === 'todos' ? 'idle' : 'active'}
            testID="mapa-continente"
          >
            <GlobeIcon
              size={22}
              color={
                menuAberto ? colors.picked : continente === 'todos' ? colors.text : colors.accent
              }
            />
          </IconButton>
        </View>
        <View style={[styles.list, { top: insets.top + spacing.sm }]}>
          <IconButton
            label="Abrir a lista de países"
            onPress={() => router.push('/paises')}
            filled
            testID="mapa-lista"
          >
            <List size={22} color={colors.text} />
          </IconButton>
        </View>
        <View style={[styles.draw, { bottom: insets.bottom + spacing.lg }]}>
          <Button
            label="Sortear próximo país"
            onPress={() => router.push('/sortear')}
            icon={(color) => <Shuffle size={22} color={color} />}
            testID="mapa-sortear"
          />
        </View>
      </Animated.View>

      {noMapa && menuAberto ? (
        <Menu
          label="Continente"
          options={OPCOES_DE_CONTINENTE}
          chosen={continente}
          onChoose={escolherContinente}
          onClose={fecharMenu}
          top={insets.top + spacing.sm + MIN_TOUCH + BUTTON_GAP}
          right={spacing.sm + 2}
          width={300}
          testID="menu-continente"
        />
      ) : null}

      {noMapa ? null : (
        <View style={[styles.top, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
          <IconButton
            label={modo.tipo === 'pais' ? 'Voltar ao globo inteiro' : 'Fechar e voltar ao globo'}
            onPress={voltarAoMapa}
            filled
            testID="mapa-voltar"
          >
            {modo.tipo === 'pais' ? (
              <ChevronLeft size={22} color={colors.text} />
            ) : (
              <X size={22} color={colors.text} />
            )}
          </IconButton>
          {modo.tipo === 'sorteado' ? (
            <Pressable
              role="button"
              onPress={() => router.push({ pathname: '/sortear', params: { filtro: modo.filtro } })}
              style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
              testID="mapa-trocar"
            >
              <AppText variant="body" style={styles.pillText}>
                Trocar continente
              </AppText>
            </Pressable>
          ) : null}
        </View>
      )}

      {modo.tipo === 'sorteando' ? (
        <Animated.View
          entering={FadeIn.duration(durations.fade)}
          exiting={FadeOut.duration(durations.fade)}
          style={[styles.drawing, { bottom: insets.bottom + 140 }]}
          pointerEvents="none"
        >
          <AppText variant="title">SORTEANDO…</AppText>
          <AppText variant="body" color={colors.textMuted}>
            {ondeSorteia.charAt(0).toLocaleUpperCase('pt-BR') + ondeSorteia.slice(1)}
          </AppText>
        </Animated.View>
      ) : null}

      {modo.tipo === 'pais' && pais ? (
        <PaisSheet
          key="pais"
          pais={pais}
          vistoEm={vistos.get(pais.id)}
          onMarcar={() => marcarNoCartao(pais.id)}
          onDesmarcar={() => desmarcar(pais.id)}
          onFechar={voltarAoMapa}
        />
      ) : null}
      {modo.tipo === 'sorteado' && pais ? (
        <ResultadoSheet
          key={pais.id}
          pais={pais}
          onMarcar={() => marcarSorteado(pais.id)}
          onSortearOutro={() => sortear(modo.filtro, pais.id)}
        />
      ) : null}

      {completo && noMapa ? (
        <Animated.View
          entering={FadeInUp.duration(350)}
          exiting={FadeOutUp.duration(250)}
          style={[styles.banner, { top: insets.top + spacing.sm }]}
        >
          <Pressable
            role="button"
            accessibilityLabel="Fechar o aviso"
            onPress={() => setCompleto(null)}
            style={styles.bannerBody}
            testID="mapa-completo"
          >
            <Trophy size={28} color={colors.onAccent} />
            <View style={styles.bannerText}>
              <AppText variant="overline" color={colors.onAccent}>
                {progresso.vistos === progresso.total ? 'MUNDO COMPLETO' : 'CONTINENTE COMPLETO'}
              </AppText>
              <AppText variant="heading" color={colors.onAccent}>
                {progresso.vistos === progresso.total
                  ? `Você viu os ${progresso.total} países do mundo.`
                  : `Você viu todos os países da ${nomeDoContinente(completo)}.`}
              </AppText>
            </View>
          </Pressable>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  // As tall as the list button beside it, so the two sit on one line.
  name: { position: 'absolute', left: spacing.xl, height: MIN_TOUCH, justifyContent: 'center' },
  continent: { position: 'absolute', right: spacing.sm + MIN_TOUCH + BUTTON_GAP },
  list: { position: 'absolute', right: spacing.sm },
  draw: { position: 'absolute', left: spacing.xl, right: spacing.xl },
  top: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pill: {
    height: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    justifyContent: 'center',
  },
  pillText: { fontFamily: 'Barlow_500Medium' },
  pressed: { opacity: 0.7 },
  drawing: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: spacing.xs },
  banner: { position: 'absolute', left: spacing.lg, right: spacing.lg },
  bannerBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.accent,
  },
  bannerText: { flex: 1, gap: 2 },
});
