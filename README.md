# Next Country

An Android app (Expo / React Native, TypeScript) that keeps track of the countries you have
already watched videos about, on a globe, and draws the next one to watch.

- The **Mapa** tab is a globe: drag to turn it, pinch to zoom. Countries already seen are amber.
- **Países** lists every country; **Vistos** lists the ones already seen, newest first.
- **Sortear próximo país** spins the globe and stops on a country not seen yet, from the continent you choose.

Everything is stored on the phone. The interface is in Brazilian Portuguese.

## Status

Under construction. What exists today: the project skeleton, the three tabs, the app icon and the
globe with a temporary panel that measures how smoothly it moves.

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
| `pnpm world` | Rebuilds the country outlines in `src/data/` from Natural Earth |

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
- `src/features/`: the screens, by area (`mapa`, `globo`, `lista`, …).
- `src/data/`: the generated country outlines.
- `src/theme/`, `src/ui/`, `src/navigation/`: colours and type, shared components, the tab bar.
- `scripts/`, `plugins/`: build helpers and the config plugin for release signing.

## Data

Country outlines come from [Natural Earth](https://www.naturalearthdata.com/) (public domain).
