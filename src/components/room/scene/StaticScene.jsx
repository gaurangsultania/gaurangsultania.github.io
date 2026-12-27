import { useState, useSyncExternalStore } from 'react'
import { pictureUrl } from './config'
import { sky } from './timeOfDay'

// The room without WebGL, for reduced motion and older devices: one still
// picture, the nearest to the time of day. Everything is in picture pixels;
// `slice` makes the SVG cover the screen like the canvas does.

const pts = (poly) => poly.map((p) => p.join(',')).join(' ')

export default function StaticScene({ scene, onOpen }) {
  const [W, H] = scene.size
  const [hot, setHot] = useState(null)
  const time = useSyncExternalStore(sky.subscribe, sky.name)
  const tall = scene.id === 'tall'
  const letter = W * (tall ? 0.0175 : 0.0072) // the label is mono, so counting letters sizes its plate

  const edge = W * (tall ? 0.07 : 0.02) // a cover crop trims the sides

  return (
    <svg
      className="room-static"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio={tall ? 'xMidYMin slice' : 'xMidYMid slice'}
      role="group"
      aria-label="Gaurang's room"
    >
      <image href={pictureUrl(scene, time)} width={W} height={H} />
      {scene.hotspots.map((h) => {
        const half = (h.label.length * letter) / 2 + letter * 1.4
        const x = Math.min(Math.max(h.at[0], half + edge), W - edge - half)
        return (
          <g
            key={h.id}
            role="button"
            tabIndex={0}
            aria-label={`${h.label}: ${h.caption}`}
            className={`room-static__spot${hot === h.id ? ' is-hot' : ''}`}
            onMouseEnter={() => setHot(h.id)}
            onMouseLeave={() => setHot(null)}
            onFocus={() => setHot(h.id)}
            onBlur={() => setHot(null)}
            onClick={() => onOpen(h.id)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(h.id))}
          >
            <polygon points={pts(h.points)} strokeWidth={W / 900} />
            <rect x={x - half} y={h.at[1] - letter * 1.7} width={half * 2} height={letter * 3.4} rx={letter * 1.7} />
            <text x={x} y={h.at[1] + letter * 0.55} textAnchor="middle" fontSize={letter / 0.6}>{h.label}</text>
          </g>
        )
      })}
    </svg>
  )
}
