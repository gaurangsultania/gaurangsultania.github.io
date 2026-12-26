import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import raw from './scene.json'

// The painting without WebGL: for reduced motion, old devices, and the editor.
// Everything is in painting pixels; `slice` makes the SVG cover like the canvas.

const url = (p) => `${import.meta.env.BASE_URL}${p}`
const pts = (poly) => poly.map((p) => p.join(',')).join(' ')

export default function StaticScene({ onOpen }) {
  const [W, H] = raw.size
  const [hot, setHot] = useState(null)

  // a narrow window starts on the middle of the painting and swipes to the rest
  const pan = useRef(null)
  useLayoutEffect(() => {
    const el = pan.current
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
  }, [])

  return (
    <div ref={pan} className="room-static-pan">
      <svg className="room-static" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role="group" aria-label="Gaurang's room">
        <image href={url(raw.textures.base)} width={W} height={H} />
        {raw.hotspots.map((h) => (
          <g
            key={h.id}
            role="button"
            tabIndex={0}
            aria-label={`${h.label}: ${h.caption}`}
            className={`room-static__spot${hot === h.id ? ' is-hot' : ''}`}
            onMouseEnter={() => setHot(h.id)}
            onMouseLeave={() => setHot(null)}
            onFocus={() => setHot(h.id)}
            onBlur={() => setHot(null)}
            onClick={() => onOpen(h.id)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(h.id))}
          >
            <polygon points={pts(h.poly)} />
            {/* the label is set in mono, so its plate can be sized by counting letters */}
            <rect x={h.tag[0] - h.label.length * 6 - 16} y={h.tag[1] - 24} width={h.label.length * 12 + 32} height={36} rx={18} />
            <text x={h.tag[0]} y={h.tag[1]} textAnchor="middle">{h.label}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

// ─── ?edit=1 : trace hotspots, window panes, screens, glows and layer pivots ──

const KINDS = [
  ['hotspots', 'Hotspots'],
  ['window', 'Window panes'],
  ['screens', 'Screens'],
  ['glows', 'Glows'],
  ['layers', 'Layer pivots'],
]

const pointsOf = (data, kind, i) => {
  if (kind === 'hotspots') return data.hotspots[i].poly
  if (kind === 'window') return data.window[i]
  if (kind === 'screens') return data.screens[i].quad
  if (kind === 'glows') return [data.glows[i].at]
  if (kind === 'layers') return [data.layers[i].pivot]
  if (kind === 'tag') return [data.hotspots[i].tag]
  return []
}

export function SceneEditor() {
  const [W, H] = raw.size
  const [data, setData] = useState(() => JSON.parse(JSON.stringify(raw)))
  const [sel, setSel] = useState({ kind: 'hotspots', i: 0 })
  const [copied, setCopied] = useState(false)
  const svgRef = useRef(null)
  const drag = useRef(null)

  const toImage = (e) => {
    const svg = svgRef.current
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const p = pt.matrixTransform(svg.getScreenCTM().inverse())
    return [Math.round(p.x), Math.round(p.y)]
  }

  const update = (fn) => setData((d) => {
    const next = JSON.parse(JSON.stringify(d))
    fn(next)
    return next
  })

  const onMove = (e) => {
    if (!drag.current) return
    const [x, y] = toImage(e)
    const { kind, i, k } = drag.current
    update((d) => {
      const list = pointsOf(d, kind, i)
      list[k][0] = x
      list[k][1] = y
    })
  }

  const onCanvasClick = (e) => {
    if (!e.shiftKey) return
    const p = toImage(e)
    update((d) => {
      if (sel.kind === 'hotspots') d.hotspots[sel.i].poly.push(p)
      if (sel.kind === 'window') d.window[sel.i].push(p)
    })
  }

  const items = useMemo(() => {
    const out = []
    data.hotspots.forEach((h, i) => out.push({ kind: 'hotspots', i, name: h.label }))
    data.window.forEach((_, i) => out.push({ kind: 'window', i, name: `Pane ${i + 1}` }))
    data.screens.forEach((s, i) => out.push({ kind: 'screens', i, name: s.kind }))
    data.glows.forEach((g, i) => out.push({ kind: 'glows', i, name: `${g.mode} ${g.color}` }))
    data.layers.forEach((l, i) => out.push({ kind: 'layers', i, name: l.src.split('/').pop() }))
    return out
  }, [data])

  const json = JSON.stringify(data, null, 2)
  const copy = async () => {
    try { await navigator.clipboard.writeText(json) } catch { /* the textarea is there */ }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const isSel = (kind, i) => sel.kind === kind && sel.i === i

  return (
    <div className="scene-editor">
      <svg
        ref={svgRef}
        className="room-static"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        onPointerMove={onMove}
        onPointerUp={() => (drag.current = null)}
        onClick={onCanvasClick}
      >
        <image href={url(data.textures.base)} width={W} height={H} />
        {data.window.map((p, i) => (
          <polygon key={`w${i}`} points={pts(p)} className={`ed-shape ed-window${isSel('window', i) ? ' is-sel' : ''}`} onClick={() => setSel({ kind: 'window', i })} />
        ))}
        {data.screens.map((s, i) => (
          <polygon key={`s${i}`} points={pts(s.quad)} className={`ed-shape ed-screen${isSel('screens', i) ? ' is-sel' : ''}`} onClick={() => setSel({ kind: 'screens', i })} />
        ))}
        {data.hotspots.map((h, i) => (
          <g key={h.id}>
            <polygon points={pts(h.poly)} className={`ed-shape ed-hot${isSel('hotspots', i) ? ' is-sel' : ''}`} onClick={() => setSel({ kind: 'hotspots', i })} />
            <circle cx={h.tag[0]} cy={h.tag[1]} r={10} className="ed-tag" onPointerDown={(e) => { e.stopPropagation(); drag.current = { kind: 'tag', i, k: 0 } }} />
            <text x={h.tag[0]} y={h.tag[1] - 16} className="ed-label">{h.label}</text>
          </g>
        ))}
        {data.glows.map((g, i) => (
          <circle key={`g${i}`} cx={g.at[0]} cy={g.at[1]} r={g.r} className={`ed-glow${isSel('glows', i) ? ' is-sel' : ''}`} style={{ stroke: g.color }} onClick={() => setSel({ kind: 'glows', i })} />
        ))}
        {/* handles for the selected item */}
        {pointsOf(data, sel.kind, sel.i).map(([x, y], k) => (
          <circle
            key={k}
            cx={x}
            cy={y}
            r={9}
            className="ed-handle"
            onPointerDown={(e) => {
              e.stopPropagation()
              if (e.altKey && (sel.kind === 'hotspots' || sel.kind === 'window')) {
                update((d) => pointsOf(d, sel.kind, sel.i).splice(k, 1))
                return
              }
              svgRef.current.setPointerCapture(e.pointerId)
              drag.current = { kind: sel.kind, i: sel.i, k }
            }}
          />
        ))}
      </svg>

      <aside className="ed-panel" data-lenis-prevent>
        <h3>Scene editor</h3>
        <p>Click a shape or pick it below. Drag the dots to move them. <b>Shift-click</b> adds a point to a hotspot or pane; <b>Alt-click</b> a dot removes it. Drag a hotspot's round tag to move its label.</p>
        {KINDS.map(([kind, title]) => (
          <div key={kind} className="ed-group">
            <p className="ed-group__title">{title}</p>
            {items.filter((it) => it.kind === kind).map((it) => (
              <button key={`${kind}${it.i}`} type="button" className={isSel(kind, it.i) ? 'is-sel' : ''} onClick={() => setSel({ kind, i: it.i })}>
                {it.name}
              </button>
            ))}
            {kind === 'window' && (
              <button type="button" onClick={() => update((d) => d.window.push([[W / 2 - 60, H / 3], [W / 2 + 60, H / 3], [W / 2 + 60, H / 3 + 120], [W / 2 - 60, H / 3 + 120]]))}>
                + pane
              </button>
            )}
          </div>
        ))}
        <button type="button" className="ed-copy" onClick={copy}>{copied ? 'Copied ✓' : 'Copy scene JSON'}</button>
        <textarea readOnly value={json} aria-label="Scene JSON" />
      </aside>
    </div>
  )
}
