import { useSyncExternalStore } from 'react'
import { sky, clock } from './timeOfDay'

// Small live touches on the screens in the room: HTML, projected onto each
// screen's four corners in the picture. Each one is drawn at 400 × 250.

export const SCREEN_W = 400
export const SCREEN_H = 250

// the mixer under the music session: levels that never quite settle. The picture has 16; the
// speaker stands in front of the first two, so those are left alone
const Meters = () => (
  <div className="scr scr-meters">
    {Array.from({ length: 14 }, (_, i) => (
      <i key={i} style={{ animationDuration: `${1.1 + ((i * 7) % 5) * 0.23}s`, animationDelay: `${-((i * 13) % 9) * 0.31}s` }} />
    ))}
  </div>
)

const Caret = () => (
  <div className="scr"><span className="scr-caret" /></div>
)

// the little display on the tech desk tells the visitor's real time
const time = () => {
  const d = new Date()
  d.setHours(...clock())
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[ap]\.?m\.?$/i, '')
}
const Clock = () => <div className="scr scr-clock">{useSyncExternalStore(sky.subscribe, time)}</div>

export const SCREENS = { meters: Meters, caret: Caret, clock: Clock }
