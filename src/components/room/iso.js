// Isometric (2:1) projection for the room.
//
// The floor is a 10 × 10 grid. `u` runs from the front corner toward the
// right corner, `v` from the front corner toward the left corner, `z` is up.
// Wall A (left in screen) is the plane v = 10, wall B (right) is u = 10.
//
//                 back (10,10)
//               /            \
//   left (0,10)                (10,0) right
//               \            /
//                front (0,0)

export const ORIGIN = { x: 800, y: 900 }
export const UX = 56 // screen x per unit of u (and -v)
export const UY = 28 // screen y per unit of u or v
export const UZ = 30 // screen y per unit of z

export function P(u, v, z = 0) {
  return [ORIGIN.x + UX * (u - v), ORIGIN.y - UY * (u + v) - UZ * z]
}

export const pts = (...ps) => ps.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')

// Affine transforms that map a flat 2D drawing onto an isometric surface.
// In local space 20px = 1 grid unit, x to the right, y downward.
const S = 20

// a face parallel to wall A (plane v = const), seen from the room;
// local origin at its top-left corner (u0, zTop)
export function onWallA(u0, v, zTop) {
  const [x, y] = P(u0, v, zTop)
  return `matrix(${UX / S} ${-UY / S} 0 ${UZ / S} ${x} ${y})`
}

// a face parallel to wall B (plane u = const), seen from the room;
// local origin at its top-left corner (vMax, zTop) — x runs toward smaller v
export function onWallB(u, vMax, zTop) {
  const [x, y] = P(u, vMax, zTop)
  return `matrix(${UX / S} ${UY / S} 0 ${UZ / S} ${x} ${y})`
}

// a horizontal surface (plane z = const); local x runs along +u, local y along +v
export function onTop(u0, v0, z) {
  const [x, y] = P(u0, v0, z)
  return `matrix(${UX / S} ${-UY / S} ${-UX / S} ${-UY / S} ${x} ${y})`
}

// lighten (amt > 0) or darken (amt < 0) a hex colour
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16)
  const f = (c) => {
    const v = amt < 0 ? c * (1 + amt) : c + (255 - c) * amt
    return Math.max(0, Math.min(255, Math.round(v)))
  }
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255)
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

export const C = {
  ink: '#4a2c2a',
  inkSoft: '#7a4d42',
  wallA: '#f7e4c9',
  wallB: '#f0d3ae',
  wallCap: '#fff4e3',
  stripe: '#efd2ae',
  floor: '#e3ad72',
  floorLine: '#cf9659',
  slab: '#b77a4b',
  white: '#fffaf2',
  paper: '#fff6e6',
  terracotta: '#e07a5f',
  sage: '#9cc08a',
  sageDark: '#6f9a63',
  mustard: '#f2c14e',
  blue: '#7fa7c9',
  blueDark: '#4f7aa3',
  berry: '#d96c8a',
  lavender: '#b8a5da',
  peach: '#f6b98f',
  wood: '#c98a55',
  woodDark: '#a96d3f',
  screen: '#2d2b45',
  night: '#2b3a67',
  skin: '#f3c9a6',
  hair: '#3b2620',
  cork: '#d39b62',
  green: '#3f8f6b',
}

export const STROKE = { stroke: C.ink, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' }
export const THIN = { stroke: C.ink, strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' }

// strokes for drawings mapped onto faces: keep an even line under the skew
export const FSTROKE = { ...STROKE, vectorEffect: 'non-scaling-stroke' }
export const FTHIN = { ...THIN, vectorEffect: 'non-scaling-stroke' }
