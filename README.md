# ChatVault

ChatVault is a private browser app for reading WhatsApp `.zip` and `.txt` exports stored in a user's Google Drive. Google Drive is the source of truth; exports are parsed in the browser and parsed records/media are cached locally in IndexedDB. The app has no ChatVault server or database for chat content.

## Run in Manus or locally

```sh
pnpm install
pnpm dev --host 0.0.0.0 --port 3000 --strictPort
```

Open the Manus project Preview, or `http://localhost:3000` when running locally. For local OAuth testing, add `VITE_GOOGLE_CLIENT_ID` to `.env.local`. For Manus Preview, the project owner configures `VITE_GOOGLE_CLIENT_ID` once as a project-level build environment value; visitors never enter an OAuth ID.

## Google OAuth setup

Create a Google OAuth client of type **Web application**, enable the Google Drive API, and add the exact app origin to **Authorized JavaScript origins**. The app requests `openid email profile` and Drive read/write access so it can upload exports, list existing exports, download selected files, and keep the `ChatVault/chatvault.json` library manifest.

The owner supplies the public Web client ID through `VITE_GOOGLE_CLIENT_ID`. A Google OAuth client ID is a public identifier, not a credential: if Manus project Secrets are used to inject that build variable, it will still be embedded in the browser bundle and visible to users. Never put a Google client secret in a `VITE_` variable or frontend code. This browser-based Google Identity Services token flow does not use a client secret.

## Cloudflare Workers deployment

This project is configured as a static single-page app for Cloudflare Workers. `wrangler.jsonc` names the Worker `openwhatsapp`, serves the Vite build from `dist/`, and falls back to `index.html` for SPA navigation routes. Wrangler is pinned in `package.json`; the pnpm 11 `allowBuilds` policy permits the exact locked `workerd` build script required by Wrangler.

In Workers Builds, use `pnpm run build` as the build command and `npx wrangler deploy` as the deploy command. Set `VITE_GOOGLE_CLIENT_ID` in the Cloudflare build variables to the Google OAuth **Client ID**, then add the deployed `workers.dev` hostname or custom domain to that OAuth client's **Authorized JavaScript origins**. The ID is embedded in the browser bundle; never set the Google client secret as a `VITE_` variable.

## Privacy and data controls

Original exports remain in the user's Drive. ChatVault records selected file IDs in the Drive manifest and keeps parsed data in this browser's IndexedDB cache. Selecting an existing export does not move or copy it. Clear-library removes the manifest entries and local cache without trashing Drive originals. Signing out revokes the Google token and clears the local cache. Platform site analytics and the Manus badge are disabled for this project.

## Android app and APK releases

The Android app is a Trusted Web Activity around the same ChatVault website, not a separate WebView implementation. It uses the Android package ID `com.helloaashank.chatvault` and the release signing certificate fingerprint published in `public/.well-known/assetlinks.json`. The site also ships an installable PWA manifest and a service worker that precaches the static application shell only; chat exports and Google/Drive API responses are not cached by Workbox.

GitHub Actions builds a signed APK on pushes to `main` and manual runs, then uploads it as a workflow artifact. Push a version tag such as `v1.0.0` to also publish `chatvault.apk` to a public GitHub Release. The landing-page download button uses the stable URL `https://github.com/helloaashank/OpenWhatsApp/releases/latest/download/chatvault.apk`.

The workflow uses two repository Actions Secrets: `ANDROID_KEYSTORE_BASE64` (base64-encoded persistent release keystore) and `ANDROID_KEYSTORE_PASSWORD`; the alias is `chatvault`. This PKCS#12 keystore uses the same password for the keystore and private key, and the workflow supplies that secret for both Bubblewrap password variables. The signing key and password are long-term release credentials: keep a private offline backup and never commit them. Losing the key prevents existing direct-download installs from receiving upgrade-compatible APKs. If the signing key is ever rotated, update both the workflow secret and the fingerprint in `public/.well-known/assetlinks.json` before releasing.

To add or replace those values, open the repository's **Settings → Secrets and variables → Actions → New repository secret** and create both exact secret names above. Create the single-line keystore value by running `base64 -w 0 chatvault-release.keystore` on Linux/macOS; use the shared password from the private signing-details backup for `ANDROID_KEYSTORE_PASSWORD`. Once secrets are present, **Actions → Android APK → Run workflow** builds a test artifact; pushing a version tag such as `v1.0.0` also publishes the public Release APK.

The Bubblewrap/Gradle project is in `android/`. After changing the Android wrapper configuration, rebuild with Bubblewrap from that directory. Cloudflare deployment is separate from GitHub Actions: publishing updated PWA files or Digital Asset Links on the live website requires the owner to resume and run the paused Cloudflare production build.
