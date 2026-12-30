// Shared maths for the room: where the picture sits on screen, and mapping HTML
// onto screens in it.

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const OVERSCAN = 1.03 // a sliver of slack so parallax never shows an edge

// visible part of the painting (uv units) for a viewport and zoom
export function extent(w, h, aspect, s = 1) {
  const V = w / Math.max(1, h)
  return [Math.min(1, V / aspect) / (s * OVERSCAN), Math.min(1, aspect / V) / (s * OVERSCAN)]
}

// The upright picture is shown closer than it needs to be: this much of its
// height fills the window, and the rest of the room is a sideways swipe away.
export const TALL_BAND = 0.44
export const TALL_CENTER = 0.43
export const homeZoom = (w, h, scene) =>
  scene.id === 'tall' ? Math.max(1, extent(w, h, scene.aspect)[1] / TALL_BAND) : 1

export function clampCenter([cx, cy], [ex, ey]) {
  return [clamp(cx, ex / 2, 1 - ex / 2), clamp(cy, ey / 2, 1 - ey / 2)]
}

// How far pinching goes, and how far the view may then move: up and down it stays
// within what the normal view shows, so nobody ends up looking at bare floor.
export const MAX_PINCH = 3
export function clampView([cx, cy], ext, [, homeY], home) {
  const room = Math.max(0, homeY - ext[1]) / 2
  return clampCenter([cx, clamp(cy, home - room, home + room)], ext)
}

// painting uv → screen px, given the parallax offset at that depth
export function uvToScreen([u, v], { w, h, center, ext, offset = [0, 0] }) {
  return [((u - offset[0] - center[0]) / ext[0] + 0.5) * w, ((v - offset[1] - center[1]) / ext[1] + 0.5) * h]
}

export function screenToUv([x, y], { w, h, center, ext }) {
  return [center[0] + (x / w - 0.5) * ext[0], center[1] + (y / h - 0.5) * ext[1]]
}

export function parallaxOffset(depth, { pointer, focus, strength, aspect }) {
  const k = (depth - focus) * strength
  return [pointer[0] * k, pointer[1] * k * aspect]
}

export function bounds(poly) {
  const xs = poly.map((p) => p[0])
  const ys = poly.map((p) => p[1])
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}

// solve A·x = b (Gaussian elimination, small systems only)
function solve(A, b) {
  const n = b.length
  const M = A.map((row, i) => [...row, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const f = M[r][c] / M[c][c]
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]
    }
  }
  return M.map((row, i) => row[n] / row[i])
}

// CSS matrix3d that maps a w×h box onto four screen points (tl, tr, br, bl)
export function quadToMatrix3d(w, h, quad) {
  const src = [[0, 0], [w, 0], [w, h], [0, h]]
  const A = []
  const b = []
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i]
    const [X, Y] = quad[i]
    A.push([x, y, 1, 0, 0, 0, -X * x, -X * y]); b.push(X)
    A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y]); b.push(Y)
  }
  const H = solve(A, b)
  const m = [H[0], H[3], 0, H[6], H[1], H[4], 0, H[7], 0, 0, 1, 0, H[2], H[5], 0, 1]
  return `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`
}

// a soft-edged mask (r channel) for regions that sway
export function drawSoft(canvas, polys, feather = 8) {
  const ctx = canvas.getContext('2d')
  const { width: W, height: H } = canvas
  ctx.filter = 'none'
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, W, H)
  ctx.filter = `blur(${feather}px)`
  ctx.fillStyle = '#ff0000'
  for (const poly of polys) {
    ctx.beginPath()
    poly.forEach(([x, y], i) => (i ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H)))
    ctx.closePath()
    ctx.fill()
  }
  ctx.filter = 'none'
}
