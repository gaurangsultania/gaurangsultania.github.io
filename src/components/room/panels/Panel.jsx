import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { lockScroll } from '../../../lib/smoothScroll'

// A sheet that slides over the room. The room keeps breathing behind it
// (paused, to save battery) and Esc / the backdrop / ✕ close it.
export default function Panel({ title, kicker, accent, side = 'right', onClose, children }) {
  const sheet = useRef(null)

  useEffect(() => {
    lockScroll(true)
    const prev = document.activeElement
    sheet.current?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      lockScroll(false)
      prev?.focus?.({ preventScroll: true })
    }
  }, [onClose])

  return (
    <motion.div
      className={`room-panel-layer room-panel-layer--${side}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="room-panel-backdrop" onClick={onClose} />
      <motion.section
        ref={sheet}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="room-panel"
        style={{ '--accent': accent }}
        initial={{ x: side === 'left' ? -40 : 40, y: 0, opacity: 0, rotate: side === 'left' ? -1.5 : 1.5 }}
        animate={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
        exit={{ x: side === 'left' ? -40 : 40, opacity: 0, rotate: side === 'left' ? -1 : 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      >
        <header className="room-panel__head">
          <div>
            {kicker && <p className="room-panel__kicker">{kicker}</p>}
            <h2 className="room-panel__title">{title}</h2>
          </div>
          <button type="button" className="room-btn room-btn--round" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <div className="room-panel__body" data-lenis-prevent>
          {children}
        </div>
      </motion.section>
    </motion.div>
  )
}
