import { Link } from 'react-router-dom'
import { PresenceContext, motion } from 'framer-motion'
import { GlassBar } from '../../glass/LiquidGlass'
import { PRODUCT_TAGS, TECH_TAGS, cats, sortedProjects } from '../../../lib/projects'
import { rememberCorner } from '../session'

const TABS = [
  {
    id: 'product',
    label: 'Product',
    tags: PRODUCT_TAGS,
    blurb: 'Strategy, UX and teardowns: how I think about problems before anything gets built.',
  },
  { id: 'tech', label: 'Tech & Games', tags: TECH_TAGS, blurb: 'Prototypes, a game and other things I vibe-coded into existence.' },
  { id: 'work', label: 'All work', tags: null, blurb: 'Everything, in one place.' },
]

function Row({ project, corner }) {
  const linked = !!project.caseStudyPageId
  const meta = [...cats(project), project.videoURL && 'Video', project.attachmentURL && 'PDF'].filter(Boolean)
  const inner = (
    <>
      <div className="room-row__top">
        <h3 className="room-row__name">{project.name}</h3>
        {linked && <span className="room-row__arrow" aria-hidden="true">→</span>}
      </div>
      {project.tagline && <p className="room-row__text">{project.tagline}</p>}
      <p className="room-row__meta">{meta.join(' · ')}</p>
    </>
  )
  if (!linked) return <div className="room-row">{inner}</div>
  return (
    <Link to={`/projects/${project.slug}`} className="room-row room-row--link" onClick={() => rememberCorner(corner)}>
      {inner}
    </Link>
  )
}

// The three work corners are one panel: a tab moves you to another corner, so
// the address, the title and the light always match the list.
export default function WorkPanel({ corner, onCorner }) {
  const { tags, blurb } = TABS.find((t) => t.id === corner)
  const list = tags ? sortedProjects.filter((p) => cats(p).some((c) => tags.includes(c))) : sortedProjects

  return (
    <>
      {/* the sliding drop must stay out of the panel's exit: once it has moved, the
          panel would wait for it for ever and never be taken off the page */}
      <PresenceContext.Provider value={null}>
        <GlassBar className="room-tabs" role="tablist" aria-label="Filter work">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={corner === t.id}
              className={`lg-item${corner === t.id ? ' is-active' : ''}`}
              onClick={() => onCorner(t.id)}
            >
              {corner === t.id && (
                <motion.span layoutId="room-tab-drop" className="lg-drop" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} />
              )}
              {t.label}
            </button>
          ))}
        </GlassBar>
      </PresenceContext.Provider>
      <p className="room-panel__lead">{blurb}</p>
      <ul className="room-list">
        {list.map((p) => (
          <li key={p.id}>
            <Row project={p} corner={corner} />
          </li>
        ))}
      </ul>
    </>
  )
}
