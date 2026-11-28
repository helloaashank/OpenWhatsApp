# ChatVault — project status

The repaired ChatVault implementation is now part of the native Manus project. The feature code below is in place; live Google authorization still requires the project owner’s Google OAuth client ID and authorized web origin.

## Google-only sign-in and account identity — Implemented; live OAuth setup pending
- Gate the entire app behind Google sign-in using Google Identity Services; do not show chat data before a valid Google session with Drive access exists.
- Read only the owner-configured public `VITE_GOOGLE_CLIENT_ID`; never ask users to enter an OAuth client ID. Document that Google Drive API must be enabled and the app origin authorized.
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

## Next owner action
- Configure the public `VITE_GOOGLE_CLIENT_ID` once for the Manus project and add the Manus Preview origin to that OAuth client's authorized JavaScript origins before testing live Google consent and Drive access. Visitors do not enter or configure the ID.
