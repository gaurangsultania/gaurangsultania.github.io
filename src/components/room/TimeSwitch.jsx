import { useSyncExternalStore } from 'react'
import { Glass } from '../glass/LiquidGlass'
import { sky, NAMES } from './scene/timeOfDay'
import { loadPicture } from './scene/config'

// Day, sunset, night: the sun sinks behind the line and the moon comes up.
function Icon({ name }) {
  return (
    <svg className={`time-icon time-icon--${name}`} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <g className="time-icon__sun">
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 3.2v2M12 18.8v2M3.2 12h2M18.8 12h2M5.8 5.8l1.4 1.4M16.8 16.8l1.4 1.4M5.8 18.2l1.4-1.4M16.8 7.2l1.4-1.4" />
      </g>
      <path className="time-icon__line" d="M3 17.5h18" />
      <path className="time-icon__moon" d="M19 14.2A7.6 7.6 0 0 1 9.8 5a7.6 7.6 0 1 0 9.2 9.2Z" />
    </svg>
  )
}

export default function TimeSwitch({ scene, still, away }) {
  const name = useSyncExternalStore(sky.subscribe, sky.name)
  const next = useSyncExternalStore(sky.subscribe, sky.next)
  // the next picture starts loading as soon as a hand comes near
  const ready = () => loadPicture(scene, next)
  return (
    <div className={`room-time${away ? ' is-away' : ''}`}>
      <Glass
        size="sm"
        className="room-glass"
        onPointerEnter={ready}
        onFocus={ready}
        onClick={() => sky.advance({ still })}
        aria-label={`It is ${NAMES[name].toLowerCase()} in the room. Change to ${NAMES[next].toLowerCase()}`}
        title={`Change to ${NAMES[next].toLowerCase()}`}
      >
        <Icon name={name} />
        <span>{NAMES[name]}</span>
      </Glass>
    </div>
  )
}
