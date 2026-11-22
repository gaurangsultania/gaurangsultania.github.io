import { Defs, ShellBack, DecorFront } from './art/Shell'
import { HOTSPOTS, VIEWBOX } from './hotspots'

const LABEL_CHAR = 12.5 // approx. width of a Fredoka glyph at 22px

function Label({ id, label, caption, anchor, hot, onHover, onOpen }) {
  const w = label.length * LABEL_CHAR + 44
  const [x, y] = anchor
  return (
    <g
      className={`room-label${hot ? ' is-hot' : ''}`}
      transform={`translate(${x} ${y})`}
      onMouseEnter={() => onHover(id)}
      onMouseLeave={() => onHover(null)}
      onClick={() => onOpen(id)}
      aria-hidden="true"
    >
      <g className="room-label__float" style={{ animationDelay: `${(x % 7) * -0.4}s` }}>
        <g className="room-label__pop">
          <rect x={-w / 2} y={-14} width={w} height={40} rx={20} fill="#4a2c2a" />
          <rect x={-w / 2} y={-20} width={w} height={40} rx={20} fill="#fffaf2" stroke="#4a2c2a" strokeWidth={3} />
          <text x={0} y={7} textAnchor="middle" className="room-label__text">
            {label}
          </text>
          <text x={0} y={44} textAnchor="middle" className="room-label__caption">
            {caption}
          </text>
        </g>
      </g>
    </g>
  )
}

export default function RoomArt({ hot, onHover, onOpen }) {
  const key = (id) => (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onOpen(id)
    }
  }
  return (
    <svg
      className="room-svg"
      viewBox={`${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.w} ${VIEWBOX.h}`}
      role="group"
      aria-label="Gaurang's room. Each corner opens a part of the portfolio."
    >
      <Defs />
      <ellipse cx={800} cy={930} rx={500} ry={36} fill="#4a2c2a" opacity={0.1} />
      <ShellBack />
      {HOTSPOTS.map(({ id, label, Art }) => (
        <g
          key={id}
          className={`hotspot${hot === id ? ' is-hot' : ''}`}
          role="button"
          tabIndex={0}
          aria-label={`${label}: open`}
          onMouseEnter={() => onHover(id)}
          onMouseLeave={() => onHover(null)}
          onFocus={() => onHover(id)}
          onBlur={() => onHover(null)}
          onClick={() => onOpen(id)}
          onKeyDown={key(id)}
        >
          <Art />
        </g>
      ))}
      <DecorFront />
      {HOTSPOTS.map((h) => (
        <Label key={h.id} {...h} hot={hot === h.id} onHover={onHover} onOpen={onOpen} />
      ))}
    </svg>
  )
}
