import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import RoomArt from './RoomArt'
import { MOBILE_FOCUS_X, VIEWBOX } from './hotspots'
import { C } from './iso'
import Panel from './panels/Panel'
import WorkPanel from './panels/WorkPanel'
import MusicPanel from './panels/MusicPanel'
import ReadingPanel from './panels/ReadingPanel'
import PhotosPanel from './panels/PhotosPanel'
import ContactPanel from './panels/ContactPanel'
import { scrollToTarget } from '../../lib/smoothScroll'
import './room.css'

// The world behind the door: one cosy isometric room. Each corner opens a
// panel; the open corner lives in the URL (?corner=music) so it's linkable
// and the browser's Back button closes it.

const PANELS = {
  product: { title: 'Product', kicker: 'the desk', accent: C.mustard, body: () => <WorkPanel initial="product" /> },
  tech: { title: 'Technology', kicker: 'the workbench', accent: C.blue, body: () => <WorkPanel initial="tech" /> },
  work: { title: 'Work', kicker: 'everything I have made', accent: C.peach, body: () => <WorkPanel initial="work" /> },
  music: { title: 'Music', kicker: 'the studio corner', accent: C.berry, body: () => <MusicPanel /> },
  reading: { title: 'Reading', kicker: 'the nook', accent: C.sage, body: () => <ReadingPanel /> },
  photos: { title: 'Photos', kicker: 'the pinboard', accent: C.lavender, body: () => <PhotosPanel /> },
  contact: { title: 'Say hello', kicker: 'the mailbox', accent: C.terracotta, body: () => <ContactPanel /> },
}

export function useCorner() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const corner = PANELS[params.get('corner')] ? params.get('corner') : null

  const open = useCallback(
    (id) => setParams({ corner: id }, { state: { fromRoom: true }, preventScrollReset: true }),
    [setParams]
  )
  const close = useCallback(() => {
    if (location.state?.fromRoom) navigate(-1)
    else setParams({}, { replace: true, preventScrollReset: true })
  }, [location.state, navigate, setParams])

  return { corner, open, close }
}

export default function Room() {
  const { corner, open, close } = useCorner()
  const [hot, setHot] = useState(null)
  const [inView, setInView] = useState(true)
  const [tabHidden, setTabHidden] = useState(() => document.hidden)
  const sectionRef = useRef(null)
  const scrollerRef = useRef(null)

  // nothing needs to breathe while nobody is looking
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        setInView(e.isIntersecting)
        // lets shared chrome (the sound toggle) switch to the room's style
        document.documentElement.classList.toggle('in-room', e.intersectionRatio > 0.5)
      },
      { threshold: [0, 0.02, 0.5, 1] }
    )
    io.observe(sectionRef.current)
    const onVis = () => setTabHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      io.disconnect()
      document.documentElement.classList.remove('in-room')
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  // on a narrow screen the room pans sideways; start on the work desks
  useLayoutEffect(() => {
    const el = scrollerRef.current
    if (!el || el.scrollWidth <= el.clientWidth) return
    const frac = (MOBILE_FOCUS_X - VIEWBOX.x) / VIEWBOX.w
    el.scrollLeft = frac * el.scrollWidth - el.clientWidth / 2
  }, [])

  const openCorner = useCallback(
    (id) => {
      setHot(null)
      open(id)
    },
    [open]
  )

  const panel = corner && PANELS[corner]
  const paused = !!corner || !inView || tabHidden

  return (
    <section id="room" ref={sectionRef} className="room-section" aria-label="Gaurang's room">
      <div ref={scrollerRef} className="room-scroller">
        <div className={`room-stage${paused ? ' is-paused' : ''}`}>
          <RoomArt hot={hot} onHover={setHot} onOpen={openCorner} />
        </div>
      </div>
      <p className="room-hint">
        <span className="room-hint--wide">Every corner is a part of me. Click around.</span>
        <span className="room-hint--narrow">Drag to look around · tap a label</span>
      </p>

      {createPortal(
        <AnimatePresence>
          {panel && (
            <Panel key={corner} title={panel.title} kicker={panel.kicker} accent={panel.accent} onClose={close}>
              {panel.body()}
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
      <button type="button" className="room-btn room-btn--ghost" onClick={() => scrollToTarget(0)} title="Back out to the stars">
        <span aria-hidden="true">✦</span>
        <span className="room-bar__name">Gaurang Sultania</span>
      </button>
      <div className="room-bar__right">
        <button type="button" className="room-btn" onClick={() => open('work')}>Work</button>
        <button type="button" className="room-btn" onClick={() => open('contact')}>Contact</button>
        <button type="button" className="room-btn room-btn--ghost" onClick={onListView}>
          <span aria-hidden="true">☰</span>
          <span className="room-bar__wide">List view</span>
        </button>
      </div>
    </nav>
  )
}
