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
    skyLeft: (json.outside.skyLeft ?? 0) / W,
    horizon: json.outside.horizon / H,
    outsideMode: json.outside.mode === 'painted' ? 1 : 0,
    mobileStartX: (json.mobileStartX ?? W / 2) / W,
    hotspots: json.hotspots.map((h) => ({ ...h, tag: n(h.tag), poly: h.poly.map(n) })),
    window: json.window.map((p) => p.map(n)),
    screens: json.screens.map((s) => ({ ...s, quad: s.quad.map(n) })),
    glows: json.glows.map((g) => ({ ...g, at: n(g.at), r: g.r / H })),
    sways: (json.sways ?? []).map((r) => {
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
    steams: (json.steams ?? []).map((st) => ({ ...st, at: n(st.at), height: st.height / H })),
    layers: (json.layers ?? []).map((l) => ({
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
