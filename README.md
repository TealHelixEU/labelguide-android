# labelguide-android

> **Public copy.** This repository is published without `android/app/google-services.json`, the file of the project's own Firebase project. The build works without that file, with no usage statistics and no push notifications; to have them, add the file of a Firebase project of your own. `.env.example` is left out too: its one setting, `CAP_SERVER_URL`, is read in `capacitor.config.ts`. Where the text says that such a file is checked in, committed or part of this repository, that is true of the project's working repository, not of this copy.

The Capacitor shell of the LabelGuide Android app (application id
`eu.tealhelix.labelguide`). **No app code lives here.** The app is
`../labelguide-app`, built there as a static export into `.next-app/` and
copied into this repository's `www/` by `sync.mjs`. This repository holds
`capacitor.config.ts`, the Android project in `android/` (committed), the
native halves of the plugins, and the icon and splash sources in `assets/`.

How the app itself works, and what is specific to phones: see
`labelguide-app/ARCHITECTURE.md`.

The app is on Google Play:
`https://play.google.com/store/apps/details?id=eu.tealhelix.labelguide`.

## Requirements

- `labelguide-app` checked out beside this repository, with its
  dependencies installed.
- Node 24, yarn 4 through corepack. Always `yarn`, never `npm install`.
- Android Studio with the Android SDK (the project compiles against SDK 36;
  the lowest Android version supported is API 24).

## Commands

| Command | What it does |
| --- | --- |
| `yarn sync` | copies the export that is ALREADY in `../labelguide-app/.next-app` into `www/`, then `cap sync android` |
| `yarn sync:prod` | first rebuilds the export in `labelguide-app` with a fresh production catalogue and the production addresses (`yarn build:app:prod` there), then copies it and runs `cap sync android` |
| `yarn open` | opens the project in Android Studio |
| `yarn run` | builds and starts the app on a connected device or emulator |
| `yarn dev` | live reload: `www/` gets a stub and the shell loads the address in `CAP_SERVER_URL` instead (see below) |

**For a build that goes to Google Play, `yarn sync:prod` is the only command
to use.** Plain `yarn sync` copies whatever export folder is on disk: if the
last `yarn build:app` was made against a development backend, the app you
upload talks to that backend and carries that catalogue. `yarn sync` fails
when there is no export at all, but it cannot tell an old or a development
export from the right one.

## Day to day

```bash
yarn                         # once
# in ../labelguide-app:  yarn snapshot:prod && yarn build:app
yarn sync && yarn run        # the bundled build on a device or emulator
```

Live reload against the app's dev server, from a phone or emulator on the
same network:

```bash
CAP_SERVER_URL=http://<address of your computer>:4046 yarn dev
```

The Android project in `android/` is committed. `npx cap add android` is only
for making it again from nothing; after that, restore what "Build toolchain"
below lists, the App Links intent filter and the entries of
`AndroidManifest.xml`. Icons and splash:
`npx @capacitor/assets generate --android` from `assets/`.

### A local engine from the emulator

The engine address is compiled into the export (`NEXT_PUBLIC_ENGINE_URL` in
`labelguide-app`), so choose it before `yarn build:app`.

- **Emulator: `http://localhost:<engine port>`, together with
  `adb reverse tcp:<engine port> tcp:<engine port>`** (for instance 7546).
  `adb reverse` makes the emulator's own localhost reach your computer.
- **`http://10.0.2.2:<port>` does NOT work**, although it is the emulator's
  usual name for the host computer. The app's page is served from
  `https://localhost`, and the web view refuses plain `http` requests from an
  https page to any host but localhost. (`capacitor.config.ts` does not set
  `allowMixedContent`, and should not.) Plain `http` is allowed in debug
  builds only (`android/app/src/debug/AndroidManifest.xml`); a release build
  is https-only.
- **A real phone on USB**: the same `adb reverse` works.
- The local engine needs the local CMS running, and the catalogue must be
  built with `yarn snapshot:prod` in `labelguide-app`: a development-mode
  snapshot breaks the rich-text pages (the terms step) of an exported build.
