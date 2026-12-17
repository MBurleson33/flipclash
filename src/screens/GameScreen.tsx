import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  applyAction,
  createGame,
  currentDecider,
  eligibleOpponents,
  randomSeed,
  RULES,
  viewFor,
  type Action,
  type GameState,
  type Position,
} from '../engine'
import { Board } from '../components/Board'
import { Backdrop, Button, Dialog } from '../components/ui'
import { useSettings } from '../lib/settings'
import { load, save } from '../lib/storage'
import { botAct, type BotMemory } from '../ai/bot'
import { preloadCardArt } from '../lib/art'
import { Handoff } from './game/Handoff'
import { ActionHint, BotThinking, ChooseOpponent, PlayArea, PlayerChip, Toggle, type TurnBadge } from './game/parts'
import { RevealStage } from './game/RevealStage'
import { Victory } from './game/Victory'
import { usePro } from '../lib/pro'
import { recordGame, topLevel } from '../lib/stats'
import { checkAchievements } from '../lib/achievements'
import { CARD_BACKS, LEVEL_LABEL, type CardBackInfo } from '../components/CardFace'

export const SAVE_KEY = 'flipclash.game.v1'
const PEEK_SECONDS = 5
const BOT_MEM_KEY = 'flipclash.botmem.v1'

interface Props {
  initial: GameState
  onExit: (keepSave: boolean) => void
  onRestart: (g: GameState) => void
  onHowToPlay: () => void
  onSaved: (g: GameState) => void
}

