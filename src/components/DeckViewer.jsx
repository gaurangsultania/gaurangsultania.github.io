import { useRef, useState } from 'react'
import decks from '../data/decks.json'
import PDFViewer, { fileName } from './PDFViewer'

const two = (n) => String(n).padStart(2, '0')

function deckFor(url) {
  const file = url.split(/[?#]/)[0].split('/').pop()
  try { return decks[decodeURIComponent(file).trim()] } catch { return decks[file.trim()] }
}

// A deck you scroll through on the page. The slides are images made by
// scripts/render-decks.py, so every browser shows them, phones included.
export default function DeckViewer({ url }) {
  const deck = deckFor(url)
  // a PDF the script hasn't seen yet
  if (!deck) return <PDFViewer url={url} />
  return <Slides key={url} url={url} deck={deck} />
}

function Slides({ url, deck }) {
  const box = useRef(null)
  const [at, setAt] = useState(1)
  const { dir, pages, width, height } = deck
  const name = fileName(url)
  const single = pages === 1

  const onScroll = () => {
    const el = box.current
    const step = el.scrollHeight / pages
    const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 2
    setAt(atEnd ? pages : Math.min(pages, Math.round(el.scrollTop / step) + 1))
  }
  const go = (n) => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const slide = box.current.children[n - 1]
    box.current.scrollTo({ top: slide.offsetTop, behavior: still ? 'instant' : 'smooth' })
  }

  return (
    <figure className={`case-frame case-deck${single ? ' case-deck--single' : ''}`} style={{ '--slide': `${width} / ${height}` }}>
      <figcaption className="case-frame-bar">
        <span className="case-deck-name">{name}</span>
        {!single && (
          <span className="case-deck-nav">
            <button type="button" onClick={() => go(at - 1)} disabled={at === 1} aria-label="Previous slide">↑</button>
            <span>{at} / {pages}</span>
            <button type="button" onClick={() => go(at + 1)} disabled={at === pages} aria-label="Next slide">↓</button>
          </span>
        )}
        <a href={url} target="_blank" rel="noopener noreferrer">Open the PDF ↗</a>
      </figcaption>
      <div
        ref={box}
        className="case-slides"
        onScroll={single ? undefined : onScroll}
        {...(!single && { tabIndex: 0, role: 'region', 'aria-label': `${name}, ${pages} slides` })}
      >
        {Array.from({ length: pages }, (_, i) => (
          <img
            key={i}
            src={`${import.meta.env.BASE_URL}assets/decks/${dir}/${two(i + 1)}.webp`}
            alt={single ? name : `Slide ${i + 1} of ${pages}`}
            width={width}
            height={height}
            loading={i < 2 ? 'eager' : 'lazy'}
            decoding="async"
          />
        ))}
      </div>
    </figure>
  )
}
