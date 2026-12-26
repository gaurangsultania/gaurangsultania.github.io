import books from '../../../data/books.json'
import posts from '../../../data/posts.json'

export default function ReadingPanel() {
  return (
    <>
      {books.length === 0 ? (
        <p className="room-panel__lead">My reading list lands here soon.</p>
      ) : (
        <ul className="room-list">
          {books.map((b) => (
            <li key={`${b.title}${b.author}`} className="room-row">
              <h3 className="room-row__name">{b.title}</h3>
              {b.note && <p className="room-row__text">{b.note}</p>}
              <p className="room-row__meta">{[b.author, b.year].filter(Boolean).join(' · ')}</p>
            </li>
          ))}
        </ul>
      )}
      {posts.length > 0 && (
        <section className="room-panel__part">
          <h3 className="room-panel__sub">Writing</h3>
          <ul className="room-list">
            {posts.map((p) => (
              <li key={p.id ?? p.title} className="room-row">
                <h4 className="room-row__name">{p.title}</h4>
                {p.date && <p className="room-row__meta">{p.date}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
