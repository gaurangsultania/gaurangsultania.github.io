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
            <figure key={p.caption} className={p.width > p.height ? 'is-wide' : p.files ? 'is-pair' : undefined}>
              {(p.files ?? [p.file]).map((file, i, all) => (
                <img
                  key={file}
                  src={`${import.meta.env.BASE_URL}room/photos/${file}`}
                  alt={all.length > 1 ? `${p.caption}, ${i + 1} of ${all.length}` : p.caption}
                  width={p.width}
                  height={p.height}
                  loading="lazy"
                />
              ))}
              <figcaption>{[p.caption, p.place].filter(Boolean).join(', ')}</figcaption>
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
