import photos from '../../../data/photos.json'
import { fragments } from '../../Now'

export default function PhotosPanel() {
  return (
    <>
      {photos.length === 0 ? (
        <p className="room-panel__lead">A few frames I've taken go up here soon.</p>
      ) : (
        <div className="room-photos">
          {photos.map((p) => (
            <figure key={p.file}>
              <img src={`${import.meta.env.BASE_URL}room/photos/${p.file}`} alt={p.caption || 'Photo by Gaurang'} loading="lazy" />
              {p.caption && <figcaption>{p.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}

      <section className="room-panel__part">
        <h3 className="room-panel__sub">Now</h3>
        <dl className="room-now">
          {fragments.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.content}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}
