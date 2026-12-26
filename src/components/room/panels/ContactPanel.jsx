import { Glass } from '../../glass/LiquidGlass'
import { contactLinks } from '../../Contact'

export default function ContactPanel() {
  return (
    <>
      <p className="room-panel__line">The best conversations start with a real question.</p>
      <div className="room-links">
        {contactLinks.map((l) => (
          <Glass
            key={l.label}
            as="a"
            href={l.href}
            target={l.href.startsWith('mailto') ? undefined : '_blank'}
            rel="noopener noreferrer"
          >
            {l.label}
          </Glass>
        ))}
      </div>
    </>
  )
}
