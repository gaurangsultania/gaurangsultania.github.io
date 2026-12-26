// What's on the screens in the room: live HTML, projected onto each screen's
// four corners in the painting. Each one is drawn at a fixed 400 × 250 size.

export const SCREEN_W = 400
export const SCREEN_H = 250

const LANES = [
  ['#e86f8f', [[4, 22], [32, 18], [58, 30]]],
  ['#f2c14e', [[10, 30], [48, 34]]],
  ['#9cc08a', [[2, 10], [16, 10], [30, 10], [44, 10], [58, 10], [72, 10], [86, 10]]],
  ['#7fa7c9', [[18, 62]]],
  ['#b8a5da', [[40, 20], [66, 24]]],
]

function Daw() {
  return (
    <div className="scr scr--opaque scr--daw">
      <div className="scr-bar"><i /><i /><i /><span>untitled beat · 85 bpm</span></div>
      <div className="scr-lanes">
        {LANES.map(([c, clips], i) => (
          <div key={i} className="scr-lane">
            {clips.map(([x, w], k) => (
              <b key={k} style={{ left: `${x}%`, width: `${w}%`, background: c }} />
            ))}
          </div>
        ))}
        <div className="scr-playhead" />
      </div>
    </div>
  )
}

function Wireframe() {
  return (
    <div className="scr scr--opaque scr--wire">
      <div className="scr-bar scr-bar--light"><i /><i /><i /><span>roadmap.fig</span></div>
      <div className="scr-wire">
        <div className="scr-card scr-card--hero" />
        <div className="scr-col">
          <div className="scr-line scr-line--accent" />
          <div className="scr-line" />
          <div className="scr-line scr-line--short" />
          <div className="scr-btn" />
        </div>
        <div className="scr-row">
          <div className="scr-card" /><div className="scr-card" /><div className="scr-card" />
        </div>
        <span className="scr-cursor" />
      </div>
    </div>
  )
}

const CODE = [
  [0, 46, '#e86f8f'], [1, 62, '#7fa7c9'], [1, 38, '#f2c14e'], [2, 54, '#9cc08a'], [2, 30, '#ddd'],
  [1, 48, '#7fa7c9'], [0, 22, '#e86f8f'], [0, 58, '#b8a5da'], [1, 42, '#f2c14e'], [2, 66, '#9cc08a'],
  [2, 36, '#ddd'], [1, 50, '#7fa7c9'],
]

function Code() {
  const lines = [...CODE, ...CODE]
  return (
    <div className="scr scr--opaque scr--code">
      <div className="scr-code">
        {lines.map(([indent, w, c], i) => (
          <div key={i} className="scr-codeline" style={{ paddingLeft: `${indent * 8 + 4}%` }}>
            <span style={{ width: `${w}%`, background: c }} />
          </div>
        ))}
      </div>
    </div>
  )
}

// light touches for screens that are already painted
const Playhead = () => (
  <div className="scr scr--overlay"><span className="scr-ph" /></div>
)
const Cursor = () => (
  <div className="scr scr--overlay"><span className="scr-caret" /><span className="scr-pointer" /></div>
)
const Flicker = () => <div className="scr scr--overlay scr--flicker" />

export const SCREENS = { daw: Daw, wireframe: Wireframe, code: Code, playhead: Playhead, cursor: Cursor, flicker: Flicker }
