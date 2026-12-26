import { contactLinks } from '../../Contact'

export default function ContactPanel() {
  return (
    <div>
      <p className="room-panel__lead">The best conversations start with a real question.</p>
      <div className="room-links room-links--stack">
        {contactLinks.map((l) => (
          <a
            key={l.label}
            className="room-btn"
            href={l.href}
            target={l.href.startsWith('mailto') ? undefined : '_blank'}
            rel="noopener noreferrer"
          >
            {l.label}
          </a>
        ))}
      </div>
    </div>
  )
}
