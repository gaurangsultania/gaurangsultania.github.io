import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { pictureUrl, closePicture } from './config'
import { sky } from './timeOfDay'
import { TALL_BAND, TALL_CENTER } from './geometry'

// The room without WebGL, for reduced motion and older devices: one still
// picture, the nearest to the time of day. Everything is in picture pixels;
// `slice` makes the SVG cover the screen like the canvas does. Upright windows get
// the same closer view as the canvas, and scroll sideways.

const pts = (poly) => poly.map((p) => p.join(',')).join(' ')

export default function StaticScene({ scene, onOpen }) {
  const [W, H] = scene.size
  const [hot, setHot] = useState(null)
  const time = useSyncExternalStore(sky.subscribe, sky.name)
  const tall = scene.id === 'tall'
  const letter = W * (tall ? 0.0076 : 0.0072) // the label is mono, so counting letters sizes its plate

  const band = H * TALL_BAND
  const top = H * TALL_CENTER - band / 2
  const boxRef = useRef(null)
  // a window squarer than the wide picture crops its sides: names stay inside what shows
  const [cropped, setCropped] = useState(0)
  const edge = W * 0.02 + cropped

  // the phone's own pinch zooms this one, and past a point it gets the sharper picture
  const [near, setNear] = useState(false)
  useEffect(() => {
    const view = window.visualViewport
    const look = () => view.scale > 1.4 && setNear(true)
    view?.addEventListener('resize', look)
    return () => view?.removeEventListener('resize', look)
  }, [])
  const close = near && closePicture(scene, time)

  // start in the middle of the room
  useLayoutEffect(() => {
    const el = boxRef.current
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
  }, [scene])

  useLayoutEffect(() => {
    if (tall) return setCropped(0)
    const measure = () => {
      const { clientWidth, clientHeight } = boxRef.current
      setCropped(Math.max(0, (W - (H * clientWidth) / clientHeight) / 2))
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [tall, W, H])

  return (
    <div ref={boxRef} className="room-static-box">
    <svg
      className="room-static"
      viewBox={tall ? `0 ${top} ${W} ${band}` : `0 0 ${W} ${H}`}
      style={tall ? { aspectRatio: `${W} / ${band}` } : undefined}
      preserveAspectRatio="xMidYMid slice"
      role="group"
      aria-label="Gaurang's room"
    >
      <image href={pictureUrl(scene, time)} width={W} height={H} />
      {close && <image key={close.src} href={close.src} y={close.part[0] * H} width={W} height={(close.part[1] - close.part[0]) * H} />}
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
    </div>
  )
}
