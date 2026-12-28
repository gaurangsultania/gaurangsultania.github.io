import { useEffect, useRef, useState } from 'react'
import { Glass } from '../glass/LiquidGlass'
import { ambient } from './audio'

// The soundtrack switch. Audio may only start from a click, so this is the
// one way in. Three bars beside the label move with the bass, mids and highs
// while it plays. The page going to the background pauses it. On a phone the
// landing shows only an icon, or it would cover the invitations there.

export default function SoundToggle({ onLanding }) {
  const [playing, setPlaying] = useState(ambient.playing)
  const bars = useRef([])

  useEffect(() => ambient.subscribe(setPlaying), [])

  useEffect(() => {
    const onHide = () => { if (document.hidden) ambient.mute() }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  useEffect(() => {
    let raf = 0
    const draw = () => {
      const { bass, mid, high } = ambient.bands
      ;[bass, mid, high].forEach((v, i) => {
        const el = bars.current[i]
        if (el) el.style.transform = `scaleY(${0.25 + Math.min(1, v) * 0.75})`
      })
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className={`sound-toggle fixed bottom-5 right-5 z-[70]${onLanding ? ' is-landing' : ''}`}>
      <Glass
        size="sm"
        onClick={() => ambient.toggle()}
        aria-pressed={playing}
        aria-label={playing ? 'Turn sound off' : 'Turn sound on'}
      >
        <span className="sound-bars" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} ref={(el) => (bars.current[i] = el)} />
          ))}
        </span>
        {!playing && (
          <svg className="sound-muted" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor" />
            <path d="m16 9.5 5 5m0-5-5 5" />
          </svg>
        )}
        <span className="sound-label">{playing ? 'Sound on' : 'Sound off'}</span>
      </Glass>
    </div>
  )
}
