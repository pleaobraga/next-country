# A continent picked on the first screen: implementation plan

**Goal:** A globe button on the first screen opens the continent menu; a picked continent faces
the viewer and the countries outside it are dimmed.

**Architecture:** `MapaScreen` holds the pick in state and asks the globe for two things: a turn
(`turnTo` in `motion.ts`) and a dim (`dim` shared value plus the `litIds` prop of `Globe`). The
globe draws one more path, the sphere with the lit countries cut out, over the land.

**Tech stack:** React Native, Skia, Reanimated, lucide-react-native, Jest with Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-19-continente-no-globo-design.md`

## Global constraints

- Touch targets at least 48 dp; nothing over Android's navigation buttons; no visible scroll bar.
- The frame worklet reads typed arrays only. Shared values use `.get()` / `.set()`.
- Interface text in Brazilian Portuguese; code, comments and commits in English.
- Shut the emulator down before the tests and before every commit. Never `--no-verify`.

## Review focus

- "Todos os continentes" after a continent: the dim fades out, it does not blink off (the lit
  list must outlive the pick).
- The dim is gone under a country's card and during the draw, and back afterwards.
- Android back with the menu open closes the menu and leaves the app open.
- A draw asked for while the menu is open: the menu does not stay over the spin.

## Task 1: the shorter turn

**Files:** modify `src/features/globo/motion.ts`; create `src/features/globo/motion.test.ts`.

**Produces:** `shorterTurn(current: number, target: number): number` (radians, within ±π);
`turnTo(values, place: { lon: number; lat: number })` (degrees; zoom back to 1);
`setDim(values, on: boolean)`.

- [ ] Test first: `shorterTurn` goes 20° forward from 350° to 10°, 20° back the other way, and
      keeps the turns already made (from 730° to 20° is +10°).
- [ ] Run: fails. Implement; `flyTo` uses `shorterTurn`. Run: passes.

## Task 2: the dim on the globe

**Files:** modify `src/features/globo/Globe.tsx`.

**Produces:** `GlobeValues.dim` (0 to 1) and the prop `litIds: readonly string[]` (empty: nothing
is dimmed).

- [ ] In the frame worklet, when `dim > 0` and there are lit countries: a path with the sphere's
      circle and the lit countries, even-odd. Drawn after the seen dots, in the sea's colour, at
      `dim × 0.62 × (1 − focusT)`.
- [ ] `pnpm typecheck`, and the existing globe tests still pass.

## Task 3: the button and the menu

**Files:** modify `src/features/mapa/MapaScreen.tsx`, `MapaScreen.test.tsx`,
`src/ui/IconButton.tsx`, `src/features/lista/PaisesScreen.tsx`; create
`src/features/lista/opcoesDeContinente.tsx`.

**Produces:** `OPCOES_DE_CONTINENTE: readonly MenuOption<Filtro>[]`, used by both screens;
`IconButton` takes `state?: 'idle' | 'active' | 'open'` (it reports `selected` and `expanded`).

- [ ] Tests first, in `MapaScreen.test.tsx`:
  - `picks a continent from the globe button's menu and marks the button` (`mapa-continente`,
    `menu-continente-europa`; the menu closes; the button is selected)
  - `goes back to every continent` (`menu-continente-todos`; the button is not selected)
  - `closes the continent menu touched outside` (`menu-fundo`)
  - the first test also expects the button `Escolher o continente`.
- [ ] Run: fail. Implement: state `continente` (the pick) and `iluminado` (the last continent
      picked, which keeps the lit list during the fade out). Run: pass. Commit.

## Verification

On the emulator: each continent from the menu (the globe turns and the rest dims), "Todos os
continentes", a country touched outside the picked continent, a draw with a continent picked,
Android's back with the menu open.
