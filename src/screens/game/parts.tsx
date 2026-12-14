// Pieces of the game screen shared by local and online play.
import type { ReactNode } from 'react'
import { useLayoutEffect, useState } from 'react'
import { motion } from 'motion/react'
import { RULES, type Position } from '../../engine'
import type { PlayerView } from '../../engine/view'
import { Board } from '../../components/Board'
import { Marker, Pips } from '../../components/ui'
import { FRAMED_RATIO } from '../../components/useFit'

export function PlayerChip({
  p,
  active,
  defending,
  onClick,
  isYou = false,
}: {
  p: PlayerView
  active: boolean
  defending: boolean
  onClick: () => void
  isYou?: boolean
}) {
  return (
    <button
      type="button"
      role="listitem"
      onClick={onClick}
      aria-label={`${p.name}${p.bot ? ` (computer, ${p.bot})` : ''}${active ? ', current turn' : ''}${defending ? ', defending' : ''}. ${p.prizes.length} of 4 wins, ${p.playableCount} cards left. Show board.`}
      className={`cut-sm flex shrink-0 items-center gap-2 px-3 py-1.5 text-left transition ${
        active ? 'bg-clash-600/30 ring-1 ring-clash-400/80' : 'bg-ink-800/85 ring-1 ring-steel-400/20'
      }`}
    >
      <Marker seat={p.seat} className="text-base" />
      <span className="flex flex-col">
        <span className="flex items-center gap-1.5 font-display text-sm leading-tight font-semibold text-white">
          {p.name}
          {active && <span className="text-[10px] tracking-widest text-clash-400 uppercase">Turn</span>}
          {defending && <span className="text-[10px] tracking-widest text-steel-300 uppercase">Def</span>}
          {p.bot && <span className="cut-sm bg-ink-600 px-1 text-[9px] tracking-widest text-steel-300 uppercase">CPU</span>}
          {isYou && <span className="cut-sm bg-clash-500 px-1 text-[9px] tracking-widest text-white uppercase">You</span>}
        </span>
        <span className="mt-0.5 flex items-center gap-2">
          <Pips filled={p.prizes.length} />
          <span className="text-[11px] text-steel-400">{p.playableCount} left</span>
        </span>
      </span>
    </button>
  )
}

export type TurnTone = 'you' | 'defend' | 'them' | 'clash'
export interface TurnBadge {
  text: string
  tone: TurnTone
}
const BADGE: Record<TurnTone, string> = {
  you: 'bg-clash-500 text-white shadow-[0_0_18px_-2px_rgba(232,35,26,0.8)]',
  defend: 'bg-[#f5b70a] text-ink-900 shadow-[0_0_18px_-2px_rgba(245,183,10,0.75)]',
  them: 'bg-ink-600 text-steel-100 ring-1 ring-steel-400/40',
  clash: 'bg-white text-ink-900',
}

/**
 * Instructions above the board. Fixed height (turn banner + 2 lines of title + 3 of hint) on every screen,
 * so the board never jumps when the text changes length. The banner row is always reserved.
 */
export function Instructions({ title, hint, badge }: { title: ReactNode; hint: ReactNode; badge?: TurnBadge | null }) {
  return (
    <div className="h-[9.75rem] shrink-0 overflow-hidden px-4 pt-1 text-center" aria-live="polite">
      <div className="mb-1.5 flex h-7 items-center justify-center">
        {badge && (
          <motion.span
            key={badge.text}
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            className={`cut-sm px-3 py-1 font-display text-xs font-bold tracking-[0.2em] uppercase ${BADGE[badge.tone]}`}
          >
            {badge.text}
          </motion.span>
        )}
      </div>
      <h1 className="line-clamp-2 font-display text-xl leading-7 font-bold tracking-wide text-white uppercase">{title}</h1>
      <p className="mt-1 line-clamp-3 text-sm leading-5 text-steel-300">{hint}</p>
    </div>
  )
}

/** Bottom action row. Same height on every screen, button or not. */
export function BottomBar({ children }: { children?: ReactNode }) {
  return (
    <div className="flex shrink-0 justify-center px-4 pt-2 pb-[max(env(safe-area-inset-bottom),1rem)]">
      <div className="flex h-12 items-center justify-center">{children}</div>
    </div>
  )
}

/** Side columns on wide screens: 16rem (w-64) each, plus the 1.5rem gap. */
const SIDE = 256 + 24

/**
 * The board area between Instructions and BottomBar. Same size on every screen.
 * On wide screens the board sits in the exact middle of the window (lined up with the title),
 * with matching columns on both sides, and the opponent's board right next to it on the right.
 */
