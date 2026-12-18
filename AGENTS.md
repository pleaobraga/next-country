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
- **Target screen:** 360 × 699 dp of room for the app (Samsung S23). `scripts/emulator-s23-screen.sh` gives the emulator the same room.
- Touch targets are at least 48 dp.
- Animations are short, never block touches, and become a plain fade when Android has animations turned off.
- Do not commit keys, keystores, APKs, `dist/`, `android/` or `.cache/`.
- Once a version is on the user's phone, every later one must install over it without losing data:
  same signing key, and schema changes only as new migrations.

## The globe

`src/features/globo/traceCountries.ts` projects the country outlines on the UI thread for every
frame the globe moves, and hands Skia two paths. It reads typed arrays only and allocates nothing;
keep it that way. Shared values are read and written with `.get()` / `.set()` (the React Compiler
lint rule rejects `.value =`).
