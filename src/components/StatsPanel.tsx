import type { ReactNode } from 'react'
import type { Difficulty } from '../engine'
import { useState } from 'react'
import { totalGames, useStats } from '../lib/stats'
import { ACHIEVEMENTS, type Achievement } from '../lib/achievements'
import { Badge } from './Badge'
import { Button, Dialog } from './ui'

const LEVELS: { id: Difficulty; label: string; color: string }[] = [
  { id: 'easy', label: 'Easy', color: '#1f7bff' },
  { id: 'medium', label: 'Medium', color: '#8b4dff' },
  { id: 'hard', label: 'Hard', color: '#f5b70a' },
]

/** Player stats for this device: record vs each computer level, streaks and totals. */
export function StatsPanel() {
  const s = useStats()
  const games = totalGames(s)

  if (games === 0) {
    return (
      <div className="flex flex-col gap-4">
        <div className="cut bg-ink-800/90 p-6 text-center ring-1 ring-steel-400/20">
          <p className="font-display text-lg font-semibold text-white">No games yet</p>
          <p className="mt-1 text-steel-300">Play a game and your wins, streaks and records will show up here.</p>
        </div>
        <BadgeWall earned={s.achievements} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-3">
        <Tile label="Games" value={games} />
        <Tile label="Win streak" value={s.streak} sub={`Best ${s.bestStreak}`} />
        <Tile label="Captured" value={s.captured} sub="cards" />
      </div>

      <BadgeWall earned={s.achievements} />

      <Section title="Vs the computer">
        <div className="flex flex-col gap-3">
          {LEVELS.map(({ id, label, color }) => {
            const r = s.vsComputer[id]
            const played = r.wins + r.losses + r.ties
            const pct = played ? Math.round((r.wins / played) * 100) : 0
            return (
              <div key={id}>
                <div className="flex items-baseline justify-between">
                  <span className="font-display font-semibold text-white">{label}</span>
                  <span className="text-sm text-steel-300">
                    {played ? (
                      <>
                        <span className="font-semibold text-white">{r.wins}</span> W · {r.losses} L{r.ties ? ` · ${r.ties} T` : ''} · {pct}%
                      </>
                    ) : (
                      'Not played yet'
                    )}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-700">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                </div>
              </div>
            )
          })}
        </div>
        {s.fastestWin !== null && (
          <p className="mt-3 text-sm text-steel-300">
            Fastest win: <span className="font-semibold text-white">{s.fastestWin} turns</span>
          </p>
        )}
      </Section>

      <Section title="With friends">
        <Row label="Online games" value={s.online.games ? `${s.online.wins} won of ${s.online.games}` : '—'} />
        <Row label="Pass and play games" value={s.passPlayGames || '—'} />
      </Section>

      <p className="px-1 text-center text-xs text-steel-500">Stats are saved on this device.</p>
    </div>
  )
}

function Tile({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="cut flex flex-col items-center bg-ink-800/90 px-2 py-3 text-center ring-1 ring-steel-400/20">
      <span className="font-display text-3xl font-bold text-white tabular-nums">{value}</span>
      <span className="font-display text-xs font-semibold tracking-widest text-steel-400 uppercase">{label}</span>
      {sub && <span className="text-xs text-steel-500">{sub}</span>}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="cut bg-ink-800/90 p-4 ring-1 ring-steel-400/20">
      <h2 className="mb-3 font-display text-sm font-semibold tracking-widest text-steel-400 uppercase">{title}</h2>
      {children}
    </section>
  )
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between py-1">
      <span className="text-steel-200">{label}</span>
      <span className="font-semibold text-white">{value}</span>
    </div>
  )
}

function BadgeWall({ earned }: { earned: Record<string, number> }) {
  const [open, setOpen] = useState<Achievement | null>(null)
  const count = ACHIEVEMENTS.filter((a) => earned[a.id]).length
  return (
    <Section title={`Badges · ${count} of ${ACHIEVEMENTS.length}`}>
      <div className="grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6">
        {ACHIEVEMENTS.map((a) => (
          <button key={a.id} type="button" onClick={() => setOpen(a)} className="flex flex-col items-center gap-1" aria-label={a.name}>
            <Badge a={a} earned={!!earned[a.id]} />
            <span className={`line-clamp-2 text-center text-[11px] leading-tight ${earned[a.id] ? 'text-steel-100' : 'text-steel-500'}`}>
              {a.name}
            </span>
          </button>
        ))}
      </div>
      <Dialog
        open={!!open}
        title={open?.name ?? ''}
        onClose={() => setOpen(null)}
        actions={
          <Button variant="primary" onClick={() => setOpen(null)}>
            Close
          </Button>
        }
      >
        {open && (
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="w-32">
              <Badge a={open} earned={!!earned[open.id]} />
            </div>
            <p className="text-steel-100">{open.description}</p>
            <p className="text-sm text-steel-400">
              {earned[open.id] ? `Earned ${new Date(earned[open.id]).toLocaleDateString()}` : 'Not earned yet'}
            </p>
          </div>
        )}
      </Dialog>
    </Section>
  )
}
