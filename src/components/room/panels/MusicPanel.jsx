import { useEffect, useRef } from 'react'
import music from '../../../data/music.json'
import { Glass } from '../../glass/LiquidGlass'
import { ambient } from '../../cosmic/audio'

export default function MusicPanel() {
  const embed = useRef(null)

  // a click into the player moves focus to the iframe: take that as
  // "they're playing something" and hush the site's own soundtrack
  useEffect(() => {
    const onBlur = () => {
      if (document.activeElement === embed.current) ambient.mute()
    }
    window.addEventListener('blur', onBlur)
    return () => window.removeEventListener('blur', onBlur)
  }, [])

  const links = music.links.filter((l) => l.url)

  return (
    <>
      <p className="room-panel__lead">{music.tagline}</p>
      {music.embed && (
        <div className="room-frame">
          <iframe
            ref={embed}
            title="Gaurang's music on SoundCloud"
            src={music.embed}
            allow="encrypted-media *; autoplay"
            loading="lazy"
          />
        </div>
      )}
      {links.length > 0 && (
        <div className="room-links">
          {links.map((l) => (
            <Glass key={l.label} as="a" href={l.url} target="_blank" rel="noopener noreferrer">
              {l.label} ↗
            </Glass>
          ))}
        </div>
      )}
    </>
  )
}
