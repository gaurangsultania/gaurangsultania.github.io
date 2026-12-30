import { Glass } from '../../glass/LiquidGlass'
import { intro, links, resumeLinks } from '../../../lib/about'

// The About panel. Its corner is still called 'contact' in the code.
export default function ContactPanel() {
  return (
    <>
      <p className="room-about__intro">{intro}</p>
      <ul className="room-list room-about__list">
        {resumeLinks.length > 0 && (
          <li className="room-about__row">
            <h3 className="room-row__name">Resume</h3>
            <div className="room-about__actions">
              {resumeLinks.map((r) => (
                <Glass key={r.label} as="a" size="sm" {...r.props}>
                  {r.label} <span aria-hidden="true">{r.icon}</span>
                </Glass>
              ))}
            </div>
          </li>
        )}
        {links.map((l) => (
          <li key={l.label}>
            <a className="room-about__row room-row--link" {...l.props}>
              <span className="room-row__name">{l.label}</span>
              <span className="room-about__text">{l.text}</span>
              <span className="room-row__arrow" aria-hidden="true">{l.mail ? '→' : '↗'}</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}
