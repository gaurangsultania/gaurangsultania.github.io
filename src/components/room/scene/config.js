import raw from './scene.json'

// scene.json is authored in painting pixels; the engine works in 0–1 uv.
export function normalize(json) {
  const [W, H] = json.size
  const n = ([x, y]) => [x / W, y / H]
  const url = (p) => `${import.meta.env.BASE_URL}${p}`
  return {
    raw: json,
    size: json.size,
    aspect: W / H,
    base: url(json.textures.base),
    depth: url(json.textures.depth),
    focus: json.parallax.focus,
    strength: json.parallax.strength,
    skyTop: json.outside.skyTop / H,
    horizon: json.outside.horizon / H,
    mobileStartX: (json.mobileStartX ?? W / 2) / W,
    hotspots: json.hotspots.map((h) => ({ ...h, tag: n(h.tag), poly: h.poly.map(n) })),
    window: json.window.map((p) => p.map(n)),
    screens: json.screens.map((s) => ({ ...s, quad: s.quad.map(n) })),
    glows: json.glows.map((g) => ({ ...g, at: n(g.at), r: g.r / H })),
    layers: json.layers.map((l) => ({
      ...l,
      src: url(l.src),
      amp: l.kind === 'sway' ? l.amp / W : l.amp,
      pivot: n(l.pivot),
      reach: (l.reach ?? H / 4) / H,
    })),
  }
}

export const scene = normalize(raw)

// warm the browser cache while the visitor is still walking the galaxy
export function prefetchScene() {
  for (const src of [scene.base, scene.depth, ...scene.layers.map((l) => l.src)]) {
    const img = new Image()
    img.decoding = 'async'
    img.src = src
  }
}
