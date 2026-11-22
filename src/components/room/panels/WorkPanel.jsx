import { useState } from 'react'
import { Link } from 'react-router-dom'
import projects from '../../../data/projects.json'
import { rememberCorner } from '../session'

export const PRODUCT_TAGS = ['Strategy', 'UX', 'Teardown']
export const TECH_TAGS = ['Prototype', 'Vibe-Coding']

const TABS = [
  { id: 'product', label: 'Product', tags: PRODUCT_TAGS },
  { id: 'tech', label: 'Technology', tags: TECH_TAGS },
  { id: 'work', label: 'All work', tags: null },
]

const cats = (p) => (Array.isArray(p.category) ? p.category : [p.category]).filter(Boolean)

const sorted = [...projects].sort((a, b) => {
  if (a.featured && !b.featured) return -1
  if (!a.featured && b.featured) return 1
  return (a.order ?? 99) - (b.order ?? 99)
})

const BLURB = {
  product: 'Strategy, UX and teardowns: how I think about problems before anything gets built.',
  tech: 'Prototypes and things I vibe-coded into existence.',
  work: 'Everything, in one place.',
}

function Card({ project, corner }) {
  const inner = (
    <>
      <div className="room-card__top">
        <h3 className="room-card__title">{project.name}</h3>
        <span className="room-card__arrow" aria-hidden="true">→</span>
      </div>
      {project.tagline && <p className="room-card__text">{project.tagline}</p>}
      <div className="room-card__chips">
        {cats(project).map((c) => (
          <span key={c} className="room-chip">{c}</span>
        ))}
        {project.videoURL && <span className="room-chip room-chip--alt">▶ video</span>}
        {project.attachmentURL && <span className="room-chip room-chip--alt">PDF</span>}
      </div>
    </>
  )
  if (!project.caseStudyPageId) return <div className="room-card">{inner}</div>
  return (
    <Link to={`/projects/${project.slug}`} className="room-card room-card--link" onClick={() => rememberCorner(corner)}>
      {inner}
    </Link>
  )
}

export default function WorkPanel({ initial = 'work' }) {
  const [tab, setTab] = useState(initial)
  const tags = TABS.find((t) => t.id === tab)?.tags
  const list = tags ? sorted.filter((p) => cats(p).some((c) => tags.includes(c))) : sorted

  return (
    <div>
      <div className="room-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`room-tab${tab === t.id ? ' is-active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="room-panel__lead">{BLURB[tab]}</p>
      <div className="room-cards">
        {list.map((p) => (
          <Card key={p.id} project={p} corner={tab} />
        ))}
      </div>
    </div>
  )
}
