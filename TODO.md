# ChatVault — project status

The repaired ChatVault implementation is now part of the native Manus project. The owner-configured Google OAuth client ID is present in Manus; Cloudflare's build variable and authorized web origins still need to be configured.

## Cloudflare Workers static deployment — Configuration prepared; deployment and OAuth verification pending
- Build the Vite app with `pnpm run build` and serve the `dist/` output as static Cloudflare Worker assets.
- Use the `openwhatsapp` Worker name and SPA fallback in committed `wrangler.jsonc` so deep-link navigation serves `index.html` without Wrangler's automatic setup flow.
- Pin Wrangler in `package.json` and explicitly allow only the locked `workerd` install script in the pnpm 11 `allowBuilds` policy.
- Set `VITE_GOOGLE_CLIENT_ID` as a Cloudflare Workers build variable to the Google OAuth Client ID; configure the deployed `workers.dev` or custom hostname as an authorized JavaScript origin. No Cloudflare deployment is part of this configuration change.

## Google-only sign-in and account identity — Implemented; authorized origin verification pending
- Gate the entire app behind Google sign-in using Google Identity Services; do not show chat data before a valid Google session with Drive access exists.
- Read only the owner-configured public `VITE_GOOGLE_CLIENT_ID`; never ask users to enter an OAuth client ID. Ensure Google Drive API is enabled and the app origin authorized.
- Show the signed-in Google account name and email; keep the access token in session storage and revoke it on sign-out.

## Google Drive library and source-of-truth manifest — Implemented; real-account exercise pending
- Create or reuse the `ChatVault` folder in the user's Google Drive and maintain `chatvault.json` there with a versioned list of selected Drive file IDs and names.
- Allow a local `.zip` or `.txt` export to be uploaded to the user's Drive and added to the manifest; allow selection of existing Drive `.zip` or `.txt` exports and add their IDs to the manifest without moving or deleting the originals.
- Restore manifest-listed exports after sign-in; do not store chat content or media on a ChatVault server.

## Device cache, restore stamps, clear library and sign-out — Implemented
- Parse chats and cache parsed records/media in this browser's IndexedDB only; Drive remains the source of truth.
- Use account-scoped file modification stamps to avoid re-downloading an unchanged Drive export while its cached thread still exists.
- On sign-out, revoke Google access, clear the session and local archive cache, and preserve original Drive exports.
- Clear-library action removes selected IDs from the Drive manifest and clears local cached data, but does not trash original Drive exports.

## Local WhatsApp export parser — Implemented
- Parse plain `.txt` exports and `.zip` exports containing `chat.txt` or `_chat.txt` and associated media, entirely in the browser.
- Support exported timestamps, sender names, group/system events, media placeholders and attachment references, quoted replies, forwarded labels, and edited markers when present.
- Do not invent messages, participants or media; handle unsupported/malformed lines with a clear import report rather than silently corrupting the archive.

## On-device media rendering and playback — Implemented; device codec coverage pending
- Resolve media references from ZIP exports and render supported images and videos inline; display stickers and downloadable document rows.
- Provide in-app voice-note playback when the browser supports the codec and a download fallback when it does not; show timestamps/durations without fabricating content.
- Keep media local to the browser cache; never upload chat media to a ChatVault service.

## Responsive chat list, search and honest filters — Implemented
- Bring the interface much closer to WhatsApp Web’s layout and visual language (the user described a “pixel-to-picel perfect exact replica”) while preserving ChatVault’s identity and its read-only archive behavior. Provide a responsive chat list with original ChatVault branding, avatars, message previews and dates/times, plus mobile navigation tabs and a desktop list/thread layout.
- Support searching chat titles and message contents; expose All, Unread and Groups filters.
- Show an honest empty unread state because exports do not provide unread status; do not fabricate unread badges, presence, online/typing/last-seen states or read receipts.
- Keep non-messaging call, attach, emoji, camera and similar controls clearly unavailable or inert; this is an archive reader, not a messaging app.

## Development-only sample UI preview — Implemented
- Use `?ui-preview=1` only in development, with optional `&theme=dark` and `&thread=1` parameters to review the sample interface. Keep Drive sync disabled for the preview and leave production Google-only sign-in unchanged.

## Conversation thread and exported notices — Implemented
- Display incoming/outgoing message bubbles, sender/date separators, exported system notices, and media timestamps in a responsive thread view. Open the thread at the latest message and follow media layout changes only while the reader remains at the bottom.
- Use only messages and metadata present in the export; do not invent participants, presence or message state.
- Preserve the original ChatVault identity and WhatsApp-inspired layout without WhatsApp/Meta trademarks, logos or marks.

## Settings, theme and archive controls — Implemented
- Settings show the signed-in Google identity, local archive storage information, and Light/Dark/System theme options.
- Provide clear-library and Google sign-out/revoke actions; clearing the library keeps the original export files in Drive.
- Clearly distinguish the local parsed cache from the Drive source files.

## Privacy onboarding, loading, error and empty states — Implemented
- Gate onboarding behind Google sign-in and clearly state that exports stay in the user's Drive, parsed chat data stays in this browser, and chat content is never uploaded to a ChatVault server.
- Provide branded loading, import-progress, error and empty-library states with direct actions to upload an export or choose one from Drive.
- Support mobile-to-desktop responsive layouts and respect reduced-motion preferences where animation is used.

