# FitAI Wearables — Phase 0 Audit Report

**Phase:** Phase 0 — Read-only project audit  
**Date:** 2027-01-02  
**Scope:** Android Health Connect integration feasibility. No application or native configuration changes were made.

## Project configuration inspected

- `package.json` and `package-lock.json`
- `app.json` and `tsconfig.json`
- Expo Router root and tab layouts
- Existing theme and storage services
- Android manifest, Gradle files, wrapper settings, and native app source layout
- Existing Health Connect package documentation and versioned 5.x API documentation

## Existing architecture findings

- This is an Expo Router TypeScript application. `src/app/_layout.tsx` provides the app stack and theme; `src/app/tabs/_layout.tsx` defines the five visible tabs.
- The project declares Expo `~57.0.34`, React Native `0.86.3`, React `19.2.3`, and TypeScript `~6.0.3`. The lockfile agrees with the direct dependency versions. The app enables React Native's New Architecture in `android/gradle.properties`.
- A generated Android project is present. The Android application ID and namespace are `com.vivek.rsr.FitAI`; they must remain unchanged. Kotlin `MainActivity.kt` and `MainApplication.kt` are present.
- The app already uses `@react-native-async-storage/async-storage` `2.2.0` for preferences and local queues. No new storage dependency appears necessary for a later device-only cache phase.
- Theme colors and shared themed components are under `src/constants/` and `src/components/`. Existing tab routes are under `src/app/tabs/`.
- App lifecycle handling is already used by the posture workout flow through React Native `AppState`; Expo Router focus hooks are used by several tabs. These provide existing patterns for a later foreground/resume refresh.
- The main Android manifest currently declares camera, internet, storage, audio, system-alert, biometric, and vibration permissions. No Health Connect permissions or rationale metadata are currently configured.
- The resolved manifest in the existing Android build reports `minSdkVersion=24`. Gradle values are supplied through Expo's generated project configuration. The app uses the Expo config plugin list for Expo Router, splash screen, secure store, and MediaPipe Pose.
- MediaPipe Pose is installed as `@yosefsabag/mediapipe-pose` and has an Expo config plugin. No Health Connect library is currently installed.

## Health Connect compatibility findings

### Recommendation

Use **`react-native-health-connect@5.2.0`** as the candidate dependency, pinned to that exact version during Phase 1 after resolving the Android minimum-version decision below.

The library's 5.x documentation describes the TypeScript API needed for availability checks, initialization, permission requests/status, settings, and record reads. The 5.x line supports React Native 0.76+ with the New Architecture; FitAI uses React Native 0.86.3 and has the New Architecture enabled. The 6.x line requires React Native 0.89+, so it is not compatible and must not be selected. The project has no iOS target in scope, and this Android-only library does not require adding HealthKit code.

The package includes TypeScript declarations and an Expo config plugin. Expo Go cannot load it; FitAI's Android development build is the appropriate runtime. For Expo projects, the library documentation lists `expo-build-properties` as an additional config plugin dependency and requires `minSdkVersion=26`. The project currently resolves to API 24, creating a device compatibility change: Android API 24–25 devices would no longer meet the app's minimum. This needs the user's approval before Phase 1 makes that configuration change.

### Required dependencies and native integration

- `react-native-health-connect@5.2.0` (candidate, exact pin)
- `expo-build-properties` (installed with the Expo SDK-compatible version if the minimum-version change is approved)
- Add the built-in `react-native-health-connect` config plugin and the `expo-build-properties` configuration for Android minimum API 26 to `app.json`.
- A native rebuild is required because this is a native module and the plugin configures Android manifest metadata. Use the existing development build workflow. Do not use `expo prebuild --clean`.
- The project is already on the New Architecture. The Expo integration documented for this package handles its permission delegate, so no manual `MainActivity.kt` edit is currently recommended. Confirm this against the installed 5.2.0 package before implementing.
- The native package can be discovered through React Native/Expo autolinking. No custom Kotlin bridge is proposed.

### Read-only permission declarations to add in a later phase

Declare only the Android read permissions needed for the agreed metrics, preserving all current declarations:

- `android.permission.health.READ_HEART_RATE`
- `android.permission.health.READ_OXYGEN_SATURATION`
- `android.permission.health.READ_STEPS`
- `android.permission.health.READ_ACTIVE_CALORIES_BURNED`
- `android.permission.health.READ_DISTANCE`
- `android.permission.health.READ_SLEEP`
- `android.permission.health.READ_EXERCISE`

No write permissions or background-read permission are required by the confirmed scope. Runtime permission prompts should happen in the later connection flow, not at install/initialization time. The Health Connect provider is built into Android 14+; on Android 13 and earlier, users may need the Health Connect app installed or updated. Availability must be checked at runtime.

### API and data model direction

The versioned 5.x API documents `getSdkStatus`, `initialize`, `requestPermission`, `getGrantedPermissions`, `readRecords`, `aggregateRecord`, and Health Connect settings methods. Relevant record types include `HeartRate`, `OxygenSaturation`, `Steps`, `ActiveCaloriesBurned`, `Distance`, `SleepSession`, and `ExerciseSession`. Phase 3 should confirm the exact exported 5.2.0 declarations and record shapes from the installed package before implementing reads. It should preserve Health Connect source metadata and timestamps, and distinguish individual samples from aggregates.

