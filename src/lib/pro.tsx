// Flip Clash Pro: a one-time In-App Purchase in the iPhone and Android apps.
// Free: Easy and Medium computer, pass-and-play, joining online rooms.
// Pro: Hard computer, hosting online rooms, and future extras.
// The website stays fully free, so everything is unlocked there.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases'
import { isAndroid, isNative, storeName } from './native'
import { load, save } from './storage'
import { Button, Dialog } from '../components/ui'

export const PRO_PRODUCT_ID = 'com.treetopbusiness.flipclash.pro'
const CACHE_KEY = 'flipclash.pro.v1' // remembered so Pro still works offline
// Build with VITE_PRO_PREVIEW=1 to see the locked (free) app in a browser. Buying does nothing there.
const PREVIEW = import.meta.env.VITE_PRO_PREVIEW === '1'
const SELLABLE = isNative || PREVIEW

export type ProReason = 'hard' | 'host' | 'settings' | 'beatMedium' | 'cardBack'

interface ProCtx {
  /** true on the website, or once bought / restored / redeemed in the app */
  isPro: boolean
  /** the purchase only exists in the phone apps */
  sellable: boolean
  price: string | null
  /** opens the Pro sheet; resolves true if the player ends up with Pro */
  askPro: (reason: ProReason) => void
  /** after a win against Medium: offers Pro if it hasn't been offered in the last 30 days */
  maybeOfferPro: () => void
  restore: () => Promise<void>
}

const Ctx = createContext<ProCtx | null>(null)

async function ownsPro(): Promise<boolean> {
  const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP, onlyCurrentEntitlements: true })
  return purchases.some((t) => t.productIdentifier === PRO_PRODUCT_ID && !t.revocationDate && completed(t.purchaseState))
}

// Android reports "1" for a finished purchase (a pending cash payment isn't Pro yet). iOS has no state.
const completed = (state?: string) => !isAndroid || state === undefined || state === '1'

// Google Play has no in-app code screen; its redeem page opens the Play Store to enter the code.
const PLAY_REDEEM_URL = 'https://play.google.com/redeem'

const WHY: Record<ProReason, string> = {
  hard: 'The Hard computer is part of Flip Clash Pro.',
  host: 'Hosting online rooms is part of Flip Clash Pro. Friends can join your room for free.',
  settings: '',
  cardBack: 'Extra card backs like Lightning Storm and Winter Lights are part of Flip Clash Pro.',
  beatMedium: 'You beat the Medium computer! Ready for a real challenge? The Hard computer counts cards and plays to win.',
}

// The friendly "you beat Medium" offer shows at most once every 30 days, and never to Pro owners.
const OFFER_KEY = 'flipclash.proOffer.v1'
const OFFER_EVERY_MS = 30 * 24 * 60 * 60 * 1000

