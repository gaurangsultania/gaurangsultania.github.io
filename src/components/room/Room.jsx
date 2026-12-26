import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import RoomScene, { panelSide } from './scene/RoomScene'
import StaticScene, { SceneEditor } from './scene/StaticScene'
import Panel from './panels/Panel'
import WorkPanel from './panels/WorkPanel'
import MusicPanel from './panels/MusicPanel'
import ReadingPanel from './panels/ReadingPanel'
import PhotosPanel from './panels/PhotosPanel'
import ContactPanel from './panels/ContactPanel'
import { scrollToTarget } from '../../lib/smoothScroll'
import './room.css'

// The world behind the door: a painted lo-fi room you stand in. Objects in
// it open panels; the open corner lives in the URL (?corner=music) so it's
// linkable and the browser's Back button closes it. ?edit=1 opens the
// scene editor for tracing hotspots on a new painting.

const C = {
  mustard: '#f2c14e', blue: '#7fa7c9', peach: '#f6b98f', berry: '#d96c8a',
  sage: '#9cc08a', lavender: '#b8a5da', terracotta: '#e07a5f',
}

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
  const [params] = useSearchParams()
  const editing = import.meta.env.DEV && params.get('edit') === '1'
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
        // lets shared chrome (the sound toggle) switch to the room's style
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

  const onFail = useCallback(() => setNoGL(true), [])
  const panel = corner && PANELS[corner]
  const live = !reduced && !noGL

  return (
    <section id="room" ref={sectionRef} className="room-section" aria-label="Gaurang's room">
      {editing ? (
        <SceneEditor />
      ) : live ? (
        <RoomScene corner={corner} running={inView && !tabHidden} onOpen={open} onFail={onFail} />
      ) : (
        <StaticScene onOpen={open} />
      )}
      {!editing && (
        <p className={`room-hint${corner ? ' is-away' : ''}`}>
          <span className="room-hint--wide">Look around. The things in my room open up.</span>
          <span className="room-hint--narrow">Drag to look around · tap the sparkles</span>
        </p>
      )}

      {createPortal(
        <AnimatePresence>
          {panel && (
            <Panel key={corner} title={panel.title} kicker={panel.kicker} accent={panel.accent} side={live ? panelSide(corner) : 'right'} onClose={close}>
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
