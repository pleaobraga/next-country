# Cleaner screens: implementation plan

**Goal:** The first screen shows only the globe, a list button and the draw button; one list
screen with two icon menus replaces the Países and Vistos tabs.

**Architecture:** The tab navigator goes; `app/` holds three stacked routes (`index`, `paises`,
`sortear`). `PaisesScreen` gains the two filters and shows the progress above the seen countries.
`MapaScreen` computes the globe's home box from the screen frame.

**Tech stack:** Expo Router stack, React Native, react-native-svg (continent silhouettes),
lucide-react-native, Reanimated, Jest with Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-19-telas-limpas-design.md`

## Global constraints

- No visible scroll bar; touch targets at least 48 dp; nothing over Android's navigation buttons.
- Interface text in Brazilian Portuguese; code, comments and commits in English.
- Shut the emulator down before the tests and before every commit. Never `--no-verify`.
- No schema change.

## Review focus

- A menu left open when the other menu button is pressed: only one shows.
- Android back with a menu open closes the menu, not the list.
- "Só os vistos" with nothing marked: the explanation shows, without a "MAIS RECENTES" label.
- A territory marked as seen shows among the seen, and does not change the total.
- A search that finds nothing among the seen says so, without the progress block.

## Task 1: continent silhouettes

**Files:** create `scripts/build-continent-icons.mjs`, `src/data/continent-shapes.json`,
`src/features/lista/ContinenteIcon.tsx`; modify `package.json` (`world` script).

**Produces:** `ContinenteIcon({ id: ContinenteId, size?: number, color: string })`;
`continent-shapes.json` is `Record<ContinenteId, string>`, path data in a 96 × 96 box.

- [ ] Write the script: per continent, the rings whose middle falls in its window, scaled to the
      box, rounded to whole units.
- [ ] Run `pnpm world`; check the six keys exist.

## Task 2: menus

**Files:** create `src/ui/Menu.tsx`, `src/ui/MenuButton.tsx`.

**Produces:**

- `MenuButton({ label, state: 'idle' | 'active' | 'open', onPress, children, testID })`, 48 × 48.
- `Menu<T extends string>({ label, options: { id: T; label: string; icon: (color) => ReactNode }[],
chosen: T, onChoose, onClose, top, right, width, testID })`. Options have
  `testID={`${testID}-${id}`}`; the backdrop has `testID="menu-fundo"`.

Covered by the list tests of task 3.

## Task 3: the single list

**Files:** modify `src/features/lista/PaisesScreen.tsx`, `PaisRow.tsx`, `lists.test.tsx`; move
`src/features/mapa/Resumo.tsx` and `Continentes.tsx` to `src/features/lista/`; delete
`VistosScreen.tsx`, `ContinenteChips.tsx`.

- [ ] Tests first, in `lists.test.tsx`:
  - `lists the 195 countries in alphabetical order, with the seen ones checked`
  - `searches without minding accents and finds territories by name`
  - `filters by continent from its menu` (`lista-continente`, `menu-continente-oceania`, count
    `14 PAÍSES · ORDEM ALFABÉTICA`, menu gone)
  - `closes a menu touched outside` (`menu-fundo`)
  - `takes the country touched to the map` (`router.back`)
  - `goes back from the arrow`
  - `shows only the seen countries, the latest first, under the total and the six continents`
    (`lista-mostrar`, `menu-mostrar-vistos`; `resumo-vistos` is `2`; `continente-asia` has
    `1 de 47`; rows are Japão then Brasil)
  - `explains what to do while nothing is marked`
  - `hides the progress while searching among the seen`
  - `filters the seen by continent`
- [ ] Run them: they fail.
- [ ] Implement. `PaisRow` shows a calendar icon and the short date; its accessibility label
      keeps "visto em". `Continentes` shows `ContinenteIcon` before each name.
- [ ] Run them: they pass. Commit.

## Task 4: the first screen

**Files:** modify `src/features/mapa/MapaScreen.tsx`, `MapaScreen.test.tsx`.

- [ ] Tests first: `shows only the globe, the list button and the draw button` (absent:
      `NEXT COUNTRY`, `POR CONTINENTE`, `Já vi`, `resumo-vistos`, `mapa-buscar`);
      `opens the continent screen from the draw button and the list from its button`
      (`router.push('/paises')`); the globe test fires only the screen's layout; the card tests stop
      reading the count.
- [ ] Implement (the overhang was dropped later: `home` is as wide as the screen):
      `HOME_OVERHANG = 60`, `DRAW_ROOM = 84`,
      `home = { x: -HOME_OVERHANG, y: insets.top, width: frame.width + 2 * HOME_OVERHANG,
height: frame.height - insets.top - insets.bottom - DRAW_ROOM }`; a filled `IconButton`
      `mapa-lista` at the top right; the draw button anchored `insets.bottom + 16` from the bottom.
- [ ] Run the tests: they pass. Commit.

## Task 5: no tabs

**Files:** create `app/index.tsx`, `app/paises.tsx`; delete `app/(tabs)/`, `src/navigation/`;
modify `app/_layout.tsx` (`index`, `paises` with `slide_from_right`, `sortear`),
`src/ui/layout.ts`, `README.md`, `AGENTS.md`.

- [ ] `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test`. Commit.

## Verification

On the emulator: the first screen, the list in both modes, both menus, a search, a country touched
in the list (the globe flies to it), a draw, and Android's back on every screen.
