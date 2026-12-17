import { useEffect, useRef, useState } from 'react'
import type { GameState } from './engine'
import { load, remove } from './lib/storage'
import { onBackButton } from './lib/native'
import { HomeScreen } from './screens/HomeScreen'
import { ModeScreen } from './screens/ModeScreen'
import { SetupScreen } from './screens/SetupScreen'
import { GameScreen, SAVE_KEY } from './screens/GameScreen'
import { GalleryScreen } from './screens/GalleryScreen'
import { HowToPlayScreen } from './screens/HowToPlayScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { OnlineScreen } from './screens/online/OnlineScreen'
import { RoomScreen } from './screens/online/RoomScreen'
import { normalizeCode } from './online/protocol'
import { markTutorialAsked, TutorialPrompt, tutorialAsked } from './components/TutorialPrompt'

export type Screen = 'home' | 'modes' | 'setup' | 'game' | 'how' | 'gallery' | 'settings' | 'online' | 'room'

export default function App() {
  // An invite link (?room=ABCD) opens straight to the join screen.
  const [inviteCode] = useState(() => normalizeCode(new URLSearchParams(location.search).get('room') ?? ''))
  const [screen, setScreen] = useState<Screen>(inviteCode ? 'online' : 'home')
  // Collection opens on Cards from the menu, or on Card backs from Settings
  const [collectionTab, setCollectionTab] = useState<'cards' | 'backs' | 'stats'>('cards')
  const [collectionFrom, setCollectionFrom] = useState<Screen>('home')
  const [roomCode, setRoomCode] = useState<string | null>(null)
  const [roomName, setRoomName] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  // First time on this device: offer the tutorial before the first game.
  const [askTutorial, setAskTutorial] = useState<Screen | null>(() => (inviteCode && !tutorialAsked() ? 'online' : null))
  const [howReturn, setHowReturn] = useState<Screen | null>(null)
  const [setupMode, setSetupMode] = useState<'local' | 'ai'>('local')
  const [game, setGame] = useState<GameState | null>(() => {
    const saved = load<GameState | null>(SAVE_KEY, null)
    return saved && saved.version === 1 && saved.phase !== 'finished' ? saved : null
  })

  const go = (s: Screen) => {
    setScreen(s)
    document.getElementById('root')?.scrollTo(0, 0)
    window.scrollTo(0, 0)
  }

  const prompt = (
    <TutorialPrompt
      open={!!askTutorial}
      onTutorial={() => {
        markTutorialAsked()
        setHowReturn(askTutorial)
        setAskTutorial(null)
        go('how')
      }}
      onSkip={() => {
        markTutorialAsked()
        const next = askTutorial
        setAskTutorial(null)
        if (next && next !== screen) go(next)
      }}
    />
  )
  // Android back button: step back one screen, close the app from the home screen.
  // During a game or an online room it does nothing, so a stray swipe can't end the match.
  const backRef = useRef<() => boolean>(() => false)
  backRef.current = () => {
    if (askTutorial) {
      setAskTutorial(null)
      return true
    }
    switch (screen) {
      case 'home':
        return false
      case 'game':
      case 'room':
        return true
      case 'setup':
      case 'online':
        go('modes')
        return true
      case 'how':
        if (howReturn) {
          const back = howReturn
          setHowReturn(null)
          go(back)
        } else go(game ? 'game' : 'home')
        return true
      default:
        go('home')
        return true
    }
  }
  useEffect(() => onBackButton(() => backRef.current()), [])

  const playOrAsk = (target: Screen) => {
    if (tutorialAsked()) go(target)
    else setAskTutorial(target)
  }

  return (
    <>
      {renderScreen()}
      {prompt}
    </>
  )

  function renderScreen() {
  switch (screen) {
    case 'modes':
      return (
        <ModeScreen
          onBack={() => go('home')}
          onPick={(m) => {
            if (m === 'online') return go('online')
            setSetupMode(m)
            go('setup')
          }}
        />
      )
    case 'setup':
      return (
        <SetupScreen
          key={setupMode}
          mode={setupMode}
          onBack={() => go('modes')}
          onStart={(g) => {
            setGame(g)
            go('game')
          }}
        />
      )
    case 'game':
      return game ? (
        <GameScreen
          key={game.seed}
          initial={game}
          onExit={(keep) => {
            if (!keep) {
              remove(SAVE_KEY)
              setGame(null)
            }
            go('home')
          }}
          onRestart={(g) => setGame(g)}
          onHowToPlay={() => go('how')}
          onSaved={setGame}
        />
      ) : (
        <HomeScreen hasSave={false} onNav={go} onResume={() => {}} />
      )
    case 'how':
      if (howReturn) {
        return (
          <HowToPlayScreen
            onBack={() => {
              const back = howReturn
              setHowReturn(null)
              go(back)
            }}
            backLabel={howReturn === 'online' ? 'joining' : 'playing'}
          />
        )
      }
      return <HowToPlayScreen onBack={() => go(game ? 'game' : 'home')} backLabel={game ? 'game' : 'home'} />
    case 'online':
      return (
        <>
          <OnlineScreen
            initialCode={inviteCode || undefined}
            onBack={() => {
              if (inviteCode) history.replaceState(null, '', location.pathname)
              go('modes')
            }}
            onEnter={(code, name) => {
              setRoomCode(code)
              setRoomName(name)
              setNotice(null)
              if (location.search) history.replaceState(null, '', location.pathname)
              go('room')
            }}
          />
          {notice && (
            <div className="fixed inset-x-0 bottom-6 flex justify-center px-4" role="status">
              <p className="cut-sm bg-ink-700 px-4 py-2.5 text-sm text-steel-100 ring-1 ring-steel-400/30">{notice}</p>
            </div>
          )}
        </>
      )
    case 'room':
      return roomCode ? (
        <RoomScreen
          code={roomCode}
          name={roomName}
          onExit={(message) => {
            setNotice(message ?? null)
            go('online')
          }}
        />
      ) : null
    case 'gallery':
      return <GalleryScreen onBack={() => go(collectionFrom)} initialTab={collectionTab} />
    case 'settings':
      return (
        <SettingsScreen
          onBack={() => go('home')}
          onCardBacks={() => {
            setCollectionTab('backs')
            setCollectionFrom('settings')
            go('gallery')
          }}
        />
      )
    default:
      return <HomeScreen hasSave={!!game} onNav={(s) => {
            if (s === 'gallery') {
              setCollectionTab('cards')
              setCollectionFrom('home')
            }
            if (s === 'modes') playOrAsk('modes')
            else go(s)
          }} onResume={() => go('game')} />
  }
  }
}
