import type { CapacitorConfig } from '@capacitor/cli'

// The iPhone app wraps the same web build (dist/). See docs/IOS.md.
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
  },
}

export default config
