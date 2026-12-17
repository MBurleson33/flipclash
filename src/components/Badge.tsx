import type { Achievement } from '../lib/achievements'

// Badge art: src/assets/badges/<achievement id>.png (transparent). Placeholder hexagon until it's added.
const files = import.meta.glob('../assets/badges/*.{png,webp}', { eager: true, import: 'default', query: '?url' }) as Record<
  string,
  string
>
const art = new Map(Object.entries(files).map(([p, url]) => [p.split('/').pop()!.replace(/\.[a-z]+$/, ''), url]))

/** A badge: full color when earned, a dark silhouette when locked. */
export function Badge({ a, earned, className = '' }: { a: Achievement; earned: boolean; className?: string }) {
  const img = art.get(a.id)
  const lockedStyle = earned ? undefined : { filter: 'grayscale(1) brightness(0.35)', opacity: 0.8 }
  if (img) return <img src={img} alt="" draggable={false} className={`aspect-square w-full object-contain ${className}`} style={lockedStyle} />
  return (
    <svg viewBox="0 0 100 100" className={`aspect-square w-full ${className}`} style={lockedStyle} aria-hidden>
      <defs>
        <linearGradient id={`rim-${a.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f6f8" />
          <stop offset="0.5" stopColor="#9aa3ad" />
          <stop offset="1" stopColor="#e6e9ec" />
        </linearGradient>
        <radialGradient id={`glow-${a.id}`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor={a.color} stopOpacity="0.85" />
          <stop offset="1" stopColor="#0b1020" />
        </radialGradient>
      </defs>
      <polygon points="50,3 91,26.5 91,73.5 50,97 9,73.5 9,26.5" fill={`url(#rim-${a.id})`} />
      <polygon points="50,11 84,30.5 84,69.5 50,89 16,69.5 16,30.5" fill={`url(#glow-${a.id})`} />
      <text x="50" y="52" textAnchor="middle" dominantBaseline="middle" fontSize="34">
        {earned ? a.icon : '?'}
      </text>
    </svg>
  )
}
