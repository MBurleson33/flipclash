# Live updates

Game changes reach the phone apps without an App Store or Google Play update.

**How it works**
- Every Vercel deploy of `main` also publishes the game as `flipclash.vercel.app/ota/<build>.zip`
  plus `ota/manifest.json` (`scripts/make-ota.mjs`).
- When the app opens it reads the manifest (`src/lib/ota.ts`). If there is a newer build made for the same
  native app, it downloads it in the background and switches to it the next time the app goes to the background.
  Players see the change on their next launch.
- If a new build fails to start, the updater plugin (`@capgo/capacitor-updater`, self-hosted, nothing sent to Capgo)
  rolls back to the last good one.

**When you still need a store update**
Anything that changes native code: adding or upgrading a Capacitor plugin, permissions, icons, app name,
iPad/orientation settings. Those change the native fingerprint (`scripts/build-info.mjs`), so older app builds
ignore new live updates until players install the store update. If a change needs new native behavior that the
fingerprint can't see, bump `NATIVE_REV` there and ship a store build.

**Store rules**
Apple and Google allow updating a web app's HTML/JS this way as long as the app's purpose doesn't change.
Keep live updates to fixes and features of the game itself; new paid features should still be described in the
store listing.
