import photos from '../../../data/photos.json'
import { fragments } from '../../Now'

// tiny illustrated scenes, standing in until real photos are added
const SCENES = [
  // sunset
  (
    <g key="s">
      <rect width={12} height={10} fill="#f6b98f" />
      <rect y={5} width={12} height={5} fill="#d96c8a" />
      <circle cx={6} cy={5.5} r={2.4} fill="#ffe08a" />
    </g>
  ),
  // mountains
  (
    <g key="m">
      <rect width={12} height={10} fill="#bfe0f5" />
      <path d="M0,10 L4,3 L7,8 L9,5 L12,10 Z" fill="#6f9a63" />
      <path d="M4,3 L5,4.6 L3.2,4.4 Z" fill="#fff" />
    </g>
  ),
  // sea
  (
    <g key="w">
      <rect width={12} height={10} fill="#e9f4ff" />
      <rect y={5} width={12} height={5} fill="#4f7aa3" />
      <path d="M1,7 q1,-1 2,0 t2,0 M6,8.5 q1,-1 2,0 t2,0" stroke="#fff" strokeWidth={0.6} fill="none" />
    </g>
  ),
  // city at night
  (
    <g key="c">
      <rect width={12} height={10} fill="#2b3a67" />
      <path d="M0,10 V6 H2 V4 H4 V7 H6 V3 H8 V6 H10 V5 H12 V10 Z" fill="#46426a" />
      <rect x={6.6} y={4} width={0.8} height={0.8} fill="#ffe08a" />
      <rect x={2.6} y={5} width={0.8} height={0.8} fill="#ffe08a" />
    </g>
  ),
  // flower
  (
    <g key="f">
      <rect width={12} height={10} fill="#fdeccf" />
      <line x1={6} y1={10} x2={6} y2={5} stroke="#6f9a63" strokeWidth={0.8} />
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx={6} cy={2.8} rx={1.1} ry={1.8} fill="#d96c8a" transform={`rotate(${r} 6 4.4)`} />
      ))}
      <circle cx={6} cy={4.4} r={1} fill="#f2c14e" />
    </g>
  ),
]

// stand-ins until real photos are added: the same tiny scenes pinned on the wall
const PLACEHOLDERS = ['golden hour', 'somewhere high', 'by the sea', 'city lights', 'small things']
const TILT = [-3, 2, -1.5, 3, -2]

export default function PhotosPanel() {
  const items = photos.length
    ? photos.map((p) => ({ src: `${import.meta.env.BASE_URL}room/photos/${p.file}`, caption: p.caption }))
    : PLACEHOLDERS.map((caption, i) => ({ scene: SCENES[i], caption }))

  return (
    <div>
      {!photos.length && <p className="room-panel__lead">A few frames I've taken. The real ones go up soon.</p>}
      <div className="room-polaroids">
        {items.map((p, i) => (
          <figure key={i} className="room-polaroid" style={{ '--tilt': `${TILT[i % TILT.length]}deg` }}>
            {p.src ? (
              <img src={p.src} alt={p.caption || 'Photo by Gaurang'} loading="lazy" />
            ) : (
              <svg className="room-polaroid__ph" viewBox="0 1 12 9" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                {p.scene}
              </svg>
            )}
            <figcaption>{p.caption}</figcaption>
          </figure>
        ))}
      </div>

      <div className="room-sticky">
        <p className="room-sticky__title">Now</p>
        {fragments.map((f) => (
          <p key={f.label} className="room-sticky__row">
            <b>{f.label}:</b> {f.content}
          </p>
        ))}
      </div>
    </div>
  )
}
