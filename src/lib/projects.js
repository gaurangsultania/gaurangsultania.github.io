import projects from '../data/projects.json'

// The order projects appear in the room, and the light each corner of the
// painting casts. Shared by the Work panel and the case study pages.

export const PRODUCT_TAGS = ['Strategy', 'UX', 'Teardown']
export const TECH_TAGS = ['Prototype', 'Vibe-Coding', 'Game']

export const LIGHTS = {
  product: '#7fa0ff', // the blue monitor
  work: '#7fa0ff',
  tech: '#a596ff', // the laptop beside it
  music: '#f2b36b', // the lamp over the keys
  reading: '#ff9478', // the coral sign on the bedding
  photos: '#f4cd8c', // the light over the frames
  contact: '#5cc9d2', // the teal sign outside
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
