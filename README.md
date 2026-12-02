# Dotyear

Track days: habits (days since, streaks) and days spent per country against
limits or goals. Mobile app (Expo) and web app (TanStack Start, SPA only),
sharing all logic.

Built from [create-t3-turbo](https://github.com/t3-oss/create-t3-turbo), with
the server parts (tRPC, auth, database, Next.js) removed.

## Layout

```text
apps
  ├─ mobile   Expo (React Native) app, Android release builds in CI
  └─ web      TanStack Start in SPA mode, builds to static files
packages
  ├─ core     shared logic, plain TypeScript, used by both apps
  └─ ui       web UI components (shadcn/ui)
tooling       shared eslint, prettier, tailwind and tsconfig
```

Rendering lives in the apps. Everything else goes in `packages/core` so both
apps use the same code.

## Development

Everything runs inside the Nix dev shell (Node 22, pnpm, JDK 17, Android SDK,
NDK and CMake):

```bash
nix develop
pnpm install
pnpm dev:web        # web app on http://localhost:3001
pnpm dev:mobile     # Expo dev server
pnpm android        # build and run the mobile app on a device or emulator
```

Checks: `pnpm lint`, `pnpm format`, `pnpm typecheck`.

## Web app as static files

```bash
nix build .#web     # result/ holds index.html and assets/
```

Serve `result/` with any web server and send unknown paths to `index.html`
(client-side routing). Other flakes can use it as `dotyear.packages.<system>.web`.

When `pnpm-lock.yaml` changes, the `hash` in `flake.nix` (`fetchPnpmDeps`) must
be updated. Set it to `pkgs.lib.fakeHash`, run `nix build .#web`, and copy the
hash from the error. CI builds this package, so a stale hash fails CI.

## Android release

`.github/workflows/android-release.yml` runs on every push to `master`: checks,
a signed release APK, and a GitHub release `v1.0.<run number>` with
`dotyear.apk` attached. Install it directly, or add this repository to
[Obtainium](https://github.com/ImranR98/Obtainium) for updates.

It needs four repository secrets:

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | the keystore file, base64 encoded |
| `ANDROID_KEYSTORE_PASSWORD` | keystore password |
| `ANDROID_KEY_ALIAS` | key alias |
| `ANDROID_KEY_PASSWORD` | key password |

Create a keystore once and keep it safe; every future update must be signed
with the same key:

```bash
keytool -genkeypair -v -keystore dotyear.keystore -alias dotyear \
  -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 dotyear.keystore   # value for ANDROID_KEYSTORE_BASE64
```

Local release build (signed with the debug key unless the `ANDROID_KEYSTORE_*`
variables are set):

```bash
pnpm android:release
# apps/mobile/android/app/build/outputs/apk/release/app-release.apk
```
