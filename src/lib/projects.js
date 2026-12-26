import projects from '../data/projects.json'

// The order projects appear in the room, and the light each corner of the
// painting casts. Shared by the Work panel and the case study pages.

export const PRODUCT_TAGS = ['Strategy', 'UX', 'Teardown']
export const TECH_TAGS = ['Prototype', 'Vibe-Coding']

export const LIGHTS = {
  product: '#a78bf0', // the monitor
  work: '#a78bf0',
  tech: '#8c9bf5', // the window at dusk
  music: '#f0b266', // the lamp
  reading: '#f0b266',
  photos: '#f7cf86', // the string lights
  contact: '#e58a9c', // the sunset
}

export const cats = (p) => (Array.isArray(p.category) ? p.category : [p.category]).filter(Boolean)

// featured first, then by the order set in Notion
export const sortedProjects = [...projects].sort((a, b) => {
  if (a.featured && !b.featured) return -1
  if (!a.featured && b.featured) return 1
  return (a.order ?? 99) - (b.order ?? 99)
})

export const lightFor = (p) =>
  cats(p).some((c) => TECH_TAGS.includes(c)) ? LIGHTS.tech : LIGHTS.product

// the case study after this one, wrapping round at the end
export function nextProject(slug) {
  const list = sortedProjects.filter((p) => p.caseStudyPageId)
  const i = list.findIndex((p) => p.slug === slug)
  return i < 0 || list.length < 2 ? null : list[(i + 1) % list.length]
}
