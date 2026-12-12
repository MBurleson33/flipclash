// Native (iPhone app) extras. Everything here is a no-op in the browser.
import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'

export const isNative = Capacitor.isNativePlatform()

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

/** Status bar and splash screen setup for the iPhone app. */
export async function setupNative() {
  if (!isNative) return
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar')
    await StatusBar.setStyle({ style: Style.Dark })
  } catch {
    /* not critical */
  }
}
