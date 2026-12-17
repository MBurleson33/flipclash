// Shared by vite.config.ts and make-ota.mjs, so the app and the update server agree.
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

// Bump this when a change needs a new App Store / Google Play build (new native code,
// new permissions), so phones on the old build never receive web code they can't run.
export const NATIVE_REV = 1

/** Identifies this build of the game. Same commit = same id on Vercel and in the store builds. */
export function buildId() {
  const sha =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    (() => {
      try {
        return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
      } catch {
        return 'dev'
      }
    })()
  return sha.slice(0, 12)
}

/** Fingerprint of the native side (Capacitor plugins and their versions + NATIVE_REV). */
export function nativeKey() {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const deps = { ...pkg.dependencies, ...pkg.devDependencies }
  const native = Object.keys(deps)
    .filter((d) => /^@capacitor\/|^@capgo\//.test(d) && d !== '@capacitor/cli')
    .sort()
    .map((d) => `${d}@${deps[d]}`)
  return createHash('sha256').update(`${NATIVE_REV}|${native.join(',')}`).digest('hex').slice(0, 12)
}
