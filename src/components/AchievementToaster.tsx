import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { dismissToast, useToastQueue } from '../lib/achievements'
import { play } from '../lib/audio'
import { Badge } from './Badge'

/** Shows newly earned badges one at a time at the top of the screen. */
export function AchievementToaster() {
  const queue = useToastQueue()
  const a = queue[0]
  useEffect(() => {
    if (!a) return
    play('win')
    const t = setTimeout(dismissToast, 3800)
    return () => clearTimeout(t)
  }, [a])
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-4 pt-[max(env(safe-area-inset-top),0.75rem)]">
      <AnimatePresence mode="wait">
        {a && (
          <motion.button
            key={a.id}
            type="button"
            onClick={dismissToast}
            className="cut pointer-events-auto flex w-full max-w-sm items-center gap-3 bg-ink-800/95 p-3 text-left shadow-2xl ring-1 ring-amber-300/50 backdrop-blur"
            initial={{ y: -90, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -90, opacity: 0, transition: { duration: 0.25, ease: 'easeIn' } }}
            transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.15 }}
          >
            <div className="w-14 shrink-0">
              <Badge a={a} earned />
            </div>
            <div className="min-w-0">
              <div className="font-display text-xs font-bold tracking-widest text-amber-300 uppercase">Achievement unlocked</div>
              <div className="font-display text-lg font-semibold text-white">{a.name}</div>
              <div className="truncate text-sm text-steel-300">{a.description}</div>
            </div>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
