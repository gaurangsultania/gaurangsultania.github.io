import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion, useIsPresent, useReducedMotion } from 'framer-motion'
import { Glass } from '../../glass/LiquidGlass'
import { lockScroll } from '../../../lib/smoothScroll'

const EASE = [0.22, 1, 0.36, 1]
const SLIDE = 24

// The layer itself never fades: an element that is part transparent cuts the
// panel's blur off from the painting. The backdrop and the slate each fade.
const LAYER = { out: {}, in: {} }
const FADE = {
  out: { opacity: 0, transition: { duration: 0.2 } },
  in: { opacity: 1, transition: { duration: 0.35 } },
}

// While a panel is open nothing behind it can be reached, by Tab or otherwise: not
// the page, and not the sound button, which sits beside it in the body.
// Counted, because one panel can open while the last is still leaving.
let openPanels = 0
function coverPage(covered) {
  openPanels += covered ? 1 : -1
  document
    .querySelectorAll('body > :not(.room-panel-layer)')
    .forEach((el) => el.toggleAttribute('inert', openPanels > 0))
}

// A slate that slides over the room. The room keeps breathing beside it, and
// Esc / the backdrop / ✕ close it. `light` is the glow along its top edge.
export default function Panel({ title, kicker, light, side = 'right', onClose, children }) {
  const sheet = useRef(null)
  const still = useReducedMotion()
  const [narrow] = useState(() => window.matchMedia('(max-width: 640px)').matches)

  // read through a ref: switching tabs changes the address, and with it
  // onClose, which must not send focus back to the top of the panel
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  // closing goes back in history, so a second press during the exit must do
  // nothing, or it would leave the site
  const present = useIsPresent()
  const closing = useRef(false)
  useEffect(() => {
    closing.current = !present
  }, [present, onClose]) // a new onClose: reopened before the exit was drawn
  const close = () => {
    if (closing.current) return
    closing.current = true
    closeRef.current()
  }

  // a layout effect, so the page is reachable again before a case study opened
  // from here asks for the focus
  useLayoutEffect(() => {
    const prev = document.activeElement
    sheet.current?.focus({ preventScroll: true })
    coverPage(true)
    return () => {
      coverPage(false)
      prev?.focus?.({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    lockScroll(true)
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      lockScroll(false)
    }
  }, [])

  const from = narrow ? { y: SLIDE } : { x: side === 'left' ? -SLIDE : SLIDE }
  const slate = still
    ? FADE
    : {
        out: { opacity: 0, ...from, transition: { duration: 0.2, ease: 'easeIn' } },
        in: { opacity: 1, x: 0, y: 0, transition: { duration: 0.45, ease: EASE } },
      }

  return (
    <motion.div
      className={`room-panel-layer room-panel-layer--${side}`}
      variants={LAYER}
      initial="out"
      animate="in"
      exit="out"
    >
      <motion.div className="room-panel-backdrop" variants={FADE} onClick={close} />
      <motion.section
        ref={sheet}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="room-panel"
        style={{ '--ob-light': light }}
        variants={slate}
      >
        <header className="room-panel__head">
          <div>
            <p className="room-panel__kicker">{kicker}</p>
            <h2 className="room-panel__title">{title}</h2>
          </div>
          <Glass size="sm" className="room-close" onClick={close} aria-label="Close">
            <span aria-hidden="true">✕</span>
          </Glass>
        </header>
        <div className="room-panel__body" data-lenis-prevent>
          {children}
        </div>
      </motion.section>
    </motion.div>
  )
}
