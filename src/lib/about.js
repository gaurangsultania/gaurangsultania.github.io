import hasResume from 'virtual:has-resume' // see vite.config.js
import about from '../data/about.json'

// Shared by the room's About panel and the About section in List view.

export const intro = about.intro

const NEW_TAB = { target: '_blank', rel: 'noreferrer noopener' }

export const links = about.links.map((l) => {
  const mail = l.url.startsWith('mailto:')
  return {
    ...l,
    mail,
    props: {
      href: l.url,
      'aria-label': `${l.label}: ${l.text}${mail ? '' : ' (opens in a new tab)'}`,
      ...(mail ? null : NEW_TAB),
    },
  }
})

const pdf = `${import.meta.env.BASE_URL}resume.pdf`

// the two buttons, or none while public/resume.pdf is missing
export const resumeLinks = hasResume
  ? [
      { label: 'View', icon: '↗', props: { href: pdf, 'aria-label': 'View resume (PDF, opens in a new tab)', ...NEW_TAB } },
      { label: 'Download', icon: '↓', props: { href: pdf, 'aria-label': 'Download resume (PDF)', download: 'Gaurang-Sultania-Resume.pdf' } },
    ]
  : []
