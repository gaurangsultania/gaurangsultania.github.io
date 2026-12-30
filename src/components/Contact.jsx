import { useRef, useEffect } from 'react'
import { Glass } from './glass/LiquidGlass'
import { intro, links, resumeLinks } from '../lib/about'

function useReveal(ref) {
  useEffect(() => {
    if (!ref.current) return
    const el = ref.current
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) el.classList.add('is-visible') },
      { threshold: 0.1 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [ref])
}

const row = { display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }
const label = { fontSize: '10px', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '0.9rem' }

// The About section of List view: the same words and links as the room's About panel.
export default function Contact() {
  const ref = useRef(null)
  useReveal(ref)

  return (
    <section id="contact" style={{ paddingTop: '140px', paddingBottom: '140px' }}>
      <div className="content-wrap">
        <div ref={ref} className="reveal">
          <div className="divider mb-6" />
          <h2
            className="font-serif text-cream"
            style={{ fontSize: '13px', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '3rem' }}
          >
            About
          </h2>

          <p
            className="font-serif text-cream"
            style={{ fontSize: '22px', lineHeight: 1.5, marginBottom: '2.5rem', textWrap: 'pretty' }}
          >
            {intro}
          </p>

          {resumeLinks.length > 0 && (
            <div style={{ marginBottom: '2rem' }}>
              <h3 className="font-mono text-stone" style={label}>Resume</h3>
              <div style={row}>
                {resumeLinks.map((r) => (
                  <Glass key={r.label} as="a" {...r.props}>
                    {r.label} <span aria-hidden="true">{r.icon}</span>
                  </Glass>
                ))}
              </div>
            </div>
          )}

          <h3 className="font-mono text-stone" style={label}>Links</h3>
          <div style={row}>
            {links.map((l) => (
              <Glass key={l.label} as="a" {...l.props}>
                {l.mail ? l.text : l.label}
              </Glass>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
