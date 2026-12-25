# Next Country

An Android app (Expo / React Native, TypeScript) that keeps track of the countries you have
already watched videos about, on a globe, and draws the next one to watch.

- The first screen is the app name, a globe and two buttons: drag to turn it, pinch or double tap to zoom, tap
  a country to open its card and mark it as seen. Seen countries are amber.
- **Sortear próximo país** asks for a continent (or all of them, starting from the last one picked),
  spins the globe and stops on a country not seen yet. That country stays on the first screen, in a
  strip over the button and in white on the globe, until it is marked, another one is drawn, or the
  strip is dragged to a side or closed with its X: then it goes back to the draw, unseen.
- Marking takes one touch, on the globe's card, on the strip or on the circle of a row in the list,
  and can be undone for a few seconds. The card's date opens a calendar, for a country seen before.
- The list button opens the countries: a search (by name, by other names as "Holanda", or by
  capital) and two icon menus, one for every country or only the seen ones, one for the continent. Over the seen ones, newest first, sits the progress:
  how many of the 195 countries were seen, in all and by continent. Touching a country flies the
  globe to it, and the list comes back as it was left.
- Animations: the globe spinning for the draw, a country lighting up when it is marked, the
  flight to a country, the seen countries lighting up one by one when the app opens, and a notice
  when a continent is completed. They follow Android's "remove animations" setting.

The 195 countries are the 193 members of the UN, the Vatican and Palestine. Territories and
places such as Taiwan, Kosovo or Greenland are on the globe and can be marked, but are not
counted and are never drawn.

Everything is stored on the phone. The interface is in Brazilian Portuguese.

## Status

Version 0.1.0: everything above works. Not done yet: a release signed with the app's own key.

## Requirements

Node 20 or newer, pnpm, JDK 17 and the Android SDK (platform 36). Check with:

```bash
bash scripts/check-env.sh
```

## Commands

| Command | What it does |
| --- | --- |
| `pnpm install` | Installs the dependencies |
| `pnpm android` | Builds the development app and opens it on the emulator or a connected phone |
| `pnpm test` | Jest |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript |
| `pnpm format` | Prettier |
| `pnpm icons` | Rebuilds the icon PNGs in `assets/` from the SVGs in `assets/icon-src/` |
| `pnpm world` | Rebuilds the country outlines and the country list in `src/data/` |
| `pnpm drizzle-kit generate --name <name>` | Writes a new database migration after `src/db/schema.ts` changes |

`bash scripts/emulator.sh` starts the emulator and `bash scripts/emulator-s23-screen.sh` gives it
the same room for the app as a Samsung S23 (360 × 699 dp).

## Building the APK

`bash scripts/build-apk.sh` writes `dist/next-country-<version>.apk`. It signs with the key named
by the `NEXTCOUNTRY_UPLOAD_STORE_FILE`, `NEXTCOUNTRY_UPLOAD_STORE_PASSWORD`,
`NEXTCOUNTRY_UPLOAD_KEY_ALIAS` and `NEXTCOUNTRY_UPLOAD_KEY_PASSWORD` properties in
`~/.gradle/gradle.properties`. Without them it refuses to build, unless
`NEXTCOUNTRY_ALLOW_DEBUG_SIGNING=1` is set (debug signature: fine for the emulator, and an app
signed that way cannot later be updated by one signed with the release key).

`bash scripts/install-apk.sh <ip:port>` installs the newest APK on a phone over wireless debugging.

## Layout

- `app/`: the routes (Expo Router). Each file only points at a screen in `src/`.
- `src/features/`: the screens, by area: `mapa` (the first screen, with the globe), `globo`
  (drawing, touch and animations of the globe), `pais` (a country's card), `sorteio` (the
  continent screen and the result) and `lista` (the list of countries and the progress).
- `src/domain/`: pure rules, unit-tested: the draw, the progress, the search, the calendar, the
  formats.
- `src/db/`, `drizzle/`: the SQLite tables (Drizzle) and their migrations.
- `src/state/`: the seen countries in memory, what the draw remembers, the place of the list, marks
  with their undo, and the requests other screens make to the map.
- `src/data/`: the generated country outlines, country list and continent silhouettes.
- `src/theme/`, `src/ui/`: colours and type, shared components.
- `src/navigation/`: where a link into the app leads (always the globe).
- `scripts/`, `plugins/`: build helpers and the config plugins for release signing, for the
  permissions the release leaves out (it asks for none but vibration) and for the dark button bar.

## Data

Country outlines, populations and capitals come from [Natural Earth](https://www.naturalearthdata.com/)
(public domain). UN membership, regions, languages and flags come from the
[world-countries](https://github.com/mledoze/countries) package; country and language names in
Portuguese are the ones Node has for `pt-BR`. `pnpm world` regenerates `src/data/` from them.

## Database migrations

The app keeps two tables: `paises_vistos`, and `preferencias` for the little it remembers (the next
country and the last continent). To change the schema, edit `src/db/schema.ts` and run
`pnpm drizzle-kit generate --name <name>`: it adds a migration under `drizzle/`, applied when the
app opens. Never edit a migration that was already installed on a phone.