export function GameScreen({ initial, onExit, onRestart, onHowToPlay, onSaved }: Props) {
  const [state, setState] = useState(initial)
  const [gateId, setGateId] = useState<string | null>(null) // who confirmed the handoff
  const [pick, setPick] = useState<Position | null>(null)
  const [hiding, setHiding] = useState(false)
  const [menu, setMenu] = useState(false)
  const [confirm, setConfirm] = useState<null | 'restart' | 'quit'>(null)
  const [inspect, setInspect] = useState<string | null>(null)
  const [announce, setAnnounce] = useState('')
  const { speed, settings, update } = useSettings()

  useEffect(preloadCardArt, [])

  // Each computer player's private memory of the cards it peeked at (kept across resume).
  const botMemory = useRef<Record<string, BotMemory>>(
    (() => {
      const saved = load<{ seed: number; mem: Record<string, BotMemory> } | null>(BOT_MEM_KEY, null)
      return saved && saved.seed === initial.seed ? saved.mem : {}
    })(),
  )

  const dispatch = useCallback(
    (action: Action) => {
      setState((s) => {
        const r = applyAction(s, action)
        if (!r.ok) {
          setAnnounce(r.error)
          return s
        }
        return r.state
      })
    },
    [setState],
  )

  useEffect(() => {
    save(SAVE_KEY, state)
    onSaved(state)
  }, [state]) // eslint-disable-line react-hooks/exhaustive-deps

  const decider = currentDecider(state)
  const humanCount = state.players.filter((p) => !p.bot).length
  const botTurn = !!decider?.bot
  // Only pass the device around when more than one human is playing.
  const needsHandoff = !!decider && !botTurn && humanCount > 1 && gateId !== decider.id
  const viewerId = decider && !botTurn && !needsHandoff && !hiding ? decider.id : null
  const view = useMemo(() => viewFor(state, viewerId), [state, viewerId])
  const publicView = useMemo(() => viewFor(state, null), [state])
  const me = decider ? view.players.find((p) => p.id === decider.id)! : null
  const active = state.players[state.activeIndex]
  const defender = state.defenderId ? state.players.find((p) => p.id === state.defenderId)! : null

  // Computer turns: think for a moment, then act from the bot's own player view.
  useEffect(() => {
    if (!decider?.bot) return
    const base = state.phase === 'peek' ? 420 : state.phase === 'choose-opponent' ? 750 : 950
    const t = setTimeout(
      () => {
        const turn = botAct(state, decider.id, decider.bot!, botMemory.current[decider.id] ?? {})
        if (!turn) return
        botMemory.current = { ...botMemory.current, [decider.id]: turn.memory }
        save(BOT_MEM_KEY, { seed: state.seed, mem: botMemory.current })
        if (turn.action.type === 'CHOOSE_OPPONENT') {
          const opp = state.players.find((p) => p.id === (turn.action as { opponentId: string }).opponentId)
          setAnnounce(`${decider.name} challenges ${opp?.name}.`)
        }
        dispatch(turn.action)
      },
      Math.max(120, base * speed),
    )
    return () => clearTimeout(t)
  }, [state]) // eslint-disable-line react-hooks/exhaustive-deps

  // Reset the local pick when the decision changes hands.
  useEffect(() => setPick(null), [state.phase, decider?.id])

  const handoffMessage = () => {
    switch (state.phase) {
      case 'peek':
        return `Secretly look at ${RULES.peekCount} of your face-down cards. After that you'll have to remember them!`
      case 'choose-opponent':
      case 'select-active':
        return "It's your turn to start a clash."
      case 'select-defender':
        return `${active.name} has challenged you! Pick a card to clash with.`
      default:
        return ''
    }
  }

  // ---------- instruction text ----------
  // With one human (vs computer) the game talks to "you"; with several, it names whoever holds the device.
  const soloId = humanCount === 1 ? (state.players.find((p) => !p.bot)?.id ?? null) : null

  // A gentle Pro offer: only after the one human player beats a Medium computer on their own,
  // a few seconds into the victory screen, at most once a month (pro.tsx decides the timing).
  const { maybeOfferPro } = usePro()
  const beatMedium =
    state.phase === 'finished' &&
    !!soloId &&
    state.result?.winnerIds.length === 1 &&
    state.result.winnerIds[0] === soloId &&
    state.players.some((p) => p.bot === 'medium')
  // Stats and achievements: count each finished game once (keyed by its deal).
  useEffect(() => {
    if (state.phase !== 'finished' || !state.result) return
    const key = `local-${state.seed}`
    if (!soloId) {
      if (recordGame(key, { kind: 'passplay' })) {
        checkAchievements({ mode: 'passplay', won: false, turns: state.turn, players: state.players.length, myPrizes: [], opponentBest: 0, clashesLost: null, ties: null, peekedWins: null })
      }
      return
    }
    const level = topLevel(state.players.map((p) => p.bot))
    if (!level) return
    const winners = state.result.winnerIds
    const outcome = winners.length !== 1 ? (winners.includes(soloId) ? 'tie' : 'loss') : winners[0] === soloId ? 'win' : 'loss'
    const me = state.players.find((p) => p.id === soloId)!
    if (!recordGame(key, { kind: 'computer', level, outcome, turns: state.turn, captured: me.prizes.length })) return
    const mine = state.history.filter((h) => h.attackerId === soloId || h.defenderId === soloId)
    checkAchievements({
      mode: 'computer',
      won: outcome === 'win',
      turns: state.turn,
      players: state.players.length,
      myPrizes: me.prizes.map((id) => state.cards[id].number),
      opponentBest: Math.max(0, ...state.players.filter((p) => p.id !== soloId).map((p) => p.prizes.length)),
      clashesLost: mine.filter((h) => h.winnerId && h.winnerId !== soloId).length,
      ties: mine.filter((h) => h.winnerId === null).length,
      peekedWins: new Set(
        mine.filter((h) => h.attackerId === soloId && h.winnerId === soloId && me.peeked.includes(h.attackerPos)).map((h) => h.attackerPos),
      ).size,
    })
  }, [state.phase]) // eslint-disable-line react-hooks/exhaustive-deps

  // Reward card backs: beating a computer level for the first time wins that level's back.
  const soloWon =
    state.phase === 'finished' && !!soloId && state.result?.winnerIds.length === 1 && state.result.winnerIds[0] === soloId
  const [newBack, setNewBack] = useState<CardBackInfo | null>(null)
  const earnedThisGame = useRef(false)
  useEffect(() => {
    if (!soloWon || earnedThisGame.current) return
    const levels = new Set(state.players.map((p) => p.bot).filter(Boolean))
    const won = CARD_BACKS.filter((b) => b.earn && b.art && levels.has(b.earn) && !settings.earned.includes(b.id))
    if (!won.length) return
    earnedThisGame.current = true
    update({ earned: [...settings.earned, ...won.map((b) => b.id)] })
    window.setTimeout(() => checkAchievements(), 600) // Full Wardrobe
    const t = window.setTimeout(() => setNewBack(won[won.length - 1]), 1800)
    return () => window.clearTimeout(t)
  }, [soloWon]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!beatMedium) return
    // a new card back is celebration enough: no Pro offer after that game
    const t = window.setTimeout(() => !earnedThisGame.current && maybeOfferPro(), 2800)
    return () => window.clearTimeout(t)
  }, [beatMedium, maybeOfferPro])
  const solo = !!soloId
  let title = ''
  let hint = ''
  let badge: TurnBadge | null = null
  if (state.phase === 'peek' && me) {
    title = solo ? `Peek at ${RULES.peekCount} of your cards` : `${me.name}: peek at ${RULES.peekCount} cards`
    hint =
      me.peekCount < RULES.peekCount
        ? `Secretly look at ${RULES.peekCount - me.peekCount} more of your cards. Remember where your high numbers are!`
        : 'Remember them! They flip back over in a moment.'
    badge = { text: solo ? 'Your peek' : `${me.name}’s peek`, tone: 'you' }
  } else if (state.phase === 'choose-opponent') {
    title = solo ? 'Who will you attack?' : `${active.name}: who will you attack?`
    hint = 'Pick who to battle this turn.'
    badge = { text: solo ? 'Your turn · Attack' : `${active.name}’s turn · Attack`, tone: 'you' }
  } else if (state.phase === 'select-active') {
    title = solo ? `Pick a card to attack ${defender?.name}` : `${active.name}: pick a card to attack ${defender?.name}`
    hint = `Tap one of your face-down cards, then Lock in. ${defender?.name} picks a card to defend. Higher number wins.`
    badge = { text: solo ? 'Your turn · Attack' : `${active.name}’s turn · Attack`, tone: 'you' }
  } else if (state.phase === 'select-defender') {
    title = solo ? `${active.name} is attacking! Pick a card to defend` : `${defender?.name}: defend against ${active.name}!`
    hint = `${active.name} already picked a card. Tap one of yours, then Lock in. Higher number wins.`
    badge = { text: solo ? `${active.name} attacks · Defend` : `${defender?.name} defends`, tone: 'defend' }
  }

  const finishPeek = () => {
    if (hiding || !decider) return
    const id = decider.id
    setHiding(true)
    setTimeout(() => {
      dispatch({ type: 'FINISH_PEEK', playerId: id })
      setHiding(false)
    }, 650 * speed + 50)
  }

  // After the 3rd peek, cards hide themselves after a short countdown (or tap to hide sooner).
  const [peekLeft, setPeekLeft] = useState<number | null>(null)
  const peekReady = state.phase === 'peek' && !!me && viewerId === me.id && me.peekCount >= RULES.peekCount && !hiding
  useEffect(() => {
    if (!peekReady) {
      setPeekLeft(null)
      return
    }
    setPeekLeft(PEEK_SECONDS)
    const iv = setInterval(() => setPeekLeft((n) => (n == null ? n : n - 1)), 1000)
    return () => clearInterval(iv)
  }, [peekReady, decider?.id])
  useEffect(() => {
    if (peekLeft === 0) finishPeek()
  }, [peekLeft]) // eslint-disable-line react-hooks/exhaustive-deps

  const lockIn = () => {
    if (pick == null || !decider) return
    dispatch({ type: 'SELECT_CARD', playerId: decider.id, position: pick })
  }

  const restart = () => {
    const g = createGame(
      state.players.map((p) => ({ name: p.name, bot: p.bot })),
      randomSeed(),
    )
    setConfirm(null)
    setMenu(false)
    onRestart(g)
  }

  const showBoard =
    !needsHandoff && !botTurn && me && (state.phase === 'peek' || state.phase === 'select-active' || state.phase === 'select-defender')

  return (
    <div className="fixed inset-0 flex touch-manipulation flex-col overflow-hidden select-none">
      <Backdrop dim={0.62} />
      <div className="sr-only" aria-live="polite">
        {announce}
      </div>

      {/* ---------- top bar ---------- */}
      <header className="flex items-center gap-2 px-3 pt-[max(env(safe-area-inset-top),0.75rem)] pb-2">
        <button
          type="button"
          onClick={() => setMenu(true)}
          className="cut-sm grid h-11 w-11 shrink-0 place-items-center bg-ink-700/85 ring-1 ring-steel-400/30 hover:ring-steel-300/60"
          aria-label="Pause menu"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M5 7h14M5 12h14M5 17h14" />
          </svg>
        </button>
        <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto" role="list" aria-label="Players">
          {publicView.players.map((p) => (
            <PlayerChip
              key={p.id}
              p={p}
              active={state.phase !== 'peek' && state.phase !== 'finished' && p.id === active.id}
              defending={state.phase !== 'peek' && p.id === state.defenderId}
              isYou={p.id === soloId}
              onClick={() => setInspect(p.id)}
            />
          ))}
        </div>
      </header>

      {/* ---------- main ---------- */}
      {state.phase === 'reveal' && (
        <>
          <RevealStage
            turnLabel={`Turn ${state.turn} · Everyone look!`}
            viewerId={soloId}
            key={state.history.length}
            view={publicView}
            onAnnounce={setAnnounce}
            onNext={() => {
              setGateId(null)
              dispatch({ type: 'NEXT_TURN' })
            }}
          />
        </>
      )}

      {botTurn && decider && (
        <BotThinking
          name={decider.name}
          seat={decider.seat}
          phase={state.phase}
          board={publicView.players.find((p) => p.id === decider.id)!}
          against={(() => {
            const other = state.phase === 'select-defender' ? active : state.phase === 'select-active' ? defender : null
            if (!other) return undefined
            return other.id === soloId ? 'you' : other.name
          })()}
        />
      )}

      {!needsHandoff && !botTurn && state.phase === 'choose-opponent' && (
        <ChooseOpponent
          title={title}
          hint={hint}
          badge={badge}
          options={eligibleOpponents(state, active.id).map((o) => publicView.players.find((p) => p.id === o.id)!)}
          onChoose={(id) => dispatch({ type: 'CHOOSE_OPPONENT', playerId: active.id, opponentId: id })}
        />
      )}

      {showBoard && me && (
        <PlayArea
          title={title}
          hint={hint}
          badge={badge}
          me={me}
          opponent={
            state.phase === 'select-active'
              ? publicView.players.find((p) => p.id === state.defenderId)
              : state.phase === 'select-defender'
                ? publicView.players.find((p) => p.id === active.id)
                : undefined
          }
          phase={state.phase}
          pick={pick}
          onSlot={(pos) => {
            if (state.phase === 'peek') {
              dispatch({ type: 'PEEK_CARD', playerId: me.id, position: pos })
            } else {
              setPick((cur) => (cur === pos ? null : pos))
            }
          }}
          action={
            state.phase === 'peek' ? (
              me.peekCount >= RULES.peekCount ? (
                <Button variant="primary" className="min-w-60" disabled={hiding} onClick={finishPeek}>
                  {hiding ? 'Hiding…' : `Hide now${peekLeft ? ` · ${peekLeft}` : ''}`}
                </Button>
              ) : (
                <ActionHint>
                  {`Tap a card to peek · ${me.peekCount} of ${RULES.peekCount}`}
                </ActionHint>
              )
            ) : (
              pick == null ? (
                <ActionHint>Tap a card to pick it</ActionHint>
              ) : (
                <motion.div
                  className="relative"
                  initial={{ y: 8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.18 }}
                >
                  <motion.span
                    className="pointer-events-none absolute -inset-2 rounded-lg bg-clash-500/40 blur-md"
                    animate={{ opacity: [0.25, 0.9, 0.25] }}
                    transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
                    aria-hidden
                  />
                  <Button variant="primary" className="relative min-w-60" onClick={lockIn}>
                    {state.phase === 'select-active' ? 'Lock in card' : 'Lock in & clash!'}
                  </Button>
                </motion.div>
              )
            )
          }
        />
      )}

      <AnimatePresence>
        {needsHandoff && decider && (
          <Handoff
            key={`${decider.id}-${state.phase}`}
            name={decider.name}
            seat={decider.seat}
            message={handoffMessage()}
            onReady={() => {
              setGateId(decider.id)
              setAnnounce(`${decider.name}'s turn. ${handoffMessage()}`)
            }}
          />
        )}
      </AnimatePresence>

      <Dialog
        open={!!newBack}
        title="New card back!"
        onClose={() => setNewBack(null)}
        actions={
          <div className="flex w-full flex-col gap-2">
            <Button
              variant="primary"
              className="w-full"
              onClick={() => {
                if (newBack) update({ cardBack: newBack.id })
                setNewBack(null)
              }}
            >
              Use it now
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => setNewBack(null)}>
              Nice!
            </Button>
          </div>
        }
      >
        {newBack && (
          <div className="flex flex-col items-center gap-3 text-center">
            <motion.img
              src={newBack.art}
              alt=""
              draggable={false}
              className="card-shape aspect-[5/7] w-36 object-cover shadow-[0_0_40px_rgba(245,183,10,0.35)]"
              initial={{ rotateY: 180, scale: 0.6 }}
              animate={{ rotateY: 0, scale: 1 }}
              transition={{ duration: 0.6 * speed }}
            />
            <p className="text-steel-100">
              You beat the {newBack.earn ? LEVEL_LABEL[newBack.earn] : ''} computer and won the{' '}
              <span className="font-display font-semibold text-white">{newBack.name}</span> card back!
            </p>
            <p className="text-sm text-steel-400">Find it any time in Collection → Card backs.</p>
          </div>
        )}
      </Dialog>
      {state.phase === 'finished' && (
        <Victory view={publicView} viewerId={soloId} onPlayAgain={restart} onMenu={() => onExit(false)} />
      )}

      {/* ---------- pause menu ---------- */}
      <Dialog open={menu && !confirm} title="Paused" onClose={() => setMenu(false)}>
        <div className="flex flex-col gap-3">
          <Button variant="primary" onClick={() => setMenu(false)}>
            Resume
          </Button>
          <Button onClick={onHowToPlay}>How to play</Button>
          <div className="cut-sm flex flex-col gap-2 bg-ink-900/70 p-3">
            <Toggle label="Sound" on={settings.sound} onChange={(v) => update({ sound: v })} />
            <Toggle label="Reduced motion" on={settings.reducedMotion} onChange={(v) => update({ reducedMotion: v })} />
          </div>
          <Button onClick={() => setConfirm('restart')}>Restart game</Button>
          <Button onClick={() => setConfirm('quit')}>Main menu</Button>
        </div>
      </Dialog>

      <Dialog
        open={confirm === 'restart'}
        title="Restart game?"
        onClose={() => setConfirm(null)}
        actions={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={restart}>
              Restart
            </Button>
          </>
        }
      >
        The deck will be reshuffled and dealt again with the same players.
      </Dialog>

      <Dialog
        open={confirm === 'quit'}
        title="Leave the game?"
        onClose={() => setConfirm(null)}
        actions={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => onExit(true)}>
              Leave
            </Button>
          </>
        }
      >
        Your game is saved — choose Resume game on the main menu to pick up where you left off.
      </Dialog>

      {/* ---------- inspect a board (public info only) ---------- */}
      <Dialog
        open={!!inspect}
        wide
        title={`${publicView.players.find((p) => p.id === inspect)?.name ?? ''}'s board`}
        onClose={() => setInspect(null)}
        actions={
          <Button variant="primary" onClick={() => setInspect(null)}>
            Close
          </Button>
        }
      >
        {inspect && (
          <div className="mx-auto max-w-[340px]">
            <Board player={publicView.players.find((p) => p.id === inspect)!} owner="name" />
            <p className="mt-3 text-center text-sm text-steel-400">
              Face-down cards stay hidden. Eye badges show the spots this player peeked at.
            </p>
          </div>
        )}
      </Dialog>
    </div>
  )
}
