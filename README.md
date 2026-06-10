# reanimated-repro

Minimal reproduction for:
**[Android][New Arch] `Animated.View` becomes invisible after native overlay dismissed — `useSharedValue` reset to initial value by Fabric re-commit**

> Related issue: [software-mansion/react-native-reanimated](https://github.com/software-mansion/react-native-reanimated)

---

## Bug

On Android with New Architecture enabled, any `Animated.View` driven by `useSharedValue` becomes **visually invisible** after a native system overlay (Share sheet, permission dialog, Google Play billing sheet, etc.) is dismissed by tapping outside the overlay (backdrop dismiss).

The shared value itself is **not** reset — `opacity.value` still reads `1` on the JS side. Only the native view's rendered output reverts to the initial value (`opacity: 0`). Tapping the invisible area still registers touch events (layout is intact).

**Only reproduces on release builds.** Debug builds do not show the issue because Hermes in debug mode runs slower, masking the race condition between Fabric's ShadowTree re-commit and Reanimated's UI-thread value propagation.

---

## Environment

|                           |              |
| ------------------------- | ------------ |
| `react-native-reanimated` | `4.3.1`      |
| `react-native-worklets`   | `0.9.0`      |
| `react-native`            | `0.79.x`     |
| `expo`                    | `56.0.x`     |
| `newArchEnabled`          | `true`       |
| Platform                  | Android only |

---

## Steps to Reproduce

1. Build a **release APK** (see build instructions below)
2. Install and open the app
3. Three colored boxes animate in (opacity 0 → 1) — wait ~1s for them to finish
4. Tap **"Open Share Sheet"**
5. When the Android share sheet appears, **tap outside it** (backdrop) to dismiss — do NOT tap any share target
6. Observe the three boxes

**Expected:** Boxes remain visible at full opacity  
**Actual:** Boxes become invisible (opacity = 0 visually), but tapping where they were still works

---

## Build Instructions

### Option A — EAS Build (recommended, no local Android setup needed)

```bash
npm install
npx eas build --profile repro-release --platform android
```

> Requires an Expo account. Run `npx eas login` first.

### Option B — Local build (requires Android Studio + JDK)

```bash
npm install

# Generate native Android folder
npx expo prebuild --platform android --clean

# Build release APK
cd android
./gradlew assembleRelease

or

npx expo run:android --variant release

# APK output:
# android/app/build/outputs/apk/release/app-release.apk
```

Install on device/emulator:

```bash
adb install android/app/build/outputs/apk/release/app-release.apk
```

---

## Why debug builds don't reproduce

In debug mode, Hermes runs with slower JS execution timing. The race condition between Fabric's `shadowTree.commit()` (re-applying React-declared initial props) and Reanimated's UI-thread value propagation resolves in Reanimated's favor — the values are re-applied after the commit. In a release build (optimized Hermes), Fabric's commit lands last, leaving the view at `opacity: 0`.

---

## Root Cause

1. **Trigger:** Native overlay appears → Android calls `onWindowFocusChanged(false/true)` on the host RN Activity
2. **Fabric re-commit:** Window focus change causes Fabric to re-commit its ShadowTree, re-applying the React-declared props to native views. For `Animated.View`, the React-declared opacity is the `useSharedValue(0)` initial value — Reanimated bypasses React's render cycle, so Fabric has no knowledge of the current animated value
3. **No re-sync:** Reanimated does not subscribe to Fabric re-commit events and does not re-flush current shared values back to native views after the re-commit

**Note:** `AppState` does NOT change in this scenario — Google Play Billing v6+ (and the Android Share sheet on some devices) uses an overlay that does not trigger `onPause()` on the host Activity, so `AppState` listeners are not a viable workaround.
