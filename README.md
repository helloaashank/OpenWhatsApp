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