## Proposed implementation architecture

- `src/features/wearables/`: normalized types, Health Connect adapter/service, permission helpers, and local cache service, kept outside `src/app/`.
- `src/app/wearables.tsx`: dedicated Expo Router screen (or a route nested under the existing tab group if routing inspection in Phase 2 favors that location).
- Existing `AsyncStorage` for a versioned device-only cache key and last successful sync timestamp; no backend or CoachAI integration.
- Existing theme context and themed UI components for the screen.
- A small lifecycle-aware hook/service for deduplicated foreground synchronization in Phase 6.
- Add a navigation entry after inspecting existing screen entry points in Phase 5; no tab restructuring is needed.

These are proposals only; none were created in Phase 0.

## Risks and limitations

1. **Android minimum version:** the current generated app resolves to API 24, while Health Connect requires API 26. Raising the minimum excludes API 24–25 devices. Phase 1 must not change this silently. If maintaining those Android versions is required, the React Native wrapper cannot be safely added under its documented requirements without an alternative implementation decision.
2. **Generated native project:** plugin application requires native manifest changes and a rebuild. Because this repository has an existing native project and custom MediaPipe integration, any non-clean prebuild result must be inspected carefully. Preserve all existing native permissions and package identifiers. No destructive regeneration is appropriate.
3. **Build properties compatibility:** `expo-build-properties` must be resolved at the Expo SDK 57-compatible version. Do not change Expo, React Native, Kotlin, Gradle, or Android Gradle Plugin versions to accommodate Health Connect.
4. **Device/vendor coverage:** FitAI can only read records that a companion app or another source actually writes to Health Connect and that the device/provider supports. Brand names do not guarantee metric availability.
5. **Store release:** Google Play distribution requires a Health Connect data-access declaration and review. This is separate from local development testing and should be planned before public release.
6. **Physical-device behavior:** no Health Connect test was run in this read-only phase. Device/OS/provider-specific availability remains unverified.
7. **Privacy:** readings must remain device-only and must not be logged or sent to existing backend services. The existing app has unrelated backend flows; wearable code should remain isolated from them.

## Files inspected

- `fitAI/AGENTS.md`
- `fitAI/package.json`
- `fitAI/package-lock.json`
- `fitAI/app.json`
- `fitAI/tsconfig.json`
- `fitAI/src/app/_layout.tsx`
- `fitAI/src/app/tabs/_layout.tsx`
- `fitAI/src/constants/theme.ts`
- `fitAI/src/constants/themecontext.tsx`
- `fitAI/src/features/posture-detection/services/postureWorkoutService.ts`
- `fitAI/android/app/src/main/AndroidManifest.xml`
- `fitAI/android/app/build.gradle`
- `fitAI/android/build.gradle`
- `fitAI/android/gradle.properties`
- `fitAI/android/settings.gradle`
- `fitAI/android/app/src/main/java/com/vivek/rsr/FitAI/MainActivity.kt`
- `fitAI/android/app/src/main/java/com/vivek/rsr/FitAI/MainApplication.kt`

## External compatibility references

- [React Native Health Connect 5.x Get started](https://matinzd.github.io/react-native-health-connect/docs/5.x/get-started) — React Native/New Architecture and minimum Android API requirements; Expo plugin and rebuild guidance.
- [React Native Health Connect README](https://github.com/matinzd/react-native-health-connect/blob/main/README.md) — 5.x versus 6.x React Native compatibility and Expo integration guidance.
- [React Native Health Connect 5.x Permissions](https://matinzd.github.io/react-native-health-connect/docs/5.x/permissions) — Health Connect permission names and record-to-permission mapping.
- [React Native Health Connect 5.x API overview](https://matinzd.github.io/react-native-health-connect/docs/5.x/api/overview) — supported methods.
- [React Native Health Connect on npm](https://www.npmjs.com/package/react-native-health-connect?activeTab=versions) — published versions; 5.2.0 is the current 5.x candidate identified in the version history.

## Phase 0 confirmation

**No existing application, dependency, lockfile, Android, or configuration file was modified.** The only file created is this required Phase 0 report.

## What We Achieved in This Phase

- Verified FitAI's actual Expo, React Native, React, TypeScript, Android, navigation, storage, theme, and native-module setup.
- Identified `react-native-health-connect@5.2.0` as the compatible 5.x candidate and ruled out 6.x for React Native 0.86.3.
- Identified all required read permission declarations, the native rebuild requirement, and the existing Android minimum API conflict.
- Proposed an implementation layout that reuses existing routing, theme, lifecycle, and AsyncStorage conventions while keeping wearable records on-device.

## What Remains

- Resolve whether the Android minimum may move from API 24 to API 26. Phase 1 cannot safely proceed with the documented package while API 24–25 support must be retained.
- After that decision and explicit approval of Phase 0, verify the exact 5.2.0 package metadata/types locally, install only SDK-compatible dependencies, apply non-destructive native configuration, and run the Phase 1 checks.

## Next Phase Objective

**Phase 1 — Health Connect native integration:** install and configure the verified 5.x package, preserve existing Android configuration, confirm native autolinking/initialization, and run TypeScript and Android build checks. Phase 1 begins only after approval.
