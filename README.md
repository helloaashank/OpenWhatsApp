# ChatVault

ChatVault is a private browser app for reading WhatsApp `.zip` and `.txt` exports stored in a user's Google Drive. Google Drive is the source of truth; exports are parsed in the browser and parsed records/media are cached locally in IndexedDB. The app has no ChatVault server or database for chat content.

## Run in Manus or locally

```sh
pnpm install
pnpm dev --host 0.0.0.0 --port 3000 --strictPort
```

Open the Manus project Preview, or `http://localhost:3000` when running locally. For local OAuth testing, add `VITE_GOOGLE_CLIENT_ID` to `.env.local` or enter the public Web client ID in the sign-in screen.

## Google OAuth setup

Create a Google OAuth client of type **Web application**, enable the Google Drive API, and add the exact app origin to **Authorized JavaScript origins**. The app requests `openid email profile` and Drive read/write access so it can upload exports, list existing exports, download selected files, and keep the `ChatVault/chatvault.json` library manifest. The client ID is public; never add a client secret to this frontend project.

## Privacy and data controls

Original exports remain in the user's Drive. ChatVault records selected file IDs in the Drive manifest and keeps parsed data in this browser's IndexedDB cache. Selecting an existing export does not move or copy it. Clear-library removes the manifest entries and local cache without trashing Drive originals. Signing out revokes the Google token and clears the local cache. Platform site analytics and the Manus badge are disabled for this project.
