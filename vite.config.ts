import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
// @ts-expect-error plain JS helper shared with scripts/make-ota.mjs
import { buildId, nativeKey } from './scripts/build-info.mjs'

// base './' so the build works on Vercel, Cloudflare Pages, GitHub Pages or any subfolder
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  // which game build this is, and which native app build it fits (used by live updates)
  define: {
    __BUILD_ID__: JSON.stringify(buildId()),
    __NATIVE_KEY__: JSON.stringify(nativeKey()),
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
} as never)
