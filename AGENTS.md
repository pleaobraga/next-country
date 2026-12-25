# AGENTS.md

Context for coding agents working on Next Country.

## What this is

An Android app, written in Expo / React Native and TypeScript, that marks the countries the user
has already watched videos about on a globe and draws the next one. One user; all data stays on
the phone. The interface is in Brazilian Portuguese; code, comments and commit messages are in English.

## Hard rules

- **Mockups before any visible change.** The user validates screens, the icon and animations
  before they are built. Do not change visible behaviour on your own.
- **Never use `--no-verify`.** The pre-commit hook runs `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test`.
- **Shut the emulator down before running the tests and before every commit**: with it on, tests can hit their timeout.
- **No visible scroll bar on any screen** (`showsVerticalScrollIndicator={false}`, or the horizontal one).
- **Nothing sits over the Android navigation buttons**: a sheet anchored to the bottom adds the bottom inset to its padding.
- The button bar is dark by `plugins/withDarkNavigationBar.js`, and `Globe` shades the top for the clock.
- **Target screen:** 360 × 699 dp of room for the app (Samsung S23). `scripts/emulator-s23-screen.sh` gives the emulator the same room.
- Touch targets are at least 48 dp.
- Animations are short, never block touches, and become a plain fade when Android has animations turned off.
- Do not commit keys, keystores, APKs, `dist/`, `android/` or `.cache/`.
- Once a version is on the user's phone, every later one must install over it without losing data:
  same signing key, and schema changes only as new migrations.

## The globe

- `src/features/globo/traceCountries.ts` projects the country outlines on the UI thread for every
  frame the globe moves; `Globe.tsx` hands them to Skia as a few paths (land, seen, the country
  in focus, a continent being celebrated, and dots for countries too small to draw). The worklets
  read typed arrays only; keep it that way.
- Shared values are read and written with `.get()` / `.set()` (the React Compiler lint rule
  rejects `.value =`).
- `hitTest.ts` finds the country under a touch, on the JS thread, from the detailed outlines. Zoomed
  in, a touch by the dot of a tiny country (the Vatican) means it, not the country around it.
- `motion.ts` holds every animation of the globe. Movement uses Reanimated's default, which jumps
  to the end when Android has animations off; only fades are marked `ReduceMotion.Never`. A
  `withDelay` that comes first in a `withSequence` starts from the wrong value: wait with a
  `withTiming` step instead.
- The first screen (`MapaScreen`) keeps one canvas the size of the screen. The globe rests in a
  box as wide as the screen (`home`, worked out from the screen's frame), so all of it shows, and moves to the top
  (`focus`) for a country's card and for the draw; `focusT` goes from 0 to 1 between the two.
- There are no tabs: `app/` is a stack of the globe, the list (`paises`) and the continent
  picker (`sortear`). Nothing permanent goes on the first screen besides the app name, its buttons and
  the strip of the next country (`ProximoPais`), which leaves once that country is seen or put aside
  (dragged to a side, or its X).
- The next country is white on the globe (`nextId`), apart from the country in focus (`focusId`).

## Double taps

A second touch lands on whatever took the place of what the first one touched. So screens open
with `router.navigate` (`push` would open two), the buttons that lie under that finger wait for the
screen to slide in (`useOpening`), and so does the "Desfazer" of a notice. Every mark and unmark goes
through `useMarcacao`, as does putting the next country aside. It offers the undo and ignores a second change of the same country for a
second: re-marking would lose the date it had.

## Text

- Country names go through `BigName`, which picks the size with `fitName` so no word breaks:
  `adjustsFontSizeToFit` only counts lines and broke long words in two. Android does not break a line
  at a hyphen: "Guiné-Bissau" is one word.
- A round background that comes and goes is mounted with its colour (`DataDialog`): Android draws a
  square when only the colour changes.
- Android's text size goes up to 2 times: no fixed width or height around text without using `fontScale`.

## Data and state

- `pnpm world` writes `src/data/world-*.json` (outlines) and `src/data/countries.json` (names,
  other names, continent, capital, population and its year, languages, flag, position). Ids are Natural Earth's `ADM0_A3`.
  A test checks that exactly 195 entries count (`soberano`). Corrections to the sources go in
  `scripts/build-countries.mjs`, never in the generated file.
- Seen countries live in the `paises_vistos` table (`src/db/`), read once into `VistosProvider`. The
  next country and the last continent live in `preferencias`, read into `SorteioProvider`.
- The list's search, filters and scroll live in memory (`ListaProvider`), only while the app is open.
  Other screens ask the map for something (show a country, draw one) through `PedidosProvider`.
- Screen tests render with `src/testing/renderWithProviders.tsx` and replace expo-router with
  `src/testing/router.ts`.
