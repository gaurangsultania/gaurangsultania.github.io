import { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { gsap } from 'gsap'
import { scene } from './config'
import { vertex, fragment, MAX_GLOWS, MAX_LAYERS, MAX_SWAYS, MAX_STEAMS } from './shader'
import {
  clamp, extent, clampCenter, uvToScreen, screenToUv, parallaxOffset,
  pointInPoly, bounds, quadToMatrix3d, drawMask, drawSoft,
} from './geometry'
import { SCREENS, SCREEN_W, SCREEN_H } from './Screens'

// The painted room, alive: one WebGL pass for the painting and its light,
// HTML on top for the screens' content and the quiet object tags.

// which side a corner's panel opens on: away from the object
export function panelSide(hotspotOrId) {
  const h = typeof hotspotOrId === 'string'
    ? scene.hotspots.find((x) => x.id === (hotspotOrId === 'work' ? 'product' : hotspotOrId))
    : hotspotOrId
  if (!h) return 'right'
  const b = bounds(h.poly)
  return (b.x0 + b.x1) / 2 > 0.55 ? 'left' : 'right'
}

const GLOW_MODE = { steady: 0, flicker: 1, twinkle: 2 }
const LAYER_KIND = { sway: 0, bob: 1, breathe: 2 }
const MASK_W = 1024

const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function loadTexture(loader, src) {
  return new Promise((resolve, reject) =>
    loader.load(
      src,
      (t) => {
        t.flipY = false
        t.colorSpace = THREE.NoColorSpace
        t.minFilter = THREE.LinearFilter
        t.magFilter = THREE.LinearFilter
        t.generateMipmaps = false
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
        t.needsUpdate = true
        resolve(t)
      },
      undefined,
      reject
    )
  )
}

// the depth map on the CPU too, so tags and screens can follow the parallax
function readDepth(texture) {
  const img = texture.image
  const w = 192
  const h = Math.round((w * img.height) / img.width)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h).data
  return ([u, v]) => {
    const x = clamp(Math.round(u * (w - 1)), 0, w - 1)
    const y = clamp(Math.round(v * (h - 1)), 0, h - 1)
    return data[(y * w + x) * 4] / 255
  }
}

