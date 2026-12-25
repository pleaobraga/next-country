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
import type { ContinenteId, Filtro, Pais } from '@/domain/paises';
import { descreverDispensa, descreverMarcacao } from '@/domain/formatos';
import { calcularProgresso, continentesCompletados, type Progresso } from '@/domain/progresso';
import { sortearPais } from '@/domain/sorteio';
import { Globe, useGlobeValues, type Rect } from '@/features/globo/Globe';
import {
  flyTo,
  hold,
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
import { DataDialog } from '@/features/pais/DataDialog';
import { PaisSheet } from '@/features/pais/PaisSheet';
import { ProximoPais } from '@/features/sorteio/ProximoPais';
import { ResultadoSheet } from '@/features/sorteio/ResultadoSheet';
import { usePedidos } from '@/state/PedidosProvider';
import { useSorteio } from '@/state/SorteioProvider';
import { useMarcacao } from '@/state/useMarcacao';
import { useVistos } from '@/state/VistosProvider';
import { colors, durations, radius, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { Aviso } from '@/ui/Aviso';
import { MIN_TOUCH } from '@/ui/layout';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';
import { Menu } from '@/ui/Menu';

import { DicaInicial } from './DicaInicial';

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
const PILL_HEIGHT = 44;
/** How long a marked country keeps the screen before the map comes back, in ms. */
const AFTER_MARK = 750;
/** How long the result opened from the strip takes to come in, in ms: its buttons wait for it. */
const RESULT_OPENING = 500;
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
 * list and the button that draws the next country, under the one drawn last while it was not seen.
 * A country's card and the draw's result come over it.
 */
export function MapaScreen() {
  const insets = useSafeAreaInsets();
  const frame = useSafeAreaFrame();
  const router = useRouter();
  const worlds = useMemo(() => getWorlds(), []);
  const places = useMemo(() => getPlaces(), []);
  const { vistos, mudarData } = useVistos();
  const { marcar, desmarcar, dispensar, desfazer, aviso } = useMarcacao();
  const { proximo, guardarProximo, ultimoContinente } = useSorteio();
  const { assinar } = usePedidos();
  const paisProximo = proximo !== null && !vistos.has(proximo) ? paisPorId(proximo) : undefined;
  // With a next country the globe starts turned to it.
  const values = useGlobeValues(paisProximo);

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
  /** Whether the calendar is over the card. */
  const [trocandoData, setTrocandoData] = useState(false);
  /** Counts the draws and closings, so a spin that ends after the screen moved on is ignored. */
  const vez = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** The continent the last mark completed: celebrated as soon as the map is back. */
  const aComemorar = useRef<ContinenteId | null>(null);
  /** When the strip opened the result, in ms. */
  const abertoEm = useRef(0);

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

  /** Ends the celebration of a continent: the globe, which had come closer, shows whole again. */
  const encerrarAviso = useCallback(() => {
    vez.current++;
    setCompleto(null);
    zoomOut(values);
  }, [values]);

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
      const estaVez = vez.current;
      later(() => {
        if (vez.current === estaVez) encerrarAviso();
        // A card or a draw came over the map: it is the one moving the globe now.
        else setCompleto((atual) => (atual === feito ? null : atual));
      }, CELEBRATION);
    },
    [continente, encerrarAviso, later, values],
  );

  const voltarAoMapa = useCallback(() => {
    vez.current++;
    setTrocandoData(false);
    setModo({ tipo: 'mapa' });
    setFocus(values, false);
    // With a continent picked the globe goes back to it: a country elsewhere would leave only
    // dimmed land in view.
    if (continente === 'todos') {
      hold(values);
      zoomOut(values);
    } else turnTo(values, MIDDLE_OF[continente]);
    showFocus(values, 'none');
    const feito = aComemorar.current;
    aComemorar.current = null;
    if (feito) comemorar(feito);
  }, [comemorar, continente, values]);

  const abrirPais = useCallback(
    (id: string) => {
      const pais = paisPorId(id);
      if (!pais) return;
      vez.current++;
      setMenuAberto(false);
      setTrocandoData(false);
      setFocoId(id);
      setModo({ tipo: 'pais', id });
      setFocus(values, true);
      flyTo(values, pais);
      showFocus(values, 'outline');
    },
    [values],
  );

  const sortear = useCallback(
    (filtro: Filtro) => {
      // Another one than the country already waiting to be watched, on the strip or in the result.
      const pais = sortearPais(SOBERANOS, vistos, filtro, Math.random, proximo ?? undefined);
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
        guardarProximo(pais.id);
        setModo({ tipo: 'sorteado', id: pais.id, filtro });
      });
    },
    [guardarProximo, proximo, values, vistos, voltarAoMapa],
  );

  /** Shows the result of the last draw again, from the strip. */
  const abrirProximo = useCallback(
    (pais: Pais) => {
      vez.current++;
      abertoEm.current = Date.now();
      setMenuAberto(false);
      setFocoId(pais.id);
      setModo({ tipo: 'sorteado', id: pais.id, filtro: ultimoContinente ?? 'todos' });
      setFocus(values, true);
      flyTo(values, pais);
      showFocus(values, 'lit');
    },
    [ultimoContinente, values],
  );
  /** Whether a touch in the result is the second one of the double tap on the strip under it. */
  const resultadoAbrindo = () => Date.now() - abertoEm.current < RESULT_OPENING;

  const fecharMenu = useCallback(() => setMenuAberto(false), []);
  const fecharData = useCallback(() => setTrocandoData(false), []);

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

  /**
   * Marks the country in focus, and keeps the continent this completed, if any, to celebrate.
   * Tells whether it was marked: the second touch of a double tap does nothing.
   */
  const marcarEmFoco = useCallback(
    (id: string): boolean => {
      const depois = calcularProgresso(PAISES, new Map(vistos).set(id, Date.now()));
      if (!marcar(id)) return false;
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      pulse(values);
      aComemorar.current = continentesCompletados(progresso, depois)[0] ?? aComemorar.current;
      return true;
    },
    [marcar, progresso, values, vistos],
  );

  /** Goes back to the map after the mark had its moment, unless the screen moved on by then. */
  const voltarLogo = useCallback(() => {
    const estaVez = ++vez.current;
    later(() => {
      if (vez.current === estaVez) voltarAoMapa();
    }, AFTER_MARK);
  }, [later, voltarAoMapa]);

  const marcarSorteado = useCallback(
    (id: string) => {
      if (!marcarEmFoco(id)) return;
      showFocus(values, 'none');
      voltarLogo();
    },
    [marcarEmFoco, values, voltarLogo],
  );

  /** Marks from the card or from the strip, which stay: the map only comes back to celebrate. */
  const marcarAqui = useCallback(
    (id: string) => {
      if (!marcarEmFoco(id)) return;
      setFocoId(id);
      if (aComemorar.current) voltarLogo();
    },
    [marcarEmFoco, voltarLogo],
  );

  const desmarcarNoCartao = useCallback(
    (id: string) => {
      if (desmarcar(id)) aComemorar.current = null;
    },
    [desmarcar],
  );

  const desfazerMarcacao = useCallback(() => {
    if (!aviso?.dispensado) {
      // The continent the mark completed is not complete any more.
      aComemorar.current = null;
      if (completo) encerrarAviso();
    }
    desfazer();
  }, [aviso, completo, desfazer, encerrarAviso]);

  const tocar = useCallback(
    (id: string | null) => {
      if (modo.tipo === 'sorteando' || modo.tipo === 'sorteado') return;
      if (id !== null && paisPorId(id)) abrirPais(id);
      else if (modo.tipo === 'pais') voltarAoMapa();
    },
    [abrirPais, modo.tipo, voltarAoMapa],
  );

  // A continent completed in the list is celebrated once the globe is back on the screen.
  const agora = useRef({ progresso, noMapa: true, comemorar });
  useEffect(() => {
    agora.current = { progresso, noMapa: modo.tipo === 'mapa', comemorar };
  });
  const aoSair = useRef<Progresso | null>(null);
  useFocusEffect(
    useCallback(() => {
      const feito = aoSair.current
        ? continentesCompletados(aoSair.current, agora.current.progresso)[0]
        : undefined;
      if (feito && agora.current.noMapa) agora.current.comemorar(feito);
      else if (feito) aComemorar.current = feito;
      return () => {
        aoSair.current = agora.current.progresso;
      };
    }, []),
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
  const vistoEm = pais ? vistos.get(pais.id) : undefined;
  const filtroAtual = modo.tipo === 'sorteando' || modo.tipo === 'sorteado' ? modo.filtro : 'todos';
  const ondeSorteia = (
    filtroAtual === 'todos' ? TODOS : CONTINENTES.find((item) => item.id === filtroAtual)!
  ).onde;
  const paisDoAviso = aviso ? paisPorId(aviso.id) : undefined;
  const avisoNaTela =
    aviso && paisDoAviso ? (
      <Aviso
        key={`${aviso.id}-${aviso.dispensado ? 'dispensado' : aviso.visto}`}
        texto={
          aviso.dispensado
            ? descreverDispensa(paisDoAviso.nome)
            : descreverMarcacao(paisDoAviso.nome, aviso.visto)
        }
        onDesfazer={desfazerMarcacao}
      />
    ) : null;

  return (
    <View style={styles.root} onLayout={measureCanvas} testID="mapa-screen">
      {canvas ? (
        <Globe
          low={worlds.low}
          high={worlds.high}
          places={places}
          seen={seen}
          focusId={focoId}
          nextId={paisProximo?.id ?? null}
          glowIds={glowIds}
          litIds={litIds}
          statusBar={insets.top}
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
            onPress={() => router.navigate('/paises')}
            filled
            testID="mapa-lista"
          >
            <List size={22} color={colors.text} />
          </IconButton>
        </View>
        <View
          style={[styles.bottom, { bottom: insets.bottom + spacing.lg }]}
          pointerEvents="box-none"
        >
          {noMapa ? avisoNaTela : null}
          {vistos.size === 0 && !paisProximo && !avisoNaTela ? <DicaInicial /> : null}
          {paisProximo ? (
            <ProximoPais
              key={paisProximo.id}
              pais={paisProximo}
              onAbrir={() => abrirProximo(paisProximo)}
              onMarcar={() => marcarAqui(paisProximo.id)}
              onTirar={() => dispensar(paisProximo.id)}
            />
          ) : null}
          <Button
            label="Sortear próximo país"
            onPress={() => router.navigate('/sortear')}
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
              onPress={() =>
                router.navigate({ pathname: '/sortear', params: { filtro: modo.filtro } })
              }
              // It looks 44 high and takes touches on 48.
              hitSlop={(MIN_TOUCH - PILL_HEIGHT) / 2}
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
          vistoEm={vistoEm}
          onMarcar={() => marcarAqui(pais.id)}
          onDesmarcar={() => desmarcarNoCartao(pais.id)}
          onTrocarData={() => setTrocandoData(true)}
          onFechar={voltarAoMapa}
          aviso={avisoNaTela}
        />
      ) : null}
      {modo.tipo === 'sorteado' && pais ? (
        <ResultadoSheet
          key={pais.id}
          pais={pais}
          onMarcar={() => {
            if (!resultadoAbrindo()) marcarSorteado(pais.id);
          }}
          onSortearOutro={() => {
            if (!resultadoAbrindo()) sortear(modo.filtro);
          }}
        />
      ) : null}

      {trocandoData && modo.tipo === 'pais' && vistoEm !== undefined ? (
        <DataDialog
          quando={vistoEm}
          onSalvar={(quando) => {
            mudarData(modo.id, quando);
            fecharData();
          }}
          onFechar={fecharData}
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
            onPress={encerrarAviso}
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
  bottom: { position: 'absolute', left: spacing.xl, right: spacing.xl, gap: 10 },
  top: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pill: {
    height: PILL_HEIGHT,
    paddingHorizontal: spacing.lg,
    borderRadius: PILL_HEIGHT / 2,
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
