import { gsap } from 'gsap'

// The room follows the visitor's clock. The day is a ring of four stops, and the
// pictures sit on it: morning comes back to daylight through the sunset light.
//   0 day → 1 sunset → 2 night → 3 sunrise (the sunset picture) → 4 day again
const RING = ['day', 'sunset', 'night', 'sunset']
export const NAMES = { day: 'Day', sunset: 'Sunset', night: 'Night' }

// [hour, stop]; straight lines in between
const HOURS = [[0, 2], [5.5, 2], [6.75, 3], [8, 4], [16.5, 4], [18.5, 5], [20, 6], [24, 6]]

export function phaseAt(hour) {
  const i = HOURS.findIndex(([h]) => h > hour)
  const [h0, p0] = HOURS[i - 1]
  const [h1, p1] = HOURS[i]
  return (p0 + ((hour - h0) / (h1 - h0)) * (p1 - p0)) % 4
}

// the two pictures on either side of a moment, and how far it is from a to b
export function mixAt(phase) {
  const p = ((phase % 4) + 4) % 4
  const i = Math.floor(p)
  return { a: RING[i], b: RING[(i + 1) % 4], t: p - i }
}

export const nearest = (phase) => RING[Math.round(((phase % 4) + 4) % 4) % 4]

// one number per picture, e.g. how strongly a lamp glows: blend it the same way
const AT = { day: 0, sunset: 1, night: 2 }
export function blend(values, phase) {
  const { a, b, t } = mixAt(phase)
  return values[AT[a]] * (1 - t) + values[AT[b]] * t
}

// ?time=18:30 shows any moment, before or after the # in the address
function askedTime() {
  const query = window.location.hash.split('?')[1]
  const asked = new URLSearchParams(window.location.search).get('time') ?? new URLSearchParams(query).get('time')
  const m = /^(\d{1,2}):(\d{2})$/.exec(asked ?? '')
  return m && +m[1] < 24 && +m[2] < 60 ? [+m[1], +m[2]] : null
}
export const asked = askedTime()

export function clock() {
  const now = new Date()
  return asked ?? [now.getHours(), now.getMinutes()]
}
const byClock = () => {
  const [h, m] = clock()
  return phaseAt(h + m / 60)
}

// ─── the one moment every part of the room shares ────────────────────────────
const state = { phase: byClock(), chosen: false, target: null }
const listeners = new Set()
const tell = () => listeners.forEach((f) => f())

export const sky = {
  phase: () => state.phase,
  subscribe(f) {
    listeners.add(f)
    return () => listeners.delete(f)
  },
  // the picture the visitor sees, or is on the way to
  name: () => nearest(state.target ?? state.phase),
  // the picture after this one, going forwards
  next: () => nearest(Math.round(state.target ?? state.phase) % 4 === 2 ? 4 : Math.round(state.target ?? state.phase) + 1),
  // Plays the change to the next picture. From then on the visitor's choice
  // holds, whatever the clock says, until the page is loaded again.
  advance({ still = false } = {}) {
    const from = state.target ?? state.phase
    const stop = Math.round(from)
    const to = stop % 4 === 2 ? stop + 2 : stop + 1 // night goes through sunrise to day
    state.chosen = true
    gsap.killTweensOf(state)
    const done = () => {
      state.phase = to % 4
      state.target = null
      tell()
    }
    if (still) return done()
    state.target = to
    tell()
    gsap.to(state, { phase: to, duration: 4, ease: 'sine.inOut', onComplete: done })
  },
}

setInterval(() => {
  if (!state.chosen) state.phase = byClock()
  tell()
}, 15000)