export function BoardArea({ board, aside }: { board: (width: number) => ReactNode; aside?: ReactNode }) {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    if (!el) return
    const measure = () => {
      const { width: w, height: h } = el.getBoundingClientRect()
      const wide = window.matchMedia('(min-width: 1024px)').matches
      const room = wide ? w - 2 * SIDE : w
      setWidth(Math.max(120, Math.floor(Math.min(room, h / FRAMED_RATIO, 640))))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [el])
  return (
    <div className="flex min-h-0 flex-1 px-3 lg:px-8">
      <div ref={setEl} className="flex min-h-0 min-w-0 flex-1 items-start justify-center gap-6">
        {/* left column mirrors the right one so the board stays centred and never slides sideways */}
        <div className="hidden min-w-64 flex-1 lg:block" aria-hidden />
        {width > 0 && <div className="shrink-0" style={{ width }}>{board(width)}</div>}
        <div className="hidden min-w-64 flex-1 justify-start lg:flex">{aside}</div>
      </div>
    </div>
  )
}

export function ThinkingDots() {
  return (
    <span className="ml-1 inline-flex gap-1 align-middle" aria-hidden>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-clash-400"
          animate={{ opacity: [0.2, 1, 0.2] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </span>
  )
}

export function PlayArea({
  title,
  hint,
  badge,
  me,
  opponent,
  phase,
  pick,
  onSlot,
  action,
}: {
  title: string
  hint: string
  badge?: TurnBadge | null
  me: PlayerView
  opponent?: PlayerView
  phase: string
  pick: Position | null
  onSlot: (pos: Position) => void
  action: ReactNode
}) {
  return (
    <>
      <Instructions title={title} hint={hint} badge={badge} />
      <BoardArea
        board={() => (
          <Board
            owner="you"
            key={me.id}
            player={me}
            selected={pick}
            canSelect={(s) =>
              phase === 'peek' ? !s.peekVisible && me.peekCount < RULES.peekCount : !s.empty && !s.faceUp && !s.used
            }
            onSelect={onSlot}
          />
        )}
        aside={
          opponent && (
            <aside className="hidden w-64 shrink-0 flex-col lg:flex" aria-label={`${opponent.name}'s board`}>
              <Board player={opponent} owner="name" />
            </aside>
          )
        }
      />
      <BottomBar>{action}</BottomBar>
    </>
  )
}

export function ChooseOpponent({
  title,
  hint,
  badge,
  options,
  onChoose,
}: {
  title: string
  hint: string
  badge?: TurnBadge | null
  options: PlayerView[]
  onChoose: (id: string) => void
}) {
  return (
    <div className="flex flex-1 flex-col items-center overflow-y-auto pb-6">
      <Instructions title={title} hint={hint} badge={badge} />
      <div className="mt-4 grid w-full max-w-3xl gap-4 px-4 sm:grid-cols-3">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => onChoose(o.id)}
            className="cut group flex flex-col items-center gap-3 bg-gradient-to-b from-ink-700/90 to-ink-900/90 p-4 ring-1 ring-steel-400/25 transition hover:ring-clash-400/70"
            aria-label={`Clash with ${o.name}: ${o.prizes.length} wins, ${o.playableCount} cards left`}
          >
            <span className="flex items-center gap-2 font-display text-xl font-bold text-white">
              <Marker seat={o.seat} /> {o.name}
            </span>
            <div className="w-40">
              <Board player={o} />
            </div>
            <span className="flex items-center gap-3 text-sm text-steel-300">
              <Pips filled={o.prizes.length} /> {o.playableCount} cards left
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex min-h-11 w-full items-center justify-between gap-4 px-1 text-left"
    >
      <span className="font-display font-semibold tracking-wide text-steel-100">{label}</span>
      <span className={`relative h-7 w-12 rounded-full transition ${on ? 'bg-clash-500' : 'bg-ink-600'}`}>
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-6' : 'left-1'}`}
        />
      </span>
    </button>
  )
}

export function BotThinking({
  name,
  seat,
  phase,
  board,
  against,
}: {
  name: string
  seat: number
  phase: string
  board: PlayerView
  /** who the computer is battling; "you" when it's the only human */
  against?: string
}) {
  const vs = against === 'you' ? 'you' : against
  const what =
    phase === 'peek'
      ? `is secretly looking at ${RULES.peekCount} of its own cards (not a move)…`
      : phase === 'choose-opponent'
        ? 'is choosing who to clash with…'
        : phase === 'select-defender'
          ? `is picking a card to defend against ${vs}…`
          : `is picking a card to attack ${vs}…`
  const badgeText =
    phase === 'peek' ? `${name} is peeking` : phase === 'select-defender' ? `${name} defends` : `${name}’s turn`
  return (
    <>
      <Instructions
        badge={{ text: badgeText, tone: 'them' }}
        title={
          <>
            <Marker seat={seat} /> {name}
          </>
        }
        hint={
          <>
            {what}
            <ThinkingDots />
          </>
        }
      />
      <BoardArea board={() => <div className="opacity-80 saturate-50"><Board player={board} owner="name" /></div>} />
      <BottomBar>
        <ActionHint>Computer’s turn</ActionHint>
      </BottomBar>
    </>
  )
}

/** Status line in place of a button when the next step is a tap on the board. */
export function ActionHint({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-center px-4 font-display text-sm font-semibold tracking-[0.2em] text-steel-300 uppercase" aria-live="polite">
      {children}
    </div>
  )
}
