# The improvements of the test round: implementation plan

**Spec:** `docs/superpowers/specs/2026-12-25-melhorias-design.md`

Tests come first in every task, and each task is one commit.

- [x] **1. What is remembered.** `preferencias` table and repository; `SorteioProvider` (next country,
      last continent); `VistosProvider` marks with a given time and changes a date; `useMarcacao`
      marks, unmarks and undoes, guarding against double taps.
- [x] **2. The next country on the first screen.** `Aviso` (the notice with the undo), `ProximoPais`
      (the strip), the country in white on the globe, `Sheet` with room above it for the notice.
- [x] **3. The list.** The circle marks; other names (`outros`, written by `build-countries.mjs`) and
      capitals in the search, with the reason on the row; the X; `ListaProvider` keeps the place.
- [x] **4. The date and the population's year.** `src/domain/calendario.ts`, `DataDialog`,
      `populacaoEm` in the country data.
- [x] **5. The draw's continent, the first-use hint, the land's colour and Android's bars**
      (`plugins/withDarkNavigationBar.js`, the shade in `Globe`).
- [x] **6. Checks.** The whole test run with the emulator off, then every item on the emulator with a
      release build, over the data of the version before it.
