// Accepts a YouTube or Google Drive link, or an embed URL, and renders a responsive 16:9 iframe.
export function toEmbedUrl(url) {
  if (!url) return null
  // Already an embed URL
  if (url.includes('youtube.com/embed/')) return url
  // youtu.be/VIDEO_ID
  const shortMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]+)/)
  if (shortMatch) return `https://www.youtube.com/embed/${shortMatch[1]}`
  // youtube.com/watch?v=VIDEO_ID
  const watchMatch = url.match(/[?&]v=([a-zA-Z0-9_-]+)/)
  if (watchMatch) return `https://www.youtube.com/embed/${watchMatch[1]}`
  // drive.google.com/file/d/FILE_ID/view: only /preview may sit in a frame
  const driveMatch = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([a-zA-Z0-9_-]+)/)
  if (driveMatch) return `https://drive.google.com/file/d/${driveMatch[1]}/preview`
  return url
}

export default function VideoEmbed({ url }) {
  const embedUrl = toEmbedUrl(url)
  if (!embedUrl) return null

  return (
    <div className="case-frame">
      <iframe
        src={embedUrl}
        title="Project video"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        loading="lazy"
        className="case-video"
      />
    </div>
  )
}
