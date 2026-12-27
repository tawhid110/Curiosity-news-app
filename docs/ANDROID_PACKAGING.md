# Curiosity — Android Packaging & Google Play Release Guide

## 1. Packaging Strategy: Trusted Web Activity (TWA) vs. Capacitor

Curiosity is architected as an offline-first Progressive Web App (PWA) with zero account walls, zero native tracking SDKs, full local persistence, and pre-cached offline assets via Workbox.

| Criterion | Trusted Web Activity (TWA via Bubblewrap) — **Recommended** | Capacitor (`@capacitor/android`) |
|---|---|---|
| **App Bundle (.aab) Size** | ~1.5–2.5 MB (thin Android shell + system Chrome engine) | ~6–12 MB (embeds full static bundle inside WebView assets) |
| **Update Velocity** | Instant web/content updates via Service Worker (`PWAUpdateBanner`) without waiting on store review | Requires rebuilding & uploading a new `.aab` for UI or library updates |
| **Offline Capability** | Full offline reading & quizzes after first launch via Workbox precache | Full offline immediately on first cold boot from local APK assets |
| **Native Android APIs** | Web APIs (Notifications, Share, Install, Storage) | Direct access to Android Widgets, WorkManager, Play Billing, custom Kotlin plugins |
| **Maintenance Overhead** | Minimal — single `twa-manifest.json` managed by `@bubblewrap/cli` | Moderate — requires maintaining Android Gradle + Capacitor plugin versions |

**Recommendation:** Ship **Curiosity v2.0** to Google Play using **Trusted Web Activity (TWA)** via `@bubblewrap/cli`. Migrate to **Capacitor** only if a later phase adds Android home-screen Daily Discovery widgets or offline native WorkManager notifications.

---

## 2. Prerequisites (Run on a Local Developer Machine with JDK 17 + Android SDK)

> Note: Native Android SDK / Gradle tools are not present in this web sandbox; execute these commands on your release workstation or CI runner.

1. Deploy Curiosity's `npm run build` (`dist/`) output to your production HTTPS domain (for example `https://curiosity.example.com`).
2. Confirm Lighthouse PWA checks pass (`manifest.webmanifest`, `pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, and Service Worker active).
3. Install Bubblewrap CLI:
   ```bash
   npm install -g @bubblewrap/cli
   ```

---

## 3. Generate & Sign the Android App Bundle (.aab)

1. Copy `/android-twa/twa-manifest.template.json` to `twa-manifest.json` and replace `curiosity.example.com` with your production HTTPS domain.
2. Initialize or update the Android project and build the signed bundle:
   ```bash
   bubblewrap init --manifest=https://your-domain.com/manifest.webmanifest
   bubblewrap build
   ```
   Bubblewrap generates:
   - `app-release-bundle.aab` (for Google Play Console upload, targeting Android API 35+)
   - `app-release-signed.apk` (for local sideload testing on Android phones)
   - `assetlinks.json` containing your signing keystore SHA-256 fingerprint.

---

## 4. Digital Asset Links (Remove the Browser Address Bar)

Upload the generated `assetlinks.json` to:
```
https://your-domain.com/.well-known/assetlinks.json
```
Once uploaded to Google Play with Play App Signing enabled, **also add the Play App Signing SHA-256 certificate fingerprint** from Play Console (*Setup → App signing*) to `assetlinks.json` so release installs launch in full-screen standalone mode without the Chrome URL bar.

---

## 5. Google Play Console Pre-Submission Checklist

- **Target SDK:** Verify `targetSdkVersion` is API 35 (Android 15) or newer in `app/build.gradle`.
- **Data Safety Form:** Declare **"No, this app does not collect or share user data"** (all bookmarks, progress, quizzes, and preferences stay strictly on-device).
- **Privacy Policy URL:** Host a matching static Privacy Policy page reflecting the on-device-only text shown in Curiosity's Settings screen.
- **Physical Device QA:** Test cold launch, offline airplane mode, Android hardware Back navigation, dark/light system theme switching, and safe-area bottom nav padding on Android phones (360dp–412dp widths).
