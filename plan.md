# ChatVault Android app and APK delivery plan

## Approved approach

Build an Android Trusted Web Activity (TWA) that renders ChatVault's existing HTTPS website, so the app keeps the same interface and browser-based Google/Drive flow instead of duplicating the frontend in a WebView. The public production origin found in Cloudflare is `https://openwhatsapp.v04234493.workers.dev`. Use the displayed app name **ChatVault** and stable Android application ID `com.helloaashank.chatvault`.

Make the Vite site installable with an application-owned web manifest and a generated service worker that caches only the static application shell, not Google/Drive API responses or chat exports. Add the TWA project and a GitHub Actions workflow that builds a signed APK, uploads a run artifact on CI/manual builds, and attaches `chatvault.apk` to version-tag GitHub Releases. Add a landing-page app section whose download action points to the stable latest-release APK URL. Publish Digital Asset Links at `/.well-known/assetlinks.json` using the release-certificate SHA-256 fingerprint. Keep the private signing key outside the repository, back it up for the owner, and store build material only in GitHub Actions Secrets.

No Cloudflare deployment is in scope. The production build pause remains in effect; the manifest, service worker, and asset-links changes become available on the public site only after the owner resumes a deployment. GitHub Actions are intended to build APKs from the repository.

## Project structure

- `src/routes/index.tsx`: add the Android app/download section, following existing ChatVault brand components and styles.
- `vite.config.ts`, `index.html`, and `public/`: configure the PWA manifest, app icons and static-shell service worker; add `.well-known/assetlinks.json`.
- `android/`: Bubblewrap-generated TWA/Gradle project targeting the existing production site.
- `.github/workflows/android.yml`: build and sign APK, upload a workflow artifact, and publish an APK asset on `v*` tags.
- `README.md` and `TODO.md`: explain app release flow, required signing secrets, and remaining activation steps.

## Research notes

Chrome's TWA guide says Bubblewrap generates Android projects from a web manifest; the website/app relationship must be verified with Digital Asset Links, and a failed verification falls back to a Custom Tab. Android Developers describes TWA content as the website rendered by the browser, preserving a shared web codebase rather than embedding an independent WebView. The Vite PWA guide describes the manifest, service worker and registration as the core installability pieces, and documents `vite-plugin-pwa` setup. Sources: [1] [2] [3] [4].

## References

[1]: https://developer.chrome.com/docs/android/trusted-web-activity/quick-start "Trusted Web Activities Quick Start"
[2]: https://developer.android.com/develop/ui/views/layout/webapps/trusted-web-activities "Overview of Trusted Web Activities"
[3]: https://vite-pwa-org.netlify.app/guide/ "Vite PWA Getting Started"
[4]: https://github.com/GoogleChromeLabs/bubblewrap/blob/main/packages/cli/README.md "Bubblewrap CLI"