## Responsive interactive landing hero — integrated after owner approval
- Replace the existing first screen with the owner-approved concept, keep the WhatsApp-inspired ChatVault palette, and support laptop and mobile layouts.
- Let visitors play, pause, replay, and switch between Memory, Search, and Private motion scenes; mark the sample archive/conversation clearly as illustrative.
- Remove the review-only route and ensure the real `/` homepage uses the approved design while retaining its existing explainer, privacy, Withinsta, and footer sections.

## Archive search filters, match highlighting, navigation, and shortcuts — Implemented
- Search chat titles, sender names, message text, and attachment names; filter results by person, inclusive start/end date, and attachment category without discarding the current query.
- Highlight query matches in search-result previews and the opened message; show the result count and allow previous/next result navigation that opens the matching conversation and message.
- Support `/` or Ctrl/Cmd+F to focus archive search, Enter/Shift+Enter to move through results, and Escape to clear/exit search without hijacking typing in other controls.
- Keep all search/index work in the current browser; do not send archive content to a server.

## Conversation timeline and local “on this day” memories — Implemented
- Provide a per-conversation timeline organized by year and month, with date jumps that open the nearest message for the selected local calendar date.
- Show “On this day” memories from earlier years in the selected conversation, and jump from each memory to its original message.
- Derive timeline and memory entries only from locally cached exported messages; do not infer missing dates or contact activity.

## Per-chat media gallery with message links — Implemented
- Provide a gallery for each conversation that includes available photos, videos, GIFs, stickers, voice notes, audio, and documents, while identifying when an attachment is missing from the source export.
- Selecting a gallery item opens the corresponding message in that conversation; preserve local media loading/playback and do not copy media to a ChatVault server.

## Import preview, progress/errors, duplicate detection, and cross-browser restore — Implemented; validation passed
- Before adding a local export or selecting a Drive export into the library, show a local preview with the detected conversation title, message/date coverage, and attachment counts; let the user confirm or cancel.
- Detect exact duplicate exports and avoid storing a second copy; identify same-conversation updated exports as replacements rather than silently creating another chat.
- Show progress while each selected file is validated, uploaded to Drive when applicable, downloaded, parsed, and cached; report each file’s validation or restore error with an actionable message and leave successfully processed files available.
- Make restore work in another browser by signing into the same Google account and reopening manifest-listed Drive source exports; message content/media remain parsed and cached on that device only.

## Private on-device conversation exports — Implemented
- Let the user export one conversation, optionally limited by inclusive date range, as downloadable HTML or a print-ready PDF workflow.
- Offer optional redaction of participant names and detected email/phone contact details before generating either format.
- Generate and download/print the export in the browser only; do not upload messages, media, or rendered exports to ChatVault or Google Drive.

## On-device day, week, month, and year archive recaps — Implemented
- Allow the user to select a year represented in locally cached exports, a calendar month, a day, or a week containing a chosen date; weeks run Monday through Sunday in the user's local calendar.
- Show message totals and incoming/outgoing totals, active days, busiest days and conversations, and attachment totals by detected type for the selected period; chart monthly counts by month, monthly recaps by day, weekly recaps by weekday, and daily recaps by hour.
- Derive every recap value in the browser only from messages present in local archive exports; do not send content or statistics to a server.
- Clearly explain that missing chats, deleted messages and omitted attachments can change the counts; do not infer relationship quality or missing activity.

## Android app and APK distribution — In progress (local signed APK verified; GitHub Actions secrets and production asset-links deployment remain)
- Provide an Android app that presents the same ChatVault website experience and preserves its browser-based Google sign-in and Drive library behavior using a verified Trusted Web Activity.
- List the Android app on the website and offer a direct APK download from the public GitHub Release asset; the release URL is stable across versions.
- Add a GitHub Actions `.yml` workflow that builds and signs the APK, uploads a per-run artifact for testing, and attaches `chatvault.apk` to version-tag releases.
- Make the website installable as a PWA with an app manifest and service worker that caches static app resources only; do not cache or upload Google/Drive responses or chat exports.
- Serve Digital Asset Links for the Android package and release certificate at `/.well-known/assetlinks.json`. Keep the private signing key out of Git and back it up for the owner; put build-time secrets in GitHub Actions Secrets.
- Do not deploy Cloudflare as part of this work; the production site needs a later owner-approved deployment before its PWA and association file can verify.

## Next owner action
- Add the Manus Preview origin and the deployed Cloudflare `workers.dev` or custom hostname to the OAuth client's authorized JavaScript origins. Set the Cloudflare Workers Build variable `VITE_GOOGLE_CLIENT_ID` to the Google OAuth Client ID, then verify Google consent and Drive access.
- Add the repository Actions Secrets `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD` as described in `README.md`; the PKCS#12 keystore uses the same password for its store and private key.
- Resume and deploy the paused Cloudflare production build before relying on the PWA and Digital Asset Links association on the live site; then run the Android workflow and publish a version tag to create the public Release APK.
