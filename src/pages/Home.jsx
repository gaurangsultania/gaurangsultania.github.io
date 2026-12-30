import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Glass } from '../components/glass/LiquidGlass'
import Navbar from '../components/Navbar'
import CosmicLanding, { resetJourney } from '../components/cosmic/CosmicLanding'
import Projects from '../components/Projects'
import Blog from '../components/Blog'
import Now from '../components/Now'
import Contact from '../components/Contact'
import Music from '../components/Music'
import Room, { RoomBar } from '../components/room/Room'
import { getView, setView } from '../components/room/session'
import { prefetchScene } from '../components/room/scene/config'
import { asked } from '../components/room/scene/timeOfDay'
import { useNotion } from '../hooks/useNotion'
import { journey } from '../components/cosmic/journey'
import { scrollToTarget, startSmoothScroll, stopSmoothScroll } from '../lib/smoothScroll'

// The site lives behind the door. Until it is opened the page ends at the
// landing. Behind it is the room (or, for those who prefer, a plain list).
// Coming back from a case study (location.state.section) or arriving on a
// corner link (?corner=music) skips the walk with the door already open, and so
// does asking for a time of day (?time=18:30).

export default function Home() {
  const { projects, posts } = useNotion()
  const location = useLocation()
  const [params] = useSearchParams()
  // read once: later navigations (opening a corner) must not re-run the landing
  const [returnTo] = useState(() => location.state?.section ?? (params.get('corner') || asked ? 'room' : undefined))
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [opened, setOpened] = useState(() => reduced || !!returnTo)
  const [entered, setEntered] = useState(false)
  const [view, setViewState] = useState(getView)

  // set before the landing's first frame so the scene starts in the right state
  useState(() => resetJourney(reduced || !!returnTo))

  const switchView = useCallback((v) => {
    setView(v)
    setViewState(v)
    // land on the top of whichever world was chosen
    requestAnimationFrame(() => scrollToTarget('#after-cosmic', { immediate: true }))
  }, [])

  useEffect(() => {
    startSmoothScroll()
    return () => stopSmoothScroll()
  }, [])

  // fetch the room's painting while the visitor is still out among the stars
  useEffect(() => {
    if (view !== 'room') return
    const t = setTimeout(prefetchScene, 2500)
    return () => clearTimeout(t)
  }, [view])

  useLayoutEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    if (returnTo) {
      journey.snap = true
      const target = document.getElementById(returnTo) ? `#${returnTo}` : '#after-cosmic'
      scrollToTarget(target, { immediate: true })
    }
    else window.scrollTo(0, 0)
  }, [returnTo])

  const onOpen = useCallback(() => setOpened(true), [])
  const onEntered = useCallback((v) => setEntered(v), [])

  return (
    <div className="min-h-screen">
      <AnimatePresence>
        {(entered || (reduced && opened)) && (
          <motion.div
            className="relative z-50"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            {view === 'room' ? <RoomBar onListView={() => switchView('list')} /> : <Navbar />}
          </motion.div>
        )}
      </AnimatePresence>

      <main className="relative z-10">
        <CosmicLanding opened={opened} entered={entered} onOpen={onOpen} onEntered={onEntered} reduced={reduced} />

        {opened && (
          <div id="after-cosmic">
            {view === 'room' ? (
              <Room />
            ) : (
              <>
            <Projects projects={projects} />
            <Blog posts={posts} />
            <Music />
            <Now />
            <Contact />

            <footer className="py-10 px-6">
              <p className="text-center font-mono text-stone" style={{ fontSize: '10px', letterSpacing: '0.2em' }}>
                © {new Date().getFullYear()} Gaurang Sultania
              </p>
            </footer>
            <div className="room-back">
              <Glass size="sm" className="room-glass" onClick={() => switchView('room')} aria-label="Back to the room">
                ← <span className="room-back__long">Back to the room</span><span className="room-back__short">Room</span>
              </Glass>
            </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
