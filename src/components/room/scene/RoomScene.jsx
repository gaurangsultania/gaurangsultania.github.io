import { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { gsap } from 'gsap'
import { scenes, needed, pictureUrl, closePicture } from './config'
import { sky, mixAt, blend } from './timeOfDay'
import { vertex, fragment, MAX_GLOWS, MAX_SWAYS } from './shader'
import {
  clamp, extent, clampCenter, clampView, uvToScreen, screenToUv, parallaxOffset,
  bounds, quadToMatrix3d, drawSoft, homeZoom, TALL_CENTER, MAX_PINCH,
} from './geometry'
import { SCREENS, SCREEN_W, SCREEN_H } from './Screens'

// The room, alive: one WebGL pass for the picture and its light, HTML on top for
// the screens' content and the quiet object tags. `scene` is the wide or the
// upright view; the parent remounts this when it changes.

// which side a corner's panel opens on: away from the object
export function panelSide(hotspotOrId) {
  const h = typeof hotspotOrId === 'string'
    ? scenes.wide.hotspots.find((x) => x.id === (hotspotOrId === 'work' ? 'product' : hotspotOrId))
    : hotspotOrId
  if (!h) return 'right'
  const b = bounds(h.poly)
  return (b.x0 + b.x1) / 2 > 0.55 ? 'left' : 'right'
}

const GLOW_MODE = { steady: 0, screen: 1, twinkle: 2 }
const GLASS = 6 // the window's number in the objects map, after the five corners
const MASK_W = 1024

// day, sunset, night
const HAZE = { r: [0.86, 1.0, 0.16], g: [0.92, 0.62, 0.4], b: [0.98, 0.42, 0.5], a: [0.22, 0.2, 0.26] }
const CITY_LIGHTS = [0, 0, 1] // the towers' windows only show at night
const NIGHT = [0, 0, 1]

const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function loadTexture(loader, src, picture) {
  return new Promise((resolve, reject) =>
    loader.load(
      src,
      (t) => {
        t.flipY = false
        t.colorSpace = THREE.NoColorSpace
        t.minFilter = picture ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter
        t.magFilter = THREE.LinearFilter
        t.generateMipmaps = !!picture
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

// Which object is where, to the pixel: click areas and the hover light come from it.
function readObjects(texture) {
  const img = texture.image
  const { width: w, height: h } = img
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const px = ctx.getImageData(0, 0, w, h).data
  const map = new Uint8Array(w * h)
  for (let i = 0; i < map.length; i++) map[i] = Math.round(px[i * 4] / 36)

  // one object's shape as a picture: r = the shape, g = a soft halo round it
  const shape = (number, canvas, halo) => {
    canvas.width = w
    canvas.height = h
    const out = canvas.getContext('2d')
    const data = out.createImageData(w, h)
    for (let i = 0; i < map.length; i++) {
      if (map[i] !== number) continue
      data.data[i * 4] = 255
      data.data[i * 4 + 3] = 255
    }
    out.putImageData(data, 0, 0)
    // round off the pixel steps along its edge
    out.filter = 'blur(1.5px)'
    out.globalCompositeOperation = 'copy'
    out.drawImage(canvas, 0, 0)
    out.filter = 'none'
    out.globalCompositeOperation = 'source-over'
    if (halo) {
      const soft = document.createElement('canvas')
      soft.width = w
      soft.height = h
      const s = soft.getContext('2d')
      s.filter = `blur(${halo}px)`
      s.drawImage(canvas, 0, 0)
      s.drawImage(canvas, 0, 0)
      s.filter = 'none'
      s.globalCompositeOperation = 'source-in'
      s.fillStyle = '#00ff00'
      s.fillRect(0, 0, w, h)
      out.globalCompositeOperation = 'lighter'
      out.drawImage(soft, 0, 0)
    }
    out.globalCompositeOperation = 'destination-over'
    out.fillStyle = '#000'
    out.fillRect(0, 0, w, h)
  }

  const box = (number) => {
    let [x0, y0, x1, y1] = [w, h, 0, 0]
    for (let i = 0; i < map.length; i++) {
      if (map[i] !== number) continue
      const x = i % w
      const y = (i - x) / w
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
    return [x0 / w, y0 / h, x1 / w, y1 / h]
  }

  // the object at a point, or the nearest one within `reach` (uv, sideways)
  const at = ([u, v], reach = 0) => {
    const cx = Math.round(u * w - 0.5)
    const cy = Math.round(v * h - 0.5)
    const R = Math.round(reach * w)
    let best = 0
    let near = Infinity
    for (let y = Math.max(0, cy - R); y <= Math.min(h - 1, cy + R); y++) {
      for (let x = Math.max(0, cx - R); x <= Math.min(w - 1, cx + R); x++) {
        const n = map[y * w + x]
        if (!n || n === GLASS) continue
        const d = (x - cx) ** 2 + (y - cy) ** 2
        if (d <= R * R && d < near) {
          near = d
          best = n
        }
      }
    }
    return best
  }
  return { shape, box, at }
}

export default function RoomScene({ scene, corner, running, onOpen, onFail }) {
  const stageRef = useRef(null)
  const canvasRef = useRef(null)
  const tagRefs = useRef({})
  const screenRefs = useRef([])
  const lookRefs = useRef([])
  const [hover, setHover] = useState(null)
  const [ready, setReady] = useState(false)
  const [zoomed, setZoomed] = useState(false)
  const [touch] = useState(() => window.matchMedia('(hover: none)').matches)

  // everything the frame loop touches lives here, outside React
  const S = useRef({
    // the upright view looks at the furniture, not the floor
    home: scene.id === 'tall' ? TALL_CENTER : 0.5,
    view: { cx: 0.5, cy: scene.id === 'tall' ? TALL_CENTER : 0.5, s: 1 },
    near: 1, // the zoom of the normal view
    zoomed: false,
    glide: false, // on its way back to the normal view
    fling: null, // how fast a swipe is still carrying the view, uv per second
    fingers: new Map(),
    pinch: null,
    sides: [null, null], // the nearest object out of sight on the left and right
    phase: sky.phase(), // the light on screen; waits for its pictures to load
    pointer: [0, 0],
    pointerT: [0, 0],
    hoverAmt: 0,
    hoverT: 0,
    hoverId: null,
    w: 1,
    h: 1,
    depthAt: () => 0.3,
    objects: null,
    drag: null,
    raf: 0,
    corner: null,
  }).current

  const openRef = useRef(onOpen)
  openRef.current = onOpen

  const engine = useRef(null)

  // where the view may be: the whole room while a corner is open, the normal band otherwise
  const hold = useCallback(
    (c, ext) => (S.corner ? clampCenter(c, ext) : clampView(c, ext, extent(S.w, S.h, scene.aspect, S.near), S.home)),
    [S, scene]
  )

  // back to the normal view, still facing the same way if the room is wider than the window
  const stepBack = useCallback(
    (duration) => {
      const [cx] = scene.id === 'tall' ? clampCenter([S.view.cx, S.home], extent(S.w, S.h, scene.aspect, S.near)) : [0.5]
      S.glide = true
      gsap.to(S.view, { cx, cy: S.home, s: S.near, duration, ease: 'power3.inOut', overwrite: true, onComplete: () => (S.glide = false) })
    },
    [S, scene]
  )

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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.75 : 1.5))

    const empty = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1)
    empty.needsUpdate = true

    const glassCanvas = document.createElement('canvas')
    const hoverCanvas = document.createElement('canvas')
    const glassTex = new THREE.CanvasTexture(glassCanvas)
    const hoverTex = new THREE.CanvasTexture(hoverCanvas)
    glassTex.flipY = hoverTex.flipY = false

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
      swayC[i].set(r.speed ?? 0.6, r.phase ?? 0, r.depth ?? 1, 0)
    })

    const glowA = Array.from({ length: MAX_GLOWS }, () => new THREE.Vector4())
    const glowB = Array.from({ length: MAX_GLOWS }, () => new THREE.Vector4())
    scene.glows.slice(0, MAX_GLOWS).forEach((g, i) => {
      glowA[i].set(g.at[0], g.at[1], g.r, 0)
      const [r, gg, b] = rgb(g.color)
      glowB[i].set(r, gg, b, GLOW_MODE[g.mode] ?? 0)
    })

    const uniforms = {
      uFrom: { value: empty },
      uTo: { value: empty },
      uSharp: { value: empty },
      uSharpPart: { value: new THREE.Vector2(0, 1) },
      uSharpAmt: { value: new THREE.Vector2() },
      uBlend: { value: 0 },
      uDepth: { value: empty },
      uGlass: { value: empty },
      uGlassBox: { value: new THREE.Vector4(0, 0, 1, 1) },
      uHaze: { value: new THREE.Vector4() },
      uLights: { value: 0 },
      uNight: { value: 0 },
      uHover: { value: empty },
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
      uSway: { value: swayTex },
      uSwayA: { value: swayA },
      uSwayB: { value: swayB },
      uSwayC: { value: swayC },
      uSwayCount: { value: Math.min(scene.sways.length, MAX_SWAYS) },
    }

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
      const near = homeZoom(S.w, S.h, scene)
      const was = S.near
      S.near = near
      // a new window size keeps how far you had pinched in
      if (!S.corner && S.glide) stepBack(0.4)
      else if (!S.corner) S.view.s *= near / was
      renderer.setSize(S.w, S.h, false)
      const pr = renderer.getPixelRatio()
      uniforms.uRes.value.set(S.w * pr, S.h * pr)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(stageRef.current)

    let disposed = false
    const loader = new THREE.TextureLoader()
    const pictures = {} // name → texture, or null while it loads
    const textures = []
    const picture = (name) => {
      if (name in pictures) return pictures[name]
      pictures[name] = null
      return loadTexture(loader, pictureUrl(scene, name), true).then((t) => {
        if (disposed) return t.dispose()
        textures.push(t)
        renderer.initTexture(t) // onto the graphics card now, not mid-fade
        pictures[name] = t
      })
    }
    // The sharper picture: fetched when someone zooms in, one time of day at a time.
    const sharp = { name: null, texture: null, amt: 0, asked: null, failed: null, want: null, held: 0 }
    const sharpen = (dt, a, b, t) => {
      const name = t > 0.5 ? b : a
      // while the light is passing through sunset on its way, sunset isn't worth fetching
      sharp.held = sharp.want === name ? sharp.held + dt : 0
      sharp.want = name
      if (S.zoomed && sharp.held > (sharp.name ? 1.2 : 0.1) && sharp.name !== name && !sharp.asked && sharp.failed !== name) {
        const next = closePicture(scene, name)
        if (!next || renderer.capabilities.maxTextureSize < 4096) sharp.failed = name
        else {
          sharp.asked = name
          loadTexture(loader, next.src, true)
            .then((texture) => {
              if (disposed) return texture.dispose()
              renderer.initTexture(texture)
              sharp.texture?.dispose()
              Object.assign(sharp, { name, texture, amt: 0 })
              uniforms.uSharp.value = texture
              uniforms.uSharpPart.value.set(...next.part)
            })
            .catch(() => (sharp.failed = name))
            .finally(() => (sharp.asked = null))
        }
      }
      // stays while a corner glides in and out, so nothing pops
      if (sharp.texture) sharp.amt = clamp(sharp.amt + dt / 0.45, 0, 1)
      uniforms.uSharpAmt.value.set(sharp.name === a ? sharp.amt : 0, sharp.name === b ? sharp.amt : 0)
    }

    const have = (phase) => needed(phase).every((n) => pictures[n])

    Promise.all([
      loadTexture(loader, scene.depth),
      loadTexture(loader, scene.objects),
      ...needed(S.phase).map(picture),
    ])
      .then(([depth, objects]) => {
        textures.push(depth, objects)
        if (disposed) return
        uniforms.uDepth.value = depth
        S.depthAt = readDepth(depth)
        S.objects = readObjects(objects)
        S.objects.shape(GLASS, glassCanvas)
        glassTex.needsUpdate = true
        uniforms.uGlass.value = glassTex
        uniforms.uGlassBox.value.set(...S.objects.box(GLASS))
        engine.current?.light(S.hoverId)
        setReady(true)
      })
      .catch(() => onFail?.())

    // Follow the shared time of day, but never ahead of the pictures it needs.
    const paint = (dt) => {
      const behind = (((sky.phase() - S.phase) % 4) + 4) % 4
      const next = behind > 3.5 ? sky.phase() : (S.phase + Math.min(behind, dt * 1.1)) % 4
      if (have(next)) S.phase = next
      // a missing picture stays unasked for if it fails: the light just holds
      else needed(next).forEach((n) => n in pictures || picture(n).catch(() => {}))
      const { a, b, t } = mixAt(S.phase)
      uniforms.uFrom.value = pictures[a] ?? pictures[b]
      uniforms.uTo.value = pictures[b] ?? pictures[a]
      uniforms.uBlend.value = t
      sharpen(dt, a, b, t)
      const at = (v) => blend(v, S.phase)
      uniforms.uHaze.value.set(at(HAZE.r), at(HAZE.g), at(HAZE.b), at(HAZE.a))
      uniforms.uLights.value = at(CITY_LIGHTS)
      uniforms.uNight.value = at(NIGHT)
      scene.glows.forEach((g, i) => (glowA[i].w = at(g.power)))
    }

    const clock = new THREE.Clock()
    const frame = () => {
      S.raf = requestAnimationFrame(frame)
      const dt = Math.min(clock.getDelta(), 0.05)
      const t = clock.elapsedTime

      // phones drift on their own; desktops follow the mouse
      if (touch) {
        const calm = S.near / Math.max(S.near, S.view.s)
        S.pointerT = [Math.sin(t * 0.31) * 0.45 * calm, Math.cos(t * 0.23) * 0.25 * calm]
      }
      const k = 1 - Math.exp(-dt * 3.2)
      S.pointer[0] += (S.pointerT[0] - S.pointer[0]) * k
      S.pointer[1] += (S.pointerT[1] - S.pointer[1]) * k
      S.hoverAmt += (S.hoverT - S.hoverAmt) * (1 - Math.exp(-dt * 8))

      const ext = extent(S.w, S.h, scene.aspect, S.view.s)
      // in a squarish window the sides are cut off: the mouse looks over to them
      if (!touch && !S.corner && !gsap.isTweening(S.view)) S.view.cx = 0.5 + (S.pointer[0] * (1 - ext[0])) / 2
      // a swipe carries on a little after the finger lifts
      if (S.fling && !S.fingers.size && !S.corner) {
        const to = [S.view.cx + S.fling[0] * dt, S.view.cy + S.fling[1] * dt]
        const at = hold(to, ext)
        ;[S.view.cx, S.view.cy] = at
        // each direction stops by itself when it meets an edge
        const v = S.fling.map((f, i) => (at[i] === to[i] ? f * Math.exp(-dt * 4.5) : 0))
        S.fling = Math.hypot(...v) > 0.01 ? v : null
      }
      const center = clampCenter([S.view.cx, S.view.cy], ext)
      const zoomed = touch && !S.corner && !S.glide && S.view.s > S.near * 1.04
      if (zoomed !== S.zoomed) setZoomed((S.zoomed = zoomed))
      paint(dt)
      uniforms.uTime.value = t
      uniforms.uCenter.value.set(center[0], center[1])
      uniforms.uExt.value.set(ext[0], ext[1])
      uniforms.uPointer.value.set(S.pointer[0], S.pointer[1])
      uniforms.uHoverAmt.value = S.hoverAmt

      // keep the HTML glued to the painting
      const map = { w: S.w, h: S.h, center, ext }
      const pp = { pointer: S.pointer, focus: scene.focus, strength: scene.strength, aspect: scene.aspect }
      const sides = [null, null]
      let [left, right] = [-Infinity, Infinity]
      for (const h of scene.hotspots) {
        const el = tagRefs.current[h.id]
        if (!el) continue
        const [x, y] = uvToScreen(h.tag, { ...map, offset: parallaxOffset(S.depthAt(h.tag), pp) })
        // everything stays inside the window; on phones the name hangs below, centred
        const edge = touch ? 14 + h.label.length * 4.2 : 16
        const tx = clamp(x, edge, S.w - edge)
        const ty = clamp(y, 20, S.h - 20) // or the browser scrolls to it when it gets the focus
        if (touch) {
          // out of sight, its name moves to the arrow on that side
          if (x < 0 && x > left) [left, sides[0]] = [x, h]
          if (x > S.w && x < right) [right, sides[1]] = [x, h]
          el.classList.toggle('is-off', x < 0 || x > S.w || y < 0 || y > S.h)
        }
        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`
      }
      if (touch) sides.forEach((h, i) => {
        const el = lookRefs.current[i]
        if (!el || S.sides[i] === h) return
        S.sides[i] = h
        el.classList.toggle('is-off', !h)
        if (h) el.querySelector('span').textContent = h.label
      })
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
      light(id) {
        const h = scene.hotspots.find((x) => x.id === id)
        if (!h || !S.objects) return
        S.objects.shape(h.number, hoverCanvas, 14)
        hoverTex.needsUpdate = true
        uniforms.uHover.value = hoverTex
      },
    }

    return () => {
      disposed = true
      engine.current?.stop()
      engine.current = null
      ro.disconnect()
      textures.forEach((t) => t.dispose())
      sharp.texture?.dispose()
      glassTex.dispose()
      swayTex.dispose()
      hoverTex.dispose()
      empty.dispose()
      material.dispose()
      mesh.geometry.dispose()
      renderer.dispose()
    }
  }, [S, scene, touch, onFail, hold, stepBack])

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
      if (id) engine.current?.light(id)
      S.hoverT = id ? 1 : 0
      if (stageRef.current) stageRef.current.style.cursor = id ? 'pointer' : ''
    },
    [S]
  )

  const hitTest = useCallback(
    (x, y, reach) => {
      if (!S.objects) return null
      const ext = extent(S.w, S.h, scene.aspect, S.view.s)
      const center = clampCenter([S.view.cx, S.view.cy], ext)
      const uv = screenToUv([x, y], { w: S.w, h: S.h, center, ext })
      const off = parallaxOffset(S.depthAt(uv), { pointer: S.pointer, focus: scene.focus, strength: scene.strength, aspect: scene.aspect })
      const p = [uv[0] + off[0], uv[1] + off[1]]
      return scene.hotspots[S.objects.at(p, (reach / S.w) * ext[0]) - 1]?.id ?? null
    },
    [S, scene]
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
      if (!S.corner && !e.target.closest?.('.room-tag, .room-look')) setHot(hitTest(x, y, 6))
    }
    if (S.fingers.has(e.pointerId)) S.fingers.set(e.pointerId, [x, y])
    if (S.pinch) movePinch()
    else if (S.drag && S.fingers.has(e.pointerId)) {
      const { drag } = S
      if (Math.hypot(x - drag.x, y - drag.y) > 6) drag.moved = true
      const was = [S.view.cx, S.view.cy]
      const ext = extent(S.w, S.h, scene.aspect, S.view.s)
      const now = hold([drag.cx - ((x - drag.x) / S.w) * ext[0], drag.cy - ((y - drag.y) / S.h) * ext[1]], ext)
      ;[S.view.cx, S.view.cy] = now
      const dt = Math.max(1, e.timeStamp - drag.t) / 1000
      drag.t = e.timeStamp
      drag.v = drag.v.map((v, i) => v + ((now[i] - was[i]) / dt - v) * 0.5)
    }
  }

  const startDrag = ([x, y], t, moved) => {
    const ext = extent(S.w, S.h, scene.aspect, S.view.s)
    const [cx, cy] = hold([S.view.cx, S.view.cy], ext)
    S.drag = { x, y, cx, cy, moved, t, v: [0, 0] }
  }

  const spread = () => {
    const [a, b] = [...S.fingers.values()]
    return { d: Math.max(24, Math.hypot(a[0] - b[0], a[1] - b[1])), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }
  }

  // the spot in the room between the two fingers stays between them
  const startPinch = () => {
    const ext = extent(S.w, S.h, scene.aspect, S.view.s)
    const { d, mid } = spread()
    gsap.killTweensOf(S.view)
    S.glide = false
    S.drag = null
    S.pinch = { d, s: S.view.s, uv: screenToUv(mid, { w: S.w, h: S.h, center: hold([S.view.cx, S.view.cy], ext), ext }) }
  }
  const movePinch = () => {
    const { d, mid } = spread()
    S.view.s = clamp((S.pinch.s * d) / S.pinch.d, S.near, S.near * MAX_PINCH)
    const ext = extent(S.w, S.h, scene.aspect, S.view.s)
    const { uv } = S.pinch
    ;[S.view.cx, S.view.cy] = hold([uv[0] - (mid[0] / S.w - 0.5) * ext[0], uv[1] - (mid[1] / S.h - 0.5) * ext[1]], ext)
  }

  const onPointerDown = (e) => {
    // with a mouse or trackpad about, a pinch on the screen is the browser's own zoom
    if (e.pointerType === 'mouse' || S.corner || S.fingers.size > (touch ? 1 : 0)) return
    // a finger can steer while the view steps back, but not stop it halfway
    gsap.killTweensOf(S.view, S.glide ? 'cx' : undefined)
    S.fling = null
    S.fingers.set(e.pointerId, local(e))
    if (S.fingers.size === 2) startPinch()
    else startDrag(local(e), e.timeStamp, false)
  }

  const onPointerUp = (e) => {
    if (!S.fingers.delete(e.pointerId)) return
    // the page can't be scrolled while zoomed in, so the whole room has to be in the window
    const el = stageRef.current
    if (!S.fingers.size && S.zoomed && Math.abs(el.getBoundingClientRect().top) > 2) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    if (S.pinch) {
      // the finger that stays goes on moving the picture, and never counts as a tap
      S.pinch = null
      if (S.view.s < S.near * 1.04) S.view.s = S.near
      startDrag([...S.fingers.values()][0], e.timeStamp, true)
      return
    }
    const { drag } = S
    S.drag = null
    // a finger that stopped before lifting means "stay here"
    if (drag?.moved && e.timeStamp - drag.t < 90) S.fling = drag.v.map((v) => clamp(v, -2.5, 2.5))
    if (!drag || drag.moved || S.corner || e.target.closest?.('.room-tag, .room-look, .room-zoom-out')) return
    const id = hitTest(...local(e), 24) // a fingertip is not a point
    if (id) openRef.current(id)
  }

  const letGo = () => {
    S.fingers.clear()
    S.drag = S.pinch = null
  }

  const zoomOut = (e) => {
    e.stopPropagation()
    S.fling = null
    stepBack(0.6)
  }

  // The page's own scrolling and zooming stay out of it: two fingers are always the
  // room's, and so is one finger once zoomed in. A swipe up or down scrolls otherwise.
  useEffect(() => {
    if (!touch) return
    const el = stageRef.current
    const claim = (e) => {
      if (!S.corner && e.cancelable && (S.zoomed || e.touches?.length > 1 || e.type === 'gesturestart')) e.preventDefault()
    }
    const events = ['touchmove', 'gesturestart']
    events.forEach((n) => el.addEventListener(n, claim, { passive: false }))
    return () => events.forEach((n) => el.removeEventListener(n, claim))
  }, [S, touch])

  const onClick = (e) => {
    if (S.corner) return
    if (e.nativeEvent.pointerType && e.nativeEvent.pointerType !== 'mouse') return
    const [x, y] = local(e)
    const id = hitTest(x, y, 6)
    if (id) openRef.current(id)
  }

  const onLeave = () => {
    S.pointerT = [0, 0]
    if (!S.corner) setHot(null)
  }

  // turn to an object that is out of sight
  const lookAt = (h) => {
    if (!h || S.corner) return
    S.fling = null
    const ext = extent(S.w, S.h, scene.aspect, S.glide ? S.near : S.view.s)
    const [cx, cy] = hold(h.tag, ext)
    gsap.to(S.view, { cx, cy, duration: 0.8, ease: 'power3.inOut', overwrite: 'auto' })
  }

  // ─── glide toward the open corner, and back out ──────────────────────────────
  useEffect(() => {
    S.corner = corner
    S.fingers.clear()
    S.drag = S.pinch = null
    const target = scene.hotspots.find((h) => h.id === (corner === 'work' ? 'product' : corner))
    gsap.killTweensOf(S.view)
    S.fling = null
    const near = homeZoom(S.w, S.h, scene)
    if (!target) {
      setHot(null)
      S.near = near
      stepBack(1)
      return
    }
    S.glide = false
    setHot(target.id)
    S.hoverT = 0.45 // a quieter glow on the corner that's open
    const b = bounds(target.poly)
    const bw = b.x1 - b.x0
    const bh = b.y1 - b.y0
    const ext1 = extent(S.w, S.h, scene.aspect, 1)
    const s = clamp(Math.min((0.5 * ext1[0]) / bw, (0.62 * ext1[1]) / bh), near * (near > 1 ? 0.9 : 1.12), Math.max(2.3, near * 1.35))
    const ext = extent(S.w, S.h, scene.aspect, s)
    const wide = S.w > 720
    // leave room for the panel, which opens on the far side from the object;
    // on phones the panel rises from below, so the object sits high
    const dir = panelSide(target) === 'left' ? -1 : 1
    const cx = (b.x0 + b.x1) / 2 + (wide ? 0.2 * ext[0] * dir : 0)
    const cy = (b.y0 + b.y1) / 2 + (wide ? 0 : 0.27 * ext[1])
    gsap.to(S.view, { cx, cy, s, duration: 1.0, ease: 'power3.inOut' })
  }, [corner, S, scene, setHot, stepBack])

  return (
    <div
      ref={stageRef}
      className={`room-stage2${ready ? ' is-ready' : ''}${touch ? ' is-touch' : ''}${zoomed ? ' is-zoomed' : ''}`}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={onLeave}
      onPointerCancel={letGo}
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
            className={`room-tag${h.tag[0] > 0.7 ? ' room-tag--flip' : ''}${h.above ? ' room-tag--above' : ''}${hover === h.id ? ' is-hot' : ''}`}
            aria-label={`${h.label}: ${h.caption}`}
            onMouseEnter={() => !corner && setHot(h.id)}
            onMouseLeave={() => !corner && setHot(null)}
            onFocus={() => {
              if (corner) return
              setHot(h.id)
              if (tagRefs.current[h.id]?.classList.contains('is-off')) lookAt(h)
            }}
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
        {/* the tags above already reach every object by keyboard and screen reader */}
        {touch && ['left', 'right'].map((side, i) => (
          <button
            key={side}
            ref={(el) => (lookRefs.current[i] = el)}
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className={`room-look room-look--${side} is-off`}
            onClick={(e) => {
              e.stopPropagation()
              lookAt(S.sides[i])
            }}
          >
            <span />
          </button>
        ))}
      </div>
      {touch && (
        <button type="button" className="room-zoom-out" onClick={zoomOut}>
          Zoom out
        </button>
      )}
    </div>
  )
}
