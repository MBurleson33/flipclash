import type { CapacitorConfig } from '@capacitor/cli'

// The iPhone and Android apps wrap the same web build (dist/). See docs/IOS.md.
const config: CapacitorConfig = {
  appId: 'com.treetopbusiness.flipclash',
  appName: 'Flip Clash',
  webDir: 'dist',
  backgroundColor: '#07080a',
  ios: {
    contentInset: 'never',
    backgroundColor: '#07080a',
    scrollEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: '#07080a',
      showSpinner: false,
    },
    // Live updates (src/lib/ota.ts) are checked and applied by our own code, from our own server.
    // Nothing is sent to Capgo: automatic mode, stats and channels are all turned off.
    CapacitorUpdater: {
      autoUpdate: false,
      statsUrl: '',
      updateUrl: '',
      channelUrl: '',
      appReadyTimeout: 15000,
    },
  },
}

export default config
