import { P, pts, shade, STROKE, THIN, C } from '../iso'

// A box with its three visible faces: top, left (u = u0) and right (v = v0).
// `color` is the base; the faces are shaded from it unless given explicitly.
export function Box({ u, v, z = 0, du, dv, dz, color, top, left, right, thin, children, ...rest }) {
  const s = thin ? THIN : STROKE
  const t = top ?? shade(color, 0.18)
  const l = left ?? color
  const r = right ?? shade(color, -0.16)
  const z1 = z + dz
  return (
    <g {...rest}>
      <polygon points={pts(P(u, v, z), P(u, v + dv, z), P(u, v + dv, z1), P(u, v, z1))} fill={l} {...s} />
      <polygon points={pts(P(u, v, z), P(u + du, v, z), P(u + du, v, z1), P(u, v, z1))} fill={r} {...s} />
      <polygon points={pts(P(u, v, z1), P(u + du, v, z1), P(u + du, v + dv, z1), P(u, v + dv, z1))} fill={t} {...s} />
      {children}
    </g>
  )
}

// a flat polygon on the floor / any plane, from grid points
export function Iso({ points, fill, thin, ...rest }) {
  return <polygon points={pts(...points.map((p) => P(...p)))} fill={fill} {...(thin ? THIN : STROKE)} {...rest} />
}

// an upright cylinder (pot, mug, lamp base): an iso ellipse top + side
export function Cylinder({ u, v, z = 0, r, h, color, top, children, ...rest }) {
  const [cx, cyBottom] = P(u, v, z)
  const cyTop = cyBottom - h * 30
  const rx = r * 79
  const ry = rx / 2
  return (
    <g {...rest}>
      <path
        d={`M${cx - rx},${cyTop} L${cx - rx},${cyBottom} A${rx},${ry} 0 0 0 ${cx + rx},${cyBottom} L${cx + rx},${cyTop}`}
        fill={color}
        {...STROKE}
      />
      <ellipse cx={cx} cy={cyTop} rx={rx} ry={ry} fill={top ?? shade(color, 0.2)} {...STROKE} />
      {children}
    </g>
  )
}

// a soft floor shadow under an object
export function Shadow({ u, v, rx, ry, opacity = 0.18 }) {
  const [x, y] = P(u, v, 0)
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={C.ink} opacity={opacity} />
}

// a leafy plant in screen space, rooted at (x, y); the leaves sway as a group
export function Leaves({ x, y, scale = 1, color = C.sage, dark = C.sageDark, delay = 0 }) {
  const leaf = (rot, len, w, fill) => (
    <path
      key={`${rot}-${len}`}
      d={`M0,0 C${w},${-len * 0.35} ${w * 0.7},${-len * 0.8} 0,${-len} C${-w * 0.7},${-len * 0.8} ${-w},${-len * 0.35} 0,0 Z`}
      transform={`rotate(${rot})`}
      fill={fill}
      {...THIN}
    />
  )
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="idle-sway" style={{ animationDelay: `${delay}s`, transformOrigin: '50% 100%' }}>
        {leaf(-55, 46, 16, dark)}
        {leaf(55, 44, 16, dark)}
        {leaf(-28, 62, 18, color)}
        {leaf(26, 60, 18, color)}
        {leaf(0, 72, 18, shade(color, 0.12))}
      </g>
    </g>
  )
}
