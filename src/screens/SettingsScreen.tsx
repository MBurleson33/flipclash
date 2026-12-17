import { Backdrop, ScreenHeader } from '../components/ui'
import { useSettings } from '../lib/settings'
import { play } from '../lib/audio'
import { Toggle } from './game/parts'
import { isNative } from '../lib/native'
import { usePro } from '../lib/pro'
import { Button } from '../components/ui'
import { CARD_BACKS } from '../components/CardFace'

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { settings, update } = useSettings()
  const pro = usePro()
  return (
    <main className="min-h-dvh">
      <Backdrop />
      <ScreenHeader title="Settings" onBack={onBack} />
      <div className="mx-auto flex max-w-md flex-col gap-4 p-4">
        <section className="cut bg-ink-800/90 p-4 ring-1 ring-steel-400/20">
          <h2 className="mb-2 font-display text-sm font-semibold tracking-widest text-steel-400 uppercase">Audio</h2>
          <Toggle
            label="Sound effects"
            on={settings.sound}
            onChange={(v) => {
              update({ sound: v })
              if (v) setTimeout(() => play('capture'), 60)
            }}
          />
          <label className="mt-3 flex items-center gap-4 px-1">
            <span className="font-display font-semibold text-steel-100">Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              disabled={!settings.sound}
              onChange={(e) => update({ volume: Number(e.target.value) })}
              onPointerUp={() => play('select')}
              className="flex-1 accent-[#e8231a] disabled:opacity-40"
              aria-label="Game volume"
            />
          </label>
          {isNative && (
            <div className="mt-3">
              <Toggle
                label="Vibration"
                on={settings.vibration}
                onChange={(v) => {
                  update({ vibration: v })
                  if (v) setTimeout(() => play('clash'), 60)
                }}
              />
            </div>
          )}
        </section>

        {pro.sellable && (
          <section className="cut bg-ink-800/90 p-4 ring-1 ring-steel-400/20">
            <h2 className="mb-2 font-display text-sm font-semibold tracking-widest text-steel-400 uppercase">Flip Clash Pro</h2>
            <p className="px-1 text-steel-200">
              {pro.isPro ? 'Pro is unlocked. Thanks for supporting Flip Clash!' : 'Hard computer, hosting online rooms, and every future Pro extra.'}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant={pro.isPro ? 'metal' : 'primary'} className="px-2 text-sm" onClick={() => pro.askPro('settings')}>
                {pro.isPro ? 'What’s in Pro' : pro.price ? `Get Pro · ${pro.price}` : 'Get Pro'}
              </Button>
              <Button variant="metal" className="px-2 text-sm" onClick={() => void pro.restore()}>
                Restore purchases
              </Button>
            </div>
          </section>
        )}

        <section className="cut bg-ink-800/90 p-4 ring-1 ring-steel-400/20">
          <h2 className="mb-3 font-display text-sm font-semibold tracking-widest text-steel-400 uppercase">Card back</h2>
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Card back">
            {CARD_BACKS.filter((b) => b.art).map((b) => {
              const locked = b.pro && !pro.isPro
              const on = settings.cardBack === b.id && !locked
              return (
                <button
                  key={b.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => (locked ? pro.askPro('cardBack') : update({ cardBack: b.id }))}
                  className={`cut-sm flex flex-col items-center gap-2 p-2 transition ${
                    on ? 'bg-clash-500/20 ring-2 ring-clash-500' : 'bg-ink-700 ring-1 ring-steel-400/20'
                  }`}
                >
                  <span className="relative block w-full max-w-[7.5rem]">
                    <img src={b.art} alt="" draggable={false} className="card-shape aspect-[5/7] w-full object-cover" />
                    {locked && (
                      <span className="absolute top-1 right-1 rounded bg-clash-500 px-1.5 py-0.5 font-display text-[10px] font-bold tracking-wider text-white">
                        PRO
                      </span>
                    )}
                  </span>
                  <span className={`font-display text-sm font-semibold ${on ? 'text-white' : 'text-steel-200'}`}>{b.name}</span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="cut bg-ink-800/90 p-4 ring-1 ring-steel-400/20">
          <h2 className="mb-2 font-display text-sm font-semibold tracking-widest text-steel-400 uppercase">Motion</h2>
          <div className="mb-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Animation intensity">
            {(['full', 'subtle'] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={settings.intensity === v}
                onClick={() => update({ intensity: v })}
                className={`cut-sm min-h-11 font-display font-semibold tracking-wide uppercase ${
                  settings.intensity === v ? 'bg-clash-500 text-white' : 'bg-ink-700 text-steel-200'
                }`}
              >
                {v === 'full' ? 'Full' : 'Subtle & quick'}
              </button>
            ))}
          </div>
          <Toggle label="Reduced motion" on={settings.reducedMotion} onChange={(v) => update({ reducedMotion: v })} />
          <p className="mt-2 px-1 text-xs text-steel-400">Reduced motion is also turned on automatically if your device asks for it.</p>
        </section>

        <p className="px-1 text-sm text-steel-400">Restart game and Main menu are in the pause menu (☰) during a game.</p>
      </div>
    </main>
  )
}
