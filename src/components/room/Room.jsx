import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import RoomScene, { panelSide } from './scene/RoomScene'
import StaticScene from './scene/StaticScene'
import { pickScene } from './scene/config'
import TimeSwitch from './TimeSwitch'
import Panel from './panels/Panel'
import WorkPanel from './panels/WorkPanel'
import MusicPanel from './panels/MusicPanel'
import ReadingPanel from './panels/ReadingPanel'
import PhotosPanel from './panels/PhotosPanel'
import ContactPanel from './panels/ContactPanel'
import { Glass } from '../glass/LiquidGlass'
import { LIGHTS } from '../../lib/projects'
import { scrollToTarget } from '../../lib/smoothScroll'
import './room.css'

// The world behind the door: a room you stand in, built in Blender (see
// blender/README.md) and lit by the visitor's own time of day. Objects in it
// open panels; the open corner lives in the URL (?corner=music) so it's linkable
// and the browser's Back button closes it. ?time=18:30 shows any other moment.

const PANELS = {
  product: { title: 'Product', kicker: 'the desk', Body: WorkPanel },
  tech: { title: 'Technology & Games', kicker: 'the workbench', Body: WorkPanel },
  work: { title: 'Work', kicker: 'everything I have made', Body: WorkPanel },
  music: { title: 'Music', kicker: 'the studio corner', Body: MusicPanel },
  reading: { title: 'Reading', kicker: 'the nook', Body: ReadingPanel },
  photos: { title: 'Photos', kicker: 'the pinboard', Body: PhotosPanel },
  contact: { title: 'About', kicker: 'who lives here', Body: ContactPanel },
}
// the address says ?corner=about; ?corner=contact, its old name, still works
const ALIASES = { about: 'contact' }

export function useCorner() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const asked = params.get('corner')
  const id = ALIASES[asked] ?? asked
  const corner = PANELS[id] ? id : null

  const open = useCallback(
    (id) => setParams({ corner: id }, { state: { fromRoom: true }, preventScrollReset: true }),
    [setParams]
  )
  // from one corner to another with the panel still open: Back still closes it
  const swap = useCallback(
    (id) => setParams({ corner: id }, { state: location.state, replace: true, preventScrollReset: true }),
    [location.state, setParams]
  )
  const close = useCallback(() => {
    if (location.state?.fromRoom) navigate(-1)
    else setParams({}, { replace: true, preventScrollReset: true })
  }, [location.state, navigate, setParams])

  return { corner, open, swap, close }
}

export default function Room() {
  const { corner, open, swap, close } = useCorner()
  const [scene, setScene] = useState(pickScene)
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [noGL, setNoGL] = useState(false)
  const [inView, setInView] = useState(true)
  const [tabHidden, setTabHidden] = useState(() => document.hidden)
  const sectionRef = useRef(null)

  // nothing needs to breathe while nobody is looking
  useEffect(() => {
    let covering = false
    const io = new IntersectionObserver(
      ([e]) => {
        setInView(e.isIntersecting)
        // lets the sound toggle darken its glass while it sits on the painting
        document.documentElement.classList.toggle('in-room', e.intersectionRatio > 0.5)
        // and lets the galaxy rest while the room fills the screen
        const c = e.intersectionRatio > 0.97
        if (c !== covering) {
          covering = c
          window.dispatchEvent(new CustomEvent('room:cover', { detail: c }))
        }
      },
      { threshold: [0, 0.02, 0.5, 0.97, 1] }
    )
    io.observe(sectionRef.current)
    const onVis = () => setTabHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      io.disconnect()
      document.documentElement.classList.remove('in-room')
      window.dispatchEvent(new CustomEvent('room:cover', { detail: false }))
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  // turning a phone or tablet swaps the upright view for the wide one
  useEffect(() => {
    let width = window.innerWidth
    const onResize = () => {
      setScene(pickScene())
      // the page is held still behind an open panel, and the room must not slide away under it
      if (corner && window.innerWidth !== width) requestAnimationFrame(() => scrollToTarget(sectionRef.current, { immediate: true }))
      width = window.innerWidth
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [corner])

  const onFail = useCallback(() => setNoGL(true), [])
  const panel = corner && PANELS[corner]
  const live = !reduced && !noGL

  return (
    <section id="room" ref={sectionRef} className="room-section" aria-label="Gaurang's room">
      {live ? (
        <RoomScene key={scene.id} scene={scene} corner={corner} running={inView && !tabHidden} onOpen={open} onFail={onFail} />
      ) : (
        <StaticScene scene={scene} onOpen={open} />
      )}
      <p className={`room-hint${corner ? ' is-away' : ''}`}>
        <span className="room-hint--wide">Look around. The things in my room open up.</span>
        <span className="room-hint--narrow">Swipe or pinch to look around, tap to open</span>
      </p>
      <TimeSwitch scene={scene} still={!live} away={!!corner} />

      {createPortal(
        <AnimatePresence>
          {panel && (
            <Panel
              key={panel.Body === WorkPanel ? 'work' : corner}
              title={panel.title}
              kicker={panel.kicker}
              light={LIGHTS[corner]}
              side={live ? panelSide(corner) : 'right'}
              onClose={close}
            >
              <panel.Body corner={corner} onCorner={swap} />
            </Panel>
          )}
        </AnimatePresence>,
        document.body
      )}
    </section>
  )
}

export function RoomBar({ onListView }) {
  const { open } = useCorner()
  return (
    <nav className="room-bar" aria-label="Site">
      <Glass
        size="sm"
        className="room-glass"
        onClick={() => scrollToTarget(0)}
        title="Back out to the stars"
        aria-label="Gaurang Sultania, back out to the stars"
      >
        <span aria-hidden="true">✦</span>
        <span className="room-bar__wide">Gaurang Sultania</span>
      </Glass>
      <div className="room-bar__right">
        <Glass size="sm" className="room-glass" onClick={() => open('work')}>Work</Glass>
        <Glass size="sm" className="room-glass" onClick={() => open('about')}>About</Glass>
        <Glass size="sm" className="room-glass" onClick={onListView} aria-label="List view">
          <span aria-hidden="true">☰</span>
          <span className="room-bar__wide">List view</span>
        </Glass>
      </div>
    </nav>
  )
}
