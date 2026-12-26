import books from '../../../data/books.json'
import posts from '../../../data/posts.json'

const SPINES = ['#e07a5f', '#f2c14e', '#7fa7c9', '#9cc08a', '#d96c8a', '#b8a5da', '#f6b98f']

function Shelf({ items }) {
  // a row of spines; real titles when there are books, blank ones until then
  const spines = items.length ? items : Array.from({ length: 9 }, () => null)
  return (
    <div className="room-shelf" aria-hidden={!items.length}>
      {spines.map((b, i) => (
        <div
          key={i}
          className="room-shelf__spine"
          style={{ background: SPINES[i % SPINES.length], height: `${78 + ((i * 37) % 30)}%` }}
          title={b ? `${b.title} — ${b.author}` : undefined}
        >
          {b && <span>{b.title}</span>}
        </div>
      ))}
    </div>
  )
}

export default function ReadingPanel() {
  return (
    <div>
      <Shelf items={books} />
      {books.length === 0 ? (
        <p className="room-panel__lead">The shelf is being stocked. My reading list lands here soon.</p>
      ) : (
        <ul className="room-list">
          {books.map((b) => (
            <li key={`${b.title}${b.author}`} className="room-list__item">
              <div>
                <p className="room-list__title">{b.title}</p>
                <p className="room-list__meta">
                  {b.author}
                  {b.year ? ` · ${b.year}` : ''}
                </p>
                {b.note && <p className="room-list__note">{b.note}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {posts.length > 0 && (
        <>
          <h3 className="room-panel__sub">Writing</h3>
          <ul className="room-list">
            {posts.map((p) => (
              <li key={p.id ?? p.title} className="room-list__item">
                <p className="room-list__title">{p.title}</p>
                {p.date && <p className="room-list__meta">{p.date}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
