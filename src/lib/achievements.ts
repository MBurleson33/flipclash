// Achievements: badges earned by playing. Saved with the stats on this device.
// Badge art: drop src/assets/badges/<id>.png (transparent) and it replaces the placeholder automatically.
import { useSyncExternalStore } from 'react'
import { getStats, updateStats, type Stats } from './stats'
import { load } from './storage'

/** What happened in the game that just ended, from this player's point of view. */
export interface GameDetail {
  mode: 'computer' | 'passplay' | 'online'
  won: boolean
  turns: number
  players: number
  /** card numbers this player captured */
  myPrizes: number[]
  /** most prizes any opponent had at the end */
  opponentBest: number
  /** clashes this player lost (null when unknown, e.g. online) */
  clashesLost: number | null
  /** tied clashes this player was in (null when unknown) */
  ties: number | null
  /** different peeked spots this player attacked with and won (null when unknown) */
  peekedWins: number | null
}

export interface Achievement {
  id: string
  name: string
  description: string
  group: 'Getting started' | 'Beat the computer' | 'Streaks & speed' | 'Clash moments' | 'Collector' | 'Online'
  color: string
  icon: string // placeholder until the badge art is added
  /** checked after every game (detail) and whenever stats change (no detail) */
  test: (s: Stats, g: GameDetail | null) => boolean
}

const REWARD_BACKS = ['circuit', 'nebula', 'obsidian']

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-flip', group: 'Getting started', name: 'First Flip', description: 'Finish your first game', color: '#1f7bff', icon: '🃏',
    test: (s) => s.seen.length > 0 },
  { id: 'first-victory', group: 'Getting started', name: 'First Victory', description: 'Win your first game', color: '#f5b70a', icon: '🏆',
    test: (_s, g) => !!g?.won && g.mode !== 'passplay' },
  { id: 'show-off', group: 'Getting started', name: 'Show-off', description: 'Play a pass-and-play game with family or friends', color: '#22c55e', icon: '🙌',
    test: (s) => s.passPlayGames > 0 },

  { id: 'easy-rider', group: 'Beat the computer', name: 'Easy Rider', description: 'Beat the Easy computer 10 times', color: '#1f7bff', icon: '🤖',
    test: (s) => s.vsComputer.easy.wins >= 10 },
  { id: 'medium-master', group: 'Beat the computer', name: 'Medium Master', description: 'Beat the Medium computer 10 times', color: '#8b4dff', icon: '👑',
    test: (s) => s.vsComputer.medium.wins >= 10 },
  { id: 'hard-hero', group: 'Beat the computer', name: 'Hard Hero', description: 'Beat the Hard computer 10 times', color: '#f5b70a', icon: '⚡',
    test: (s) => s.vsComputer.hard.wins >= 10 },
  { id: 'perfect-game', group: 'Beat the computer', name: 'Perfect Game', description: 'Beat the computer without losing a single clash', color: '#e8e1c4', icon: '💎',
    test: (_s, g) => !!g && g.mode === 'computer' && g.won && g.clashesLost === 0 },
  { id: 'comeback-kid', group: 'Beat the computer', name: 'Comeback Kid', description: 'Win after an opponent already had 3 wins', color: '#ff8a1f', icon: '📈',
    test: (_s, g) => !!g && g.won && g.mode !== 'passplay' && g.opponentBest >= 3 },

  { id: 'on-fire', group: 'Streaks & speed', name: 'On Fire', description: 'Win 3 games in a row against the computer', color: '#e8231a', icon: '🔥',
    test: (s) => s.bestStreak >= 3 },
  { id: 'unstoppable', group: 'Streaks & speed', name: 'Unstoppable', description: 'Win 10 games in a row against the computer', color: '#ff5a1f', icon: '☄️',
    test: (s) => s.bestStreak >= 10 },
  { id: 'lightning-fast', group: 'Streaks & speed', name: 'Lightning Fast', description: 'Win in 6 turns or fewer', color: '#facc15', icon: '⏱️',
    test: (_s, g) => !!g && g.won && g.mode !== 'passplay' && g.turns <= 6 },

  { id: 'top-dog', group: 'Clash moments', name: 'Top Dog', description: 'Capture a 13', color: '#f5b70a', icon: '🐶',
    test: (_s, g) => !!g && g.mode !== 'passplay' && g.myPrizes.includes(13) },
  { id: 'even-steven', group: 'Clash moments', name: 'Even Steven', description: 'Tie 3 clashes in one game', color: '#aeb5be', icon: '⚖️',
    test: (_s, g) => !!g && (g.ties ?? 0) >= 3 },
  { id: 'memory-master', group: 'Clash moments', name: 'Memory Master', description: 'Attack with all 3 of your peeked cards and win each clash', color: '#8b4dff', icon: '🧠',
    test: (_s, g) => !!g && (g.peekedWins ?? 0) >= 3 },

  { id: 'full-wardrobe', group: 'Collector', name: 'Full Wardrobe', description: 'Win every reward card back', color: '#ec4899', icon: '🎴',
    test: () => REWARD_BACKS.every((b) => load<{ earned?: string[] }>('flipclash.settings.v1', {}).earned?.includes(b)) },
  { id: 'deck-explorer', group: 'Collector', name: 'Deck Explorer', description: 'Open all 65 cards in the gallery', color: '#14b8a6', icon: '🔎',
    test: (s) => s.opened.length >= 65 },

  { id: 'host-with-the-most', group: 'Online', name: 'Host with the Most', description: 'Host 5 online rooms', color: '#22c55e', icon: '🏠',
    test: (s) => s.hosted >= 5 },
  { id: 'party-starter', group: 'Online', name: 'Party Starter', description: 'Play an online game with 4 players', color: '#f472b6', icon: '🎉',
    test: (_s, g) => !!g && g.mode === 'online' && g.players >= 4 },
]

// ---- newly earned badges, shown one at a time as a toast ----
let queue: Achievement[] = []
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function useToastQueue(): Achievement[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => queue,
  )
}

export function dismissToast() {
  queue = queue.slice(1)
  emit()
}

/** Check every badge not yet earned; returns (and toasts) the newly earned ones. */
export function checkAchievements(detail: GameDetail | null = null): Achievement[] {
  const s = getStats()
  const fresh = ACHIEVEMENTS.filter((a) => !s.achievements[a.id] && a.test(s, detail))
  if (!fresh.length) return []
  const now = Date.now()
  updateStats((x) => {
    for (const a of fresh) x.achievements[a.id] = now
  })
  queue = [...queue, ...fresh]
  emit()
  return fresh
}