export function ProProvider({ children }: { children: ReactNode }) {
  const [owned, setOwned] = useState<boolean>(() => (PREVIEW ? false : isNative ? load(CACHE_KEY, false) : true))
  const [price, setPrice] = useState<string | null>(null)
  const [sheet, setSheet] = useState<ProReason | null>(null)
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null)
  const [note, setNote] = useState<string | null>(null)

  const set = useCallback((v: boolean) => {
    setOwned(v)
    save(CACHE_KEY, v)
  }, [])

  const refresh = useCallback(async () => {
    try {
      set(await ownsPro())
    } catch {
      /* offline or store unavailable: keep the remembered value */
    }
  }, [set])

  useEffect(() => {
    if (!isNative) return
    void refresh()
    NativePurchases.getProduct({ productIdentifier: PRO_PRODUCT_ID, productType: PURCHASE_TYPE.INAPP })
      .then(({ product }) => setPrice(product.priceString))
      .catch(() => {})
    // purchases made elsewhere (Ask to Buy approved later, Family Sharing, a redeemed code)
    const sub = NativePurchases.addListener('transactionUpdated', (t) => {
      if (t.productIdentifier === PRO_PRODUCT_ID) void refresh()
    })
    return () => {
      void sub.then((h) => h.remove())
    }
  }, [refresh])

  const buy = async () => {
    if (!isNative) return setNote('Purchases only work in the phone app.')
    setBusy('buy')
    setNote(null)
    try {
      const t = await NativePurchases.purchaseProduct({ productIdentifier: PRO_PRODUCT_ID, productType: PURCHASE_TYPE.INAPP })
      if (t.productIdentifier === PRO_PRODUCT_ID) {
        if (completed(t.purchaseState)) {
          set(true)
          setSheet(null)
        } else {
          setNote('Your purchase is waiting on payment. Pro unlocks as soon as Google Play confirms it.')
        }
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      // closing the store's sheet is not an error
      if (!/cancel/i.test(msg)) setNote('The purchase didn’t go through. Please try again in a moment.')
    } finally {
      setBusy(null)
    }
  }

  const restore = useCallback(async () => {
    setSheet((s) => s ?? 'settings')
    setBusy('restore')
    setNote(null)
    if (!isNative) {
      setBusy(null)
      return setNote('Purchases only work in the phone app.')
    }
    try {
      await NativePurchases.restorePurchases()
      const has = await ownsPro()
      set(has)
      setNote(
        has
          ? 'Pro restored. Thanks for supporting Flip Clash!'
          : `No Pro purchase was found for this ${isAndroid ? 'Google account' : 'Apple Account'}.`,
      )
      if (has) setTimeout(() => setSheet(null), 1200)
    } catch {
      setNote(`Couldn’t reach ${storeName}. Check your connection and try again.`)
    } finally {
      setBusy(null)
    }
  }, [set])

  const redeem = async () => {
    setNote(null)
    if (isAndroid) {
      // the app hands non-app links to Android, which opens them in the Play Store
      window.location.href = PLAY_REDEEM_URL
      setNote('Enter your code in Google Play, then come back here. Pro unlocks on its own (or tap Restore).')
      return
    }
    try {
      await NativePurchases.presentOfferCodeRedeemSheet()
      setTimeout(() => void refresh(), 1500)
    } catch {
      setNote('Couldn’t open the code screen. You can also redeem it in the App Store app under your account.')
    }
  }

  const value = useMemo<ProCtx>(
    () => ({
      isPro: owned,
      sellable: SELLABLE,
      price,
      askPro: (reason) => {
        setNote(null)
        setSheet(reason)
      },
      maybeOfferPro: () => {
        if (owned || !SELLABLE) return
        const last = load<number>(OFFER_KEY, 0)
        if (Date.now() - last < OFFER_EVERY_MS) return
        save(OFFER_KEY, Date.now())
        setNote(null)
        setSheet('beatMedium')
      },
      restore,
    }),
    [owned, price, restore],
  )

  return (
    <Ctx.Provider value={value}>
      {children}
      <Dialog
        open={sheet !== null}
        title={sheet === 'beatMedium' && !owned ? 'Ready for Hard?' : 'Flip Clash Pro'}
        onClose={() => busy === null && setSheet(null)}
        actions={
          <div className="flex w-full flex-col gap-2">
            {owned ? (
              <Button variant="primary" className="w-full" onClick={() => setSheet(null)}>
                You have Pro
              </Button>
            ) : (
              <Button variant="primary" className="w-full" disabled={busy !== null} onClick={buy}>
                {busy === 'buy' ? `Opening ${storeName}…` : price ? `Unlock Pro · ${price}` : 'Unlock Pro'}
              </Button>
            )}
            {!owned && (
              <div className="grid grid-cols-2 gap-2">
                <Button variant="metal" className="w-full px-2 text-sm" disabled={busy !== null} onClick={restore}>
                  {busy === 'restore' ? 'Checking…' : 'Restore'}
                </Button>
                <Button variant="metal" className="w-full px-2 text-sm" disabled={busy !== null} onClick={redeem}>
                  Redeem code
                </Button>
              </div>
            )}
            <Button variant="ghost" className="w-full" disabled={busy !== null} onClick={() => setSheet(null)}>
              {owned ? 'Close' : 'Not now'}
            </Button>
          </div>
        }
      >
        {sheet && WHY[sheet] && <p className="mb-3 text-steel-100">{WHY[sheet]}</p>}
        <ul className="space-y-2">
          {[
            ['Hard computer', 'Counts cards and plays to win'],
            ['Host online rooms', 'Everyone on their own phone. Friends join free'],
            ['More card backs', 'Lightning Storm, Winter Lights and more to come'],
            ['Every future Pro extra', 'New features as we add them'],
          ].map(([a, b]) => (
            <li key={a} className="flex gap-3">
              <span className="mt-1 text-clash-400" aria-hidden>
                ◆
              </span>
              <span>
                <span className="font-display font-semibold text-white">{a}</span>
                <span className="block text-sm text-steel-300">{b}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-steel-400">
          One-time purchase, not a subscription.{isAndroid ? '' : ' Shared with your family through Family Sharing.'} Got a code from a Flip Clash deck? Tap Redeem code.
        </p>
        {note && (
          <p className="mt-3 text-sm text-[#ffd75e]" role="status">
            {note}
          </p>
        )}
      </Dialog>
    </Ctx.Provider>
  )
}

export function usePro() {
  const c = useContext(Ctx)
  if (!c) throw new Error('usePro outside ProProvider')
  return c
}
