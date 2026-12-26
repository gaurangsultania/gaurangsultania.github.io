import { useSyncExternalStore } from 'react'
import { Glass } from './glass/LiquidGlass'

// Phone browsers show an embedded PDF as a single page or a blank box, so they
// get a button that opens the file in their own viewer instead.
const compact = window.matchMedia('(max-width: 640px), (hover: none)')
const onCompactChange = (fn) => {
  compact.addEventListener('change', fn)
  return () => compact.removeEventListener('change', fn)
}

// "…/assets/Groww%20-%20Product%20Teardown.pdf" → "Groww – Product Teardown"
export function fileName(url) {
  const file = url.split(/[?#]/)[0].split('/').pop()
  let name = file
  try { name = decodeURIComponent(file) } catch { /* a stray % in the name */ }
  return name.trim().replace(/\.pdf$/i, '').replace(/ - /g, ' – ')
}

export default function PDFViewer({ url }) {
  const isCompact = useSyncExternalStore(onCompactChange, () => compact.matches)
  const name = fileName(url)
  const link = { href: url, target: '_blank', rel: 'noopener noreferrer' }

  if (isCompact) {
    return (
      <div className="case-file">
        <p className="case-file-name">{name}</p>
        <Glass as="a" size="sm" {...link}>Open the PDF ↗</Glass>
      </div>
    )
  }

  return (
    <div className="case-frame">
      <div className="case-frame-bar">
        <span>{name}</span>
        <a {...link}>Open in new tab ↗</a>
      </div>
      {/* navpanes=0: Chrome's page thumbnails would take half the column */}
      <iframe src={`${url}#navpanes=0`} title={name} loading="lazy" className="case-pdf" />
    </div>
  )
}
