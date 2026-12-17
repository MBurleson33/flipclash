// Player stats, kept on this device (localStorage). Counted from the moment this feature shipped.
import { useSyncExternalStore } from 'react'
import type { Difficulty } from '../engine'
import { load, save } from './storage'

export interface Record3 {
  wins: number
  losses: number
  ties: number
}

export interface Stats {
  vsComputer: Record<Difficulty, Record3>
  passPlayGames: number
  online: { games: number; wins: number }
  streak: number
  bestStreak: number
  captured: number
  /** fewest turns in a win against the computer */
  fastestWin: number | null
  /** last few games already counted (so a resumed or re-shown game never counts twice) */
  seen: string[]
  /** online rooms this device created */
  hosted: number
  /** card ids opened in the gallery (for Deck Explorer) */
  opened: string[]
  /** achievement id -> when it was earned (ms) */
  achievements: Record<string, number>
}

const KEY = 'flipclash.stats.v1'
const empty = (): Record3 => ({ wins: 0, losses: 0, ties: 0 })
const fresh = (): Stats => ({
  vsComputer: { easy: empty(), medium: empty(), hard: empty() },
  passPlayGames: 0,
  online: { games: 0, wins: 0 },
  streak: 0,
  bestStreak: 0,
  captured: 0,
  fastestWin: null,
  seen: [],
  hosted: 0,
  opened: [],
  achievements: {},
})

let current: Stats = { ...fresh(), ...load<Partial<Stats>>(KEY, {}) }
const listeners = new Set<() => void>()

function commit(next: Stats) {
  current = next
  save(KEY, next)
  listeners.forEach((l) => l())
}

export function getStats() {
  return current
}

/** Apply a change and save it (used by achievements, hosting and the gallery). */
export function updateStats(change: (s: Stats) => void) {
  const s: Stats = structuredClone(current)
  change(s)
  commit(s)
}

export function useStats(): Stats {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}

const LEVELS: Difficulty[] = ['easy', 'medium', 'hard']

/** One finished game. `gameKey` identifies the game so it's only counted once. */
export function recordGame(
  gameKey: string,
  g:
    | { kind: 'computer'; level: Difficulty; outcome: 'win' | 'loss' | 'tie'; turns: number; captured: number }
    | { kind: 'passplay' }
    | { kind: 'online'; won: boolean; captured: number },
) {
  if (current.seen.includes(gameKey)) return false
  const s: Stats = structuredClone(current)
  s.seen = [...s.seen, gameKey].slice(-30)
  if (g.kind === 'computer') {
    const r = s.vsComputer[g.level]
    if (g.outcome === 'win') r.wins++
    else if (g.outcome === 'loss') r.losses++
    else r.ties++
    s.streak = g.outcome === 'win' ? s.streak + 1 : 0
    s.bestStreak = Math.max(s.bestStreak, s.streak)
    s.captured += g.captured
    if (g.outcome === 'win') s.fastestWin = s.fastestWin === null ? g.turns : Math.min(s.fastestWin, g.turns)
  } else if (g.kind === 'passplay') {
    s.passPlayGames++
  } else {
    s.online.games++
    if (g.won) s.online.wins++
    s.captured += g.captured
  }
  commit(s)
  return true
}

/** The toughest computer level in a game. */
export function topLevel(bots: (Difficulty | null)[]): Difficulty | null {
  let top: Difficulty | null = null
  for (const b of bots) if (b && (!top || LEVELS.indexOf(b) > LEVELS.indexOf(top))) top = b
  return top
}

export function totalGames(s: Stats) {
  const c = LEVELS.reduce((n, l) => n + s.vsComputer[l].wins + s.vsComputer[l].losses + s.vsComputer[l].ties, 0)
  return c + s.passPlayGames + s.online.games
}
