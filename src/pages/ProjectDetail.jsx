import { useParams, Link } from 'react-router-dom'
import { useRef, useLayoutEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { backToWork } from '../components/room/session'
import VideoEmbed from '../components/VideoEmbed'
import DeckViewer from '../components/DeckViewer'
import { Glass } from '../components/glass/LiquidGlass'
import { cats, lightFor, nextProject, sortedProjects } from '../lib/projects'
import './project-detail.css'

// Import all generated case study files at build time
const caseStudyModules = import.meta.glob('../data/case-studies/*.json', { eager: true })

function getCaseStudy(slug) {
  const key = `../data/case-studies/${slug}.json`
  return caseStudyModules[key]?.default ?? caseStudyModules[key] ?? null
}

// A line break typed inside a Notion table cell splits the row in two, which
// shifts every column after it. Join the halves before the table is parsed.
const joinSplitRows = (md) => md.replace(/^(\|.*[^|\s])[ \t]*\n(?=[^|\n].*\|[ \t]*$)/gm, '$1 ')

// Only what CSS can't do; the look is in project-detail.css.
const mdComponents = {
  table: ({ children }) => (
    <div className="case-table" role="region" aria-label="Table" tabIndex={0}>
      <table>{children}</table>
    </div>
  ),
  // the importer writes a Notion video block as ![video](url)
  p: ({ node, children }) => {
    const [only, ...rest] = node.children
    const video = !rest.length && only?.tagName === 'img' && only.properties.alt === 'video'
    return video ? <VideoEmbed url={only.properties.src} /> : <p>{children}</p>
  },
  // the importer writes /assets/…, which must follow wherever the site is served
  img: ({ src, alt }) => (
    <img src={src?.replace(/^\/(?!\/)/, import.meta.env.BASE_URL)} alt={alt} loading="lazy" />
  ),
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
  ),
}

const isPdf = (url) => /\.pdf\s*([?#]|$)/i.test(url)

// Reminders for the author while a case study is still empty. Development only:
// visitors just see the title, tagline, link and attachment.
const PLACEHOLDER_SECTIONS = ['Overview', 'Problem', 'Research & Insights', 'Solution', 'Outcomes']

// The slate page with the painting's work desk behind its top edge.
function CasePage({ slug, light, children }) {
  const ref = useRef(null)

  // The router keeps the last page's scroll position and focus; a case study
  // starts at the top. 'instant' because index.css makes page scrolling smooth.
  useLayoutEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo({ top: 0, behavior: 'instant' })
    ref.current.focus({ preventScroll: true })
  }, [slug])

  return (
    <main
      ref={ref}
      className="case"
      style={light && { '--ob-light': light }}
      tabIndex={-1}
      aria-labelledby="case-title"
    >
      <div className="case-scene" aria-hidden="true">
        <img src={`${import.meta.env.BASE_URL}room/art/night-2560.webp`} alt="" width="2560" height="1440" />
      </div>
      {children}
    </main>
  )
}

function BackLink() {
  const back = backToWork()
  return (
    <Glass as={Link} to={back.to} state={back.state} size="sm">
      ← Back to the {back.state.section === 'work' ? 'list' : 'room'}
    </Glass>
  )
}

export default function ProjectDetail() {
  const { slug } = useParams()
  const project = sortedProjects.find((p) => p.slug === slug)

  if (!project) {
    return (
      <CasePage slug={slug}>
        <header className="case-hero content-wrap">
          <BackLink />
          <h1 id="case-title" className="case-title">Project not found</h1>
          <p className="case-tagline">There is no case study at this address.</p>
        </header>
      </CasePage>
    )
  }

  const caseStudy = getCaseStudy(slug)
  const next = nextProject(slug)
  const linksToPdf = isPdf(project.link ?? '')
  const isGame = cats(project).includes('Game')
  const deck = project.attachmentURL || (linksToPdf && project.link)

  return (
    <CasePage slug={slug} light={lightFor(project)}>
      <header className="case-hero content-wrap">
        <BackLink />
        <p className="case-label">{cats(project).join(' · ')}</p>
        <h1 id="case-title" className="case-title">{project.name}</h1>
        <p className="case-tagline">{project.tagline}</p>
        {project.link && !linksToPdf && (
          <Glass as="a" size={isGame ? 'lg' : 'md'} href={project.link} target="_blank" rel="noopener noreferrer">
            {isGame ? 'Play the game' : 'Try the prototype'} ↗
          </Glass>
        )}
      </header>

      {deck && (
        <section className="case-deck-wrap" aria-label="Deck">
          <DeckViewer url={deck} />
        </section>
      )}

      <div className="case-body content-wrap">
        {project.videoURL && (
          <section>
            <h2 className="case-label">Walkthrough</h2>
            <VideoEmbed url={project.videoURL} />
          </section>
        )}

        {caseStudy?.markdown ? (
          <div className="case-text">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
              {joinSplitRows(caseStudy.markdown)}
            </ReactMarkdown>
          </div>
        ) : import.meta.env.DEV && (
          <div className="case-text">
            {PLACEHOLDER_SECTIONS.map((title) => (
              <section key={title}>
                <h2>{title}</h2>
                <p><em>Add a {title} block to the Notion case study page.</em></p>
              </section>
            ))}
          </div>
        )}

      </div>

      <footer className="case-foot content-wrap">
        {next && (
          <Link to={`/projects/${next.slug}`} className="case-next">
            <span className="case-label">Next case study</span>
            <span className="case-next-name">{next.name}</span>
            <span className="case-next-tagline">{next.tagline}</span>
            <span className="case-next-arrow" aria-hidden="true">→</span>
          </Link>
        )}
        <BackLink />
      </footer>
    </CasePage>
  )
}