export default function RoomScene({ corner, running, onOpen, onFail }) {
  const stageRef = useRef(null)
  const canvasRef = useRef(null)
  const tagRefs = useRef({})
  const screenRefs = useRef([])
  const [hover, setHover] = useState(null)
  const [ready, setReady] = useState(false)
  const [touch] = useState(() => window.matchMedia('(hover: none)').matches)

  // everything the frame loop touches lives here, outside React
  const S = useRef({
    view: { cx: 0.5, cy: 0.5, s: 1 },
    pointer: [0, 0],
    pointerT: [0, 0],
    hoverAmt: 0,
    hoverT: 0,
    hoverId: null,
    w: 1,
    h: 1,
    depthAt: () => 0.3,
    drag: null,
    raf: 0,
    corner: null,
  }).current

  const openRef = useRef(onOpen)
  openRef.current = onOpen

  const engine = useRef(null)

  // ─── set up WebGL once ──────────────────────────────────────────────────────
  useEffect(() => {
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current, antialias: false, alpha: false, powerPreference: 'high-performance' })
    } catch {
      onFail?.()
      return
    }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    const isSmall = Math.min(window.innerWidth, window.innerHeight) < 700
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.25 : 1.5))

    const empty = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1)
    empty.needsUpdate = true

    const maskCanvas = document.createElement('canvas')
    maskCanvas.width = MASK_W
    maskCanvas.height = Math.round(MASK_W / scene.aspect)
    drawMask(maskCanvas, scene.window)
    const maskTex = new THREE.CanvasTexture(maskCanvas)
    maskTex.flipY = false

    const hoverCanvas = document.createElement('canvas')
    hoverCanvas.width = MASK_W
    hoverCanvas.height = Math.round(MASK_W / scene.aspect)
    drawMask(hoverCanvas, [])
    const hoverTex = new THREE.CanvasTexture(hoverCanvas)
    hoverTex.flipY = false

    const swayCanvas = document.createElement('canvas')
    swayCanvas.width = MASK_W / 2
    swayCanvas.height = Math.round(MASK_W / 2 / scene.aspect)
    drawSoft(swayCanvas, scene.sways.map((r) => r.poly), 6)
    const swayTex = new THREE.CanvasTexture(swayCanvas)
    swayTex.flipY = false
    const swayA = Array.from({ length: MAX_SWAYS }, () => new THREE.Vector4())
    const swayB = Array.from({ length: MAX_SWAYS }, () => new THREE.Vector4())
    const swayC = Array.from({ length: MAX_SWAYS }, () => new THREE.Vector4())
    scene.sways.slice(0, MAX_SWAYS).forEach((r, i) => {
      swayA[i].set(...r.box)
      swayB[i].set(r.pivot[0], r.pivot[1], r.reach, r.amp)
      swayC[i].set(r.speed ?? 0.6, r.phase ?? 0, 0, 0)
    })
    const steam = Array.from({ length: MAX_STEAMS }, () => new THREE.Vector4())
    scene.steams.slice(0, MAX_STEAMS).forEach((st, i) => steam[i].set(st.at[0], st.at[1], st.height, st.power ?? 0.35))

    const glowA = Array.from({ length: MAX_GLOWS }, () => new THREE.Vector4())
    const glowB = Array.from({ length: MAX_GLOWS }, () => new THREE.Vector4())
    scene.glows.slice(0, MAX_GLOWS).forEach((g, i) => {
      glowA[i].set(g.at[0], g.at[1], g.r, g.power)
      const [r, gg, b] = rgb(g.color)
      glowB[i].set(r, gg, b, GLOW_MODE[g.mode] ?? 0)
    })
    const layerA = Array.from({ length: MAX_LAYERS }, () => new THREE.Vector4())
    const layerB = Array.from({ length: MAX_LAYERS }, () => new THREE.Vector4())
    const layers = scene.layers.slice(0, MAX_LAYERS)
    layers.forEach((l, i) => {
      layerA[i].set(LAYER_KIND[l.kind] ?? 0, l.amp, l.speed, l.phase ?? 0)
      layerB[i].set(l.pivot[0], l.pivot[1], l.reach, 0)
    })

    const uniforms = {
      uBase: { value: empty },
      uDepth: { value: empty },
      uMask: { value: maskTex },
      uHover: { value: hoverTex },
      uLayerA: { value: layerA },
      uLayerB: { value: layerB },
      uLayerCount: { value: 0 },
      uGlowA: { value: glowA },
      uGlowB: { value: glowB },
      uGlowCount: { value: Math.min(scene.glows.length, MAX_GLOWS) },
      uCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uExt: { value: new THREE.Vector2(1, 1) },
      uPointer: { value: new THREE.Vector2() },
      uRes: { value: new THREE.Vector2(1, 1) },
      uAspect: { value: scene.aspect },
      uFocus: { value: scene.focus },
      uStrength: { value: scene.strength },
      uTime: { value: 0 },
      uHoverAmt: { value: 0 },
      uHorizon: { value: scene.horizon },
      uSkyTop: { value: scene.skyTop },
      uSkyTopX: { value: scene.skyLeft },
      uOutsideMode: { value: scene.outsideMode },
      uSway: { value: swayTex },
      uSwayA: { value: swayA },
      uSwayB: { value: swayB },
      uSwayC: { value: swayC },
      uSwayCount: { value: Math.min(scene.sways.length, MAX_SWAYS) },
      uSteam: { value: steam },
      uSteamCount: { value: Math.min(scene.steams.length, MAX_STEAMS) },
    }
    for (let i = 0; i < MAX_LAYERS; i++) uniforms[`uLayer${i}`] = { value: empty }

    const material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, depthTest: false, depthWrite: false })
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
    mesh.frustumCulled = false
    const three = new THREE.Scene()
    three.add(mesh)
    const camera = new THREE.Camera()

    const resize = () => {
      const el = stageRef.current
      if (!el) return
      S.w = el.clientWidth
      S.h = el.clientHeight
      renderer.setSize(S.w, S.h, false)
      const pr = renderer.getPixelRatio()
      uniforms.uRes.value.set(S.w * pr, S.h * pr)
      // a narrow (portrait) screen starts panned onto the work desks
      const ext = extent(S.w, S.h, scene.aspect, 1)
      if (ext[0] < 0.6 && !S.panned) S.view.cx = scene.mobileStartX
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(stageRef.current)

    let disposed = false
    const loader = new THREE.TextureLoader()
    const textures = []
    Promise.all([loadTexture(loader, scene.base), loadTexture(loader, scene.depth), ...layers.map((l) => loadTexture(loader, l.src))])
      .then(([base, depth, ...layerTex]) => {
        textures.push(base, depth, ...layerTex)
        if (disposed) return
        uniforms.uBase.value = base
        uniforms.uDepth.value = depth
        layerTex.forEach((t, i) => (uniforms[`uLayer${i}`].value = t))
        uniforms.uLayerCount.value = layerTex.length
        S.depthAt = readDepth(depth)
        setReady(true)
      })
      .catch(() => onFail?.())

    const clock = new THREE.Clock()
    const frame = () => {
      S.raf = requestAnimationFrame(frame)
      const dt = Math.min(clock.getDelta(), 0.05)
      const t = clock.elapsedTime

      // phones drift on their own; desktops follow the mouse
      if (touch) S.pointerT = [Math.sin(t * 0.31) * 0.45, Math.cos(t * 0.23) * 0.25]
      const k = 1 - Math.exp(-dt * 3.2)
      S.pointer[0] += (S.pointerT[0] - S.pointer[0]) * k
      S.pointer[1] += (S.pointerT[1] - S.pointer[1]) * k
      S.hoverAmt += (S.hoverT - S.hoverAmt) * (1 - Math.exp(-dt * 8))

      const ext = extent(S.w, S.h, scene.aspect, S.view.s)
      const center = clampCenter([S.view.cx, S.view.cy], ext)
      uniforms.uTime.value = t
      uniforms.uCenter.value.set(center[0], center[1])
      uniforms.uExt.value.set(ext[0], ext[1])
      uniforms.uPointer.value.set(S.pointer[0], S.pointer[1])
      uniforms.uHoverAmt.value = S.hoverAmt

      // keep the HTML glued to the painting
      const map = { w: S.w, h: S.h, center, ext }
      const pp = { pointer: S.pointer, focus: scene.focus, strength: scene.strength, aspect: scene.aspect }
      for (const h of scene.hotspots) {
        const el = tagRefs.current[h.id]
        if (!el) continue
        const [x, y] = uvToScreen(h.tag, { ...map, offset: parallaxOffset(S.depthAt(h.tag), pp) })
        // a mouse can't pan, so there every sparkle stays inside the window
        const tx = touch ? x : clamp(x, 16, S.w - 16)
        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      }
      scene.screens.forEach((s, i) => {
        const el = screenRefs.current[i]
        if (!el) return
        const off = parallaxOffset(s.depth, pp)
        const quad = s.quad.map((q) => uvToScreen(q, { ...map, offset: off }))
        el.style.transform = quadToMatrix3d(SCREEN_W, SCREEN_H, quad)
      })

      renderer.render(three, camera)
    }

    engine.current = {
      start() {
        if (S.raf || disposed) return
        clock.getDelta()
        frame()
      },
      stop() {
        cancelAnimationFrame(S.raf)
        S.raf = 0
      },
      setHoverMask(poly) {
        if (poly) {
          drawMask(hoverCanvas, [poly], { halo: 14 })
          hoverTex.needsUpdate = true
        }
      },
    }

    return () => {
      disposed = true
      engine.current?.stop()
      engine.current = null
      ro.disconnect()
      textures.forEach((t) => t.dispose())
      maskTex.dispose()
      swayTex.dispose()
      hoverTex.dispose()
      empty.dispose()
      material.dispose()
      mesh.geometry.dispose()
      renderer.dispose()
    }
  }, [S, touch, onFail])

  // run only while visible
  useEffect(() => {
    if (!ready) return
    if (running) engine.current?.start()
    else engine.current?.stop()
  }, [running, ready])

  // ─── hover + click ─────────────────────────────────────────────────────────
  const setHot = useCallback(
    (id) => {
      if (S.hoverId === id) return
      S.hoverId = id
      setHover(id)
      const h = scene.hotspots.find((x) => x.id === id)
      if (h) engine.current?.setHoverMask(h.poly)
      S.hoverT = h ? 1 : 0
      if (stageRef.current) stageRef.current.style.cursor = h ? 'pointer' : ''
    },
    [S]
  )

  const hitTest = useCallback(
    (x, y) => {
      const ext = extent(S.w, S.h, scene.aspect, S.view.s)
      const center = clampCenter([S.view.cx, S.view.cy], ext)
      const uv = screenToUv([x, y], { w: S.w, h: S.h, center, ext })
      const off = parallaxOffset(S.depthAt(uv), { pointer: S.pointer, focus: scene.focus, strength: scene.strength, aspect: scene.aspect })
      const p = [uv[0] + off[0], uv[1] + off[1]]
      for (let i = scene.hotspots.length - 1; i >= 0; i--) if (pointInPoly(p, scene.hotspots[i].poly)) return scene.hotspots[i].id
      return null
    },
    [S]
  )

  const local = (e) => {
    const r = stageRef.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }

  const onPointerMove = (e) => {
    const [x, y] = local(e)
    if (e.pointerType === 'mouse') {
      S.pointerT = [(x / S.w - 0.5) * 2, (y / S.h - 0.5) * 2]
      // a sparkle can sit just outside its object, and names it by itself
      if (!S.corner && !e.target.closest?.('.room-tag')) setHot(hitTest(x, y))
    }
    if (S.drag) {
      const dx = x - S.drag.x
      if (Math.abs(dx) > 6) S.drag.moved = true
      const ext = extent(S.w, S.h, scene.aspect, S.view.s)
      S.view.cx = clampCenter([S.drag.cx - (dx / S.w) * ext[0], S.view.cy], ext)[0]
      S.panned = true
    }
  }

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' || S.corner) return
    const [x] = local(e)
    S.drag = { x, cx: S.view.cx, moved: false }
  }

  const onPointerUp = (e) => {
    const drag = S.drag
    S.drag = null
    if (drag?.moved || e.target.closest?.('.room-tag')) return
    if (e.pointerType !== 'mouse' && !S.corner) {
      const [x, y] = local(e)
      const id = hitTest(x, y)
      if (id) openRef.current(id)
    }
  }

  const onClick = (e) => {
    if (S.corner) return
    if (e.nativeEvent.pointerType && e.nativeEvent.pointerType !== 'mouse') return
    const [x, y] = local(e)
    const id = hitTest(x, y)
    if (id) openRef.current(id)
  }

  const onLeave = () => {
    S.pointerT = [0, 0]
    if (!S.corner) setHot(null)
  }

  // ─── glide toward the open corner, and back out ──────────────────────────────
  useEffect(() => {
    S.corner = corner
    const target = scene.hotspots.find((h) => h.id === (corner === 'work' ? 'product' : corner))
    gsap.killTweensOf(S.view)
    if (!target) {
      setHot(null)
      const ext = extent(S.w, S.h, scene.aspect, 1)
      gsap.to(S.view, { cx: ext[0] < 0.6 ? S.view.cx : 0.5, cy: 0.5, s: 1, duration: 1.0, ease: 'power3.inOut' })
      return
    }
    setHot(target.id)
    S.hoverT = 0.45 // a quieter glow on the corner that's open
    const b = bounds(target.poly)
    const bw = b.x1 - b.x0
    const bh = b.y1 - b.y0
    const ext1 = extent(S.w, S.h, scene.aspect, 1)
    const s = clamp(Math.min((0.5 * ext1[0]) / bw, (0.62 * ext1[1]) / bh), 1.12, 2.3)
    const ext = extent(S.w, S.h, scene.aspect, s)
    const wide = S.w > 720
    // leave room for the panel, which opens on the far side from the object;
    // on phones the panel rises from below, so the object sits high
    const dir = panelSide(target) === 'left' ? -1 : 1
    const cx = (b.x0 + b.x1) / 2 + (wide ? 0.2 * ext[0] * dir : 0)
    const cy = (b.y0 + b.y1) / 2 + (wide ? 0 : 0.27 * ext[1])
    gsap.to(S.view, { cx, cy, s, duration: 1.0, ease: 'power3.inOut' })
  }, [corner, S, setHot])

  return (
    <div
      ref={stageRef}
      className={`room-stage2${ready ? ' is-ready' : ''}${touch ? ' is-touch' : ''}`}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={onLeave}
      onClick={onClick}
    >
      <canvas ref={canvasRef} className="room-canvas" aria-hidden="true" />

      <div className="room-screens" aria-hidden="true">
        {scene.screens.map((s, i) => {
          const Screen = SCREENS[s.kind]
          return (
            <div key={i} ref={(el) => (screenRefs.current[i] = el)} className="room-screen" style={{ width: SCREEN_W, height: SCREEN_H }}>
              {Screen && <Screen />}
            </div>
          )
        })}
      </div>

      <div className={`room-tags${corner ? ' is-away' : ''}`}>
        {scene.hotspots.map((h) => (
          <button
            key={h.id}
            ref={(el) => (tagRefs.current[h.id] = el)}
            type="button"
            className={`room-tag${h.tag[0] > 0.7 ? ' room-tag--flip' : ''}${hover === h.id ? ' is-hot' : ''}`}
            aria-label={`${h.label}: ${h.caption}`}
            onMouseEnter={() => !corner && setHot(h.id)}
            onMouseLeave={() => !corner && setHot(null)}
            onFocus={() => !corner && setHot(h.id)}
            onBlur={() => !corner && setHot(null)}
            onClick={(e) => {
              e.stopPropagation()
              onOpen(h.id)
            }}
          >
            <span className="room-tag__spark" aria-hidden="true" />
            <span className="room-tag__label">
              {h.label}
              <em>{h.caption}</em>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
