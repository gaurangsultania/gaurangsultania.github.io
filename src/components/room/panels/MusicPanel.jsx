import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import music from '../../../data/music.json'
import { Glass } from '../../glass/LiquidGlass'
import { ambient } from '../../cosmic/audio'
import { toEmbedUrl } from '../../VideoEmbed'

const LISTS = [
  { title: 'Originals', songs: music.originals },
  { title: 'Covers', songs: music.covers },
]

const YT = 'https://www.youtube-nocookie.com'
const playerUrl = (song) =>
  `${toEmbedUrl(song.url).replace('https://www.youtube.com', YT)}?autoplay=1&playsinline=1&rel=0&enablejsapi=1`

// both players take commands as messages, so one can stop for the other
const pauseYouTube = (frame) =>
  frame?.contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":""}', YT)
const pauseSoundCloud = (frame) =>
  frame?.contentWindow?.postMessage('{"method":"pause"}', 'https://w.soundcloud.com')

export default function MusicPanel() {
  const [song, setSong] = useState(null)
  const root = useRef(null)
  const wrap = useRef(null)
  const player = useRef(null)
  const embed = useRef(null)
  const picked = useRef(null) // the row just pressed, and where it was on screen

  // a click into the SoundCloud player moves focus to its iframe: take that as
  // "they're playing something" and hush everything else
  useEffect(() => {
    const onBlur = () => {
      if (document.activeElement !== embed.current) return
      ambient.mute()
      pauseYouTube(player.current)
    }
    window.addEventListener('blur', onBlur)
    return () => window.removeEventListener('blur', onBlur)
  }, [])

  const play = (next, row) => {
    ambient.mute()
    pauseSoundCloud(embed.current)
    picked.current = { row, top: row.getBoundingClientRect().top }
    setSong(next)
  }

  // the first song puts the player in above the list: keep the pressed row where
  // it was, or just below the player if that would cover it
  useLayoutEffect(() => {
    if (!picked.current) return
    const { row, top } = picked.current
    picked.current = null
    const sticky = getComputedStyle(wrap.current).position === 'sticky'
    root.current.style.setProperty('--player', sticky ? `${wrap.current.offsetHeight}px` : '0px')
    root.current.parentElement.scrollTop += row.getBoundingClientRect().top - top
    if (sticky) row.scrollIntoView({ block: 'nearest' })
    else wrap.current.scrollIntoView({ block: 'nearest' })
  }, [song])

  const links = music.links.filter((l) => l.url)

  return (
    <div ref={root} className="room-songs">
      <p className="room-panel__lead">{music.tagline}</p>

      {song && (
        <div ref={wrap} className="room-player">
          <div className="room-frame">
            <iframe
              key={song.url}
              ref={player}
              title={`${song.title} on YouTube`}
              src={playerUrl(song)}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </div>
      )}

      {LISTS.map(({ title, songs }) => (
        <section key={title} className="room-panel__part">
          <h3 className="room-panel__sub">{title}</h3>
          <ul className="room-list">
            {songs.map((s) => (
              <li key={s.url}>
                <button
                  type="button"
                  className="room-row room-row--link room-song"
                  aria-current={song === s ? 'true' : undefined}
                  onClick={(e) => play(s, e.currentTarget)}
                >
                  <span className="room-row__top">
                    <span className="room-row__name">{s.title}</span>
                    <span className="room-song__length">{s.length}</span>
                  </span>
                  {s.credit && <span className="room-row__meta">{s.credit}</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {music.embed && (
        <section className="room-panel__part">
          <h3 className="room-panel__sub">On SoundCloud</h3>
          <div className="room-frame">
            <iframe
              ref={embed}
              title="Gaurang's music on SoundCloud"
              src={music.embed}
              allow="encrypted-media *; autoplay"
              loading="lazy"
            />
          </div>
        </section>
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
    </div>
  )
}
