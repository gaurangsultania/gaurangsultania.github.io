import wide from './scene.json'
import tall from './scene.portrait.json'
import { sky, mixAt } from './timeOfDay'

// Both files are written by Blender (blender/scripts/export.py) in picture
// pixels; the engine works in 0–1 uv.
const url = (p) => `${import.meta.env.BASE_URL}${p}`

function normalize(json, id) {
  const [W, H] = json.size
  const n = ([x, y]) => [x / W, y / H]
  return {
    id,
    size: json.size,
    aspect: W / H,
    pictures: { day: url(json.textures.day), sunset: url(json.textures.sunset), night: url(json.textures.night) },
    // sharper pictures for zooming in on phones, of the part of the height they show
    close: json.close && {
      part: json.close.part,
      pictures: { day: url(json.close.day), sunset: url(json.close.sunset), night: url(json.close.night) },
    },
    depth: url(json.textures.depth),
    objects: url(json.textures.objects),
    focus: json.parallax.focus,
    strength: json.parallax.strength,
    // each corner's number in the objects map is its place in the list, from 1
    hotspots: json.hotspots.map((h, i) => ({ ...h, number: i + 1, tag: n(h.tag), poly: h.poly.map(n), points: h.poly, at: h.tag })),
    screens: json.screens.map((s) => ({ ...s, quad: s.quad.map(n) })),
    glows: json.glows.map((g) => ({ ...g, at: n(g.at), r: g.r / H })),
    sways: json.sways.map((r) => {
      const [x0, y0, x1, y1] = r.box
      return {
        ...r,
        box: [x0 / W, y0 / H, x1 / W, y1 / H],
        poly: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(n),
        pivot: n(r.pivot),
        reach: r.reach / H,
        amp: r.amp / W,
      }
    }),
  }
}

export const scenes = { wide: normalize(wide, 'wide'), tall: normalize(tall, 'tall') }

// upright windows get the upright picture: closer in, with the sides a swipe away
export const pickScene = () => (window.innerWidth / window.innerHeight < 0.8 ? scenes.tall : scenes.wide)

// The wide picture comes in two sizes; most screens can't show the larger one.
export function pictureUrl(scene, name) {
  const src = scene.pictures[name]
  if (scene.id === 'tall') return src
  const px = window.innerWidth * Math.min(window.devicePixelRatio || 1, 1.5)
  return px > 2000 && !navigator.connection?.saveData ? src : src.replace('.webp', '-2560.webp')
}

// The sharper picture for a closer look, or null if the one on screen is already the best.
export function closePicture(scene, name) {
  if (navigator.connection?.saveData) return null
  if (scene.close) return { src: scene.close.pictures[name], part: scene.close.part }
  const src = scene.pictures[name]
  return src === pictureUrl(scene, name) ? null : { src, part: [0, 1] }
}

const loaded = new Map()
function fetchImage(src) {
  if (!loaded.has(src)) {
    const img = new Image()
    img.decoding = 'async'
    img.src = src
    loaded.set(src, img)
    img.onerror = () => loaded.delete(src)
  }
}
export const loadPicture = (scene, name) => fetchImage(pictureUrl(scene, name))

// the pictures this moment needs: one, or two while the light is changing
export function needed(phase) {
  const { a, b, t } = mixAt(phase)
  if (t < 0.004) return [a]
  if (t > 0.996) return [b]
  return [a, b]
}

// warm the browser cache while the visitor is still walking the galaxy
export function prefetchScene() {
  const scene = pickScene()
  needed(sky.phase()).forEach((name) => loadPicture(scene, name))
}