- The engine already allows the app's origin (`https://localhost`); its
  `CORS_ORIGINS` is not needed.

## Releasing to Google Play

1. **Raise the version** in `android/app/build.gradle`: `versionCode` by one
   for EVERY upload (Google Play refuses a code it has seen), and
   `versionName` when the version shown to users changes. These two lines are
   the only place the Android version is set. The two shells have carried the
   same version name so far.
2. `yarn sync:prod`. Among its output is a line `build-app: engine=… web=…`
   with the addresses it compiled in: check them.
3. In Android Studio: Build, Generate Signed App Bundle / APK, Android App
   Bundle, signed with the **upload key**. The keystore and its passwords are
   not in this repository (`*.jks`, `*.keystore` and `keystore.properties` are
   ignored by git); whoever publishes the app holds them. Google re-signs the
   bundle with the app signing key it keeps.
4. Upload the `.aab` in Play Console and roll it out there.

After a change of signing key, or for a new debug machine that must open
sign-in links in the app, update the fingerprints in
`labelguide-app/public/.well-known/assetlinks.json`
(`labelguide-app/LINK_VERIFICATION.md`).

## Links that open the app

`android/app/src/main/AndroidManifest.xml` has an App Links intent filter
(`autoVerify`) for the app host. Android verifies it against
`https://<app host>/.well-known/assetlinks.json`. The host is set in four
places that must change together: see "Hosts" in
`labelguide-app/ARCHITECTURE.md`.

## Firebase: usage statistics and push

`android/app/google-services.json` (Firebase project `labelguide`, package
`eu.tealhelix.labelguide`) is committed; the Gradle build applies the
`google-services` plugin when that file exists. `@capacitor-firebase/analytics`
and `@capacitor-firebase/messaging` bring the Firebase libraries in.

- Collection of usage statistics is OFF in `AndroidManifest.xml`
  (`firebase_analytics_collection_enabled` = false) until the shopper allows
  it in the app. The advertising id is not collected, and the manifest removes
  the advertising-id permissions the Firebase library would add.
- The events the app sends are in `labelguide-app/lib/app/analytics.ts`.
  To watch them: `adb shell setprop debug.firebase.analytics.app eu.tealhelix.labelguide`,
  then Firebase console, DebugView.
- Push notifications are sent by the engine through Firebase Cloud Messaging
  (its `FCM_SERVICE_ACCOUNT` setting).

## Build toolchain

Three things differ from the stock Capacitor template and must be kept when
the `android/` project is created again from it:

- `android/gradle/wrapper/gradle-wrapper.properties` names the Gradle version
  (9.9.2 at the time of writing; read the file). The template's older Gradle
  cannot run on the Java 25 runtime that current Android Studio ships.
- `android/build.gradle` names the Android Gradle plugin and the
  `google-services` plugin versions.
- `android/settings.gradle` applies the `foojay-resolver-convention` plugin,
  so Gradle downloads the Java 21 toolchain the Capacitor plugins compile
  with (`android/app/capacitor.build.gradle`).

Terminal build of a debug APK, in `android/` (macOS paths):

```bash
JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" \
ANDROID_HOME=~/Library/Android/sdk ./gradlew assembleDebug
# → app/build/outputs/apk/debug/app-debug.apk
```

## Plugin versions

The versions in `package.json` here must equal those in `labelguide-ios`
and in `labelguide-app`: the JavaScript half of each plugin ships from the
app, the native half from the shells. Raise the three repositories together,
then `npx cap sync android`.

## Licence

Copyright © 2026 Institute of Communication and Computer Systems (ICCS).

LabelGuide is free software, licensed under the European Union Public
Licence, version 1.2 (EUPL-1.2): see [`LICENSE`](LICENSE). It was
developed in the TealHelix project, funded by the European Union under
the Horizon Europe programme (grant agreement No 101136955).

The licence covers the code. The Gradle wrapper (`android/gradlew*`,
`android/gradle/wrapper/`) keeps its own licence, the Apache License
2.0.
