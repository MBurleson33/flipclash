// Live updates for the phone apps: game fixes reach players without an App Store or Google Play update.
// Each website deploy publishes the same game as a zip plus manifest.json (scripts/make-ota.mjs).
// At launch the app checks the manifest; if there's a newer build made for this same native app,
// it downloads it in the background and switches to it the next time the app goes to the background.
// If a downloaded build ever fails to start, the plugin rolls back to the last good one automatically.
import { isNative } from './native'

const MANIFEST = 'https://flipclash.vercel.app/ota/manifest.json'

type Manifest = { version: string; native: string; url: string; checksum: string }

export async function setupLiveUpdates() {
  if (!isNative) return
  try {
    const { CapacitorUpdater } = await import('@capgo/capacitor-updater')
    // tell the plugin this build started fine (otherwise it rolls back)
    await CapacitorUpdater.notifyAppReady()

    const res = await fetch(MANIFEST, { cache: 'no-store' })
    if (!res.ok) return
    const m = (await res.json()) as Manifest
    if (m.native !== __NATIVE_KEY__) return // made for a different app build: wait for the store update
    if (m.version === __BUILD_ID__) return // already running it

    const { bundles } = await CapacitorUpdater.list()
    const ready = bundles.find((b) => b.version === m.version && b.status === 'success')
    const bundle = ready ?? (await CapacitorUpdater.download({ url: m.url, version: m.version, checksum: m.checksum }))
    await CapacitorUpdater.next({ id: bundle.id })
  } catch {
    // offline or the server is unreachable: keep playing the current build
  }
}
