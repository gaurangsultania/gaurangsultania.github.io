import { useEffect, useRef, useState } from 'react'
import music from '../../../data/music.json'
import { Glass } from '../../glass/LiquidGlass'
import { ambient } from '../../cosmic/audio'
import { toEmbedUrl } from '../../VideoEmbed'
import { LISTENING_TO } from '../../Now'

const LISTS = [
  { title: 'Originals', songs: music.originals },
  { title: 'Covers', songs: music.covers },
]

const YT = 'https://www.youtube-nocookie.com'
const PLAYING = 1
const playerUrl = (song) => `${toEmbedUrl(song.url).replace('https://www.youtube.com', YT)}?playsinline=1&rel=0&enablejsapi=1`

// A player is a page of its own, so each loads only when the panel is scrolled
// near it. (loading="lazy" reaches so far ahead that it fetched all of them.)
function Song({ song }) {
  const frame = useRef(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setNear(true)
        seen.disconnect()
      },
      { root: frame.current.closest('.room-panel__body'), rootMargin: '300px 0px' }
    )
    seen.observe(frame.current)
    return () => seen.disconnect()
  }, [])

  return (
    <figure>
      <div ref={frame} className="room-frame">
        {near && (
          <iframe
            title={`${song.title} on YouTube`}
            src={playerUrl(song)}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            // asks the player to report when it starts
            onLoad={(e) => e.currentTarget.contentWindow?.postMessage('{"event":"listening"}', YT)}
          />
        )}
      </div>
      <figcaption>
        <span className="room-row__name">{song.title}</span>
        {song.credit && <span className="room-row__meta">{song.credit}</span>}
      </figcaption>
    </figure>
  )
}

export default function MusicPanel() {
  const root = useRef(null)

  // One thing plays at a time. YouTube players say when they start; for any
  // player, a click into it moves the focus to its iframe.
  useEffect(() => {
    const hushAllBut = (playing) => {
      ambient.mute()
      root.current?.querySelectorAll('iframe').forEach((f) => {
        if (f.contentWindow === playing) return
        if (f.src.startsWith(YT)) f.contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":""}', YT)
        else f.contentWindow?.postMessage('{"method":"pause"}', 'https://w.soundcloud.com')
      })
    }
    const onMessage = (e) => {
      if (e.origin !== YT || typeof e.data !== 'string') return
      try {
        const { event, info } = JSON.parse(e.data)
        if ((event === 'onStateChange' ? info : info?.playerState) === PLAYING) hushAllBut(e.source)
      } catch {
        // not a player message
      }
    }
    const onBlur = () => {
      const el = document.activeElement
      if (el?.tagName === 'IFRAME' && root.current?.contains(el)) hushAllBut(el.contentWindow)
    }
    window.addEventListener('message', onMessage)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('message', onMessage)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  const links = music.links.filter((l) => l.url)

  return (
    <div ref={root}>
      <p className="room-panel__lead">{music.tagline}</p>
      <p className="room-listening">
        <span className="room-listening__bars" aria-hidden="true"><i /><i /><i /></span>
        <span>Listening to {LISTENING_TO}</span>
      </p>

      {LISTS.map(({ title, songs }) => (
        <section key={title} className="room-panel__part">
          <h3 className="room-panel__sub">{title}</h3>
          <div className="room-videos">
            {songs.map((s) => (
              <Song key={s.url} song={s} />
            ))}
          </div>
        </section>
      ))}

      {music.embed && (
        <section className="room-panel__part">
          <h3 className="room-panel__sub">On SoundCloud</h3>
          <div className="room-frame">
            <iframe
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
