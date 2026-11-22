import photos from '../../../data/photos.json'
import { fragments } from '../../Now'
import { SCENES } from '../art/Corners'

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
