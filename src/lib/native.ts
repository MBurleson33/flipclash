// Native (iPhone and Android app) extras. Everything here is a no-op in the browser.
import { Capacitor } from '@capacitor/core'
import { useEffect, useState } from 'react'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'

export const isNative = Capacitor.isNativePlatform()
export const isAndroid = Capacitor.getPlatform() === 'android'
/** the store the app came from, for wording in messages */
export const storeName = isAndroid ? 'Google Play' : 'the App Store'

export type Buzz = 'tap' | 'flip' | 'clash' | 'win' | 'tie' | 'victory'

/** A short vibration that matches what just happened on screen. */
export function buzz(kind: Buzz) {
  if (!isNative) return
  const run = () => {
    switch (kind) {
      // (selectionChanged does nothing on iOS unless a selection was started, so taps use a light impact)
      case 'tap':
        return Haptics.impact({ style: ImpactStyle.Light })
      case 'flip':
        return Haptics.impact({ style: ImpactStyle.Medium })
      // The big moments use the phone's classic buzz. It works even when an iPhone's
      // System Haptics setting is off, which silences the lighter taps.
      case 'clash':
      case 'victory':
        return Haptics.vibrate()
      case 'win':
        return Haptics.notification({ type: NotificationType.Success })
      case 'tie':
        return Haptics.notification({ type: NotificationType.Warning })
    }
  }
  run()?.catch(() => {})
}

/** Status bar setup for the phone apps. */
export async function setupNative() {
  if (!isNative) return
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar')
    await StatusBar.setStyle({ style: Style.Dark })
  } catch {
    /* not critical */
  }
}

/** Android's back button/gesture. Return true when handled; otherwise the app closes. */
export function onBackButton(handler: () => boolean) {
  if (!isAndroid) return () => {}
  let remove = () => {}
  let gone = false
  void import('@capacitor/app').then(({ App }) =>
    App.addListener('backButton', () => {
      if (!handler()) void App.exitApp()
    }).then((h) => {
      remove = () => void h.remove()
      if (gone) remove()
    }),
  )
  return () => {
    gone = true
    remove()
  }
}

/** The store version of the phone app (e.g. "1.0.2"), or null on the website. */
export function useAppVersion(): string | null {
  const [v, setV] = useState<string | null>(null)
  useEffect(() => {
    if (!isNative) return
    void import('@capacitor/app').then(({ App }) => App.getInfo().then((i) => setV(i.version)).catch(() => {}))
  }, [])
  return v
}
