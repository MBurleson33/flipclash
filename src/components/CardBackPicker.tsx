import { CARD_BACKS, LEVEL_LABEL, useBackUnlocked, useMyCardBack } from './CardFace'
import { useSettings } from '../lib/settings'
import { usePro } from '../lib/pro'

/** Grid of every card back: pick one, or open the Pro sheet for a locked back. */
export function CardBackPicker() {
  const { update } = useSettings()
  const pro = usePro()
  const inUse = useMyCardBack()
  const unlocked = useBackUnlocked()
  // reward backs stay secret until they're won
  const backs = CARD_BACKS.filter((b) => b.art && (!b.earn || unlocked(b)))

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label="Card back">
      {backs.map((b) => {
        const locked = !unlocked(b)
        const on = inUse === b.id
        // Earned backs: win a game against that computer level. Hard needs Pro to play.
        const lockedLabel = b.earn ? `Beat ${LEVEL_LABEL[b.earn]} to unlock` : 'Unlock with Pro'
        const onLocked = () => {
          if (!b.earn) pro.askPro('cardBack')
          else if (b.earn === 'hard' && !pro.isPro) pro.askPro('hard')
        }
        return (
          <button
            key={b.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => (locked ? onLocked() : update({ cardBack: b.id }))}
            className={`cut flex flex-col items-center gap-3 p-3 transition ${
              on ? 'bg-clash-500/20 ring-2 ring-clash-500' : 'bg-ink-800/90 ring-1 ring-steel-400/20'
            }`}
          >
            <span className="relative block w-full">
              <img
                src={b.art}
                alt=""
                draggable={false}
                className={`card-shape aspect-[5/7] w-full object-cover ${locked ? (b.earn ? 'opacity-50 grayscale-[60%]' : 'opacity-80') : ''}`}
              />
              {locked && (
                <span
                  className={`absolute top-2 right-2 rounded px-2 py-0.5 font-display text-xs font-bold tracking-wider text-white shadow ${
                    b.earn ? 'bg-ink-900/90 ring-1 ring-steel-400/40' : 'bg-clash-500'
                  }`}
                >
                  {b.earn ? '🔒 ' + LEVEL_LABEL[b.earn].toUpperCase() : 'PRO'}
                </span>
              )}
            </span>
            <span className="font-display font-semibold text-white">{b.name}</span>
            <span
              className={`cut-sm w-full py-2 font-display text-sm font-semibold tracking-wide uppercase ${
                on ? 'bg-clash-500 text-white' : locked ? 'bg-ink-700 text-steel-300' : 'bg-ink-700 text-steel-100'
              }`}
            >
              {on ? 'In use' : locked ? lockedLabel : 'Use this back'}
            </span>
          </button>
        )
      })}
    </div>
  )
}
