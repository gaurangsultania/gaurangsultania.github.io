import { P, pts, onWallA, onWallB, onTop, C, STROKE, THIN, FSTROKE, FTHIN, shade } from '../iso'
import { Box, Cylinder, Shadow, Leaves } from './shapes'

// Everything that isn't clickable: the room itself and the cosy bits.
// Split in two so clickable corners can sit between them in paint order.

function Walls() {
  const stripesA = [1, 2, 3, 4, 5, 6, 7, 8, 9]
  return (
    <g>
      {/* diorama base under the floor */}
      <polygon points={pts(P(0, 10, 0), P(0, 0, 0), P(0, 0, -1.3), P(0, 10, -1.3))} fill={C.slab} {...STROKE} />
      <polygon points={pts(P(0, 0, 0), P(10, 0, 0), P(10, 0, -1.3), P(0, 0, -1.3))} fill={shade(C.slab, -0.18)} {...STROKE} />

      {/* wall B (right), then wall A (left) which overlaps the corner */}
      <Box u={10} v={0} z={-1.3} du={0.5} dv={10.5} dz={10.3} color={C.wallB} left={C.wallB} right={shade(C.wallB, -0.25)} top={C.wallCap} />
      <Box u={0} v={10} z={-1.3} du={10.5} dv={0.5} dz={10.3} color={C.wallA} left={shade(C.wallA, -0.2)} right={C.wallA} top={C.wallCap} />

      {/* soft wallpaper stripes */}
      {stripesA.map((k) => (
        <line key={`a${k}`} {...lineProps(P(k, 10, 0.7), P(k, 10, 8.7))} stroke={C.stripe} strokeWidth={6} />
      ))}
      {stripesA.map((k) => (
        <line key={`b${k}`} {...lineProps(P(10, k, 0.7), P(10, k, 8.7))} stroke={shade(C.stripe, -0.06)} strokeWidth={6} />
      ))}
      {/* a little dotted border under the cap */}
      <line {...lineProps(P(0, 10, 8.55), P(10, 10, 8.55))} stroke={C.terracotta} strokeWidth={3} strokeDasharray="2 12" strokeLinecap="round" />
      <line {...lineProps(P(10, 10, 8.55), P(10, 0, 8.55))} stroke={C.terracotta} strokeWidth={3} strokeDasharray="2 12" strokeLinecap="round" />

      {/* floor + planks */}
      <polygon points={pts(P(0, 0, 0), P(10, 0, 0), P(10, 10, 0), P(0, 10, 0))} fill={C.floor} {...STROKE} />
      {[1.25, 2.5, 3.75, 5, 6.25, 7.5, 8.75].map((k) => (
        <line key={`p${k}`} {...lineProps(P(0, k, 0), P(10, k, 0))} stroke={C.floorLine} strokeWidth={2} />
      ))}
      {[[2, 0.6], [6, 1.9], [3.5, 3.1], [8, 4.4], [1.5, 5.6], [5.5, 6.9], [7.5, 8.1], [2.8, 9.4]].map(([u, v]) => (
        <line key={`j${u}${v}`} {...lineProps(P(u, v - 0.6, 0), P(u, v + 0.6, 0))} stroke={C.floorLine} strokeWidth={2} />
      ))}

      {/* skirting boards */}
      <Box u={0} v={9.88} du={10} dv={0.12} dz={0.55} color={C.white} thin />
      <Box u={9.88} v={0} du={0.12} dv={9.88} dz={0.55} color={C.white} thin />
    </g>
  )
}

const lineProps = (a, b) => ({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] })

function Window() {
  // glass: 46 × 70 local px
  return (
    <g>
      <Box u={6.7} v={9.78} du={2.8} dv={0.22} z={3.5} dz={4} color={C.white} />
      <g transform={onWallA(6.9, 9.78, 7.3)}>
        <g clipPath="url(#room-window-clip)">
          <rect x={0} y={0} width={52} height={72} fill="url(#room-sky)" />
          {[
            [8, 10, 1.1, 0], [20, 6, 0.8, 1.2], [38, 14, 1, 2.1], [12, 30, 0.7, 0.6],
            [44, 34, 0.9, 1.7], [28, 24, 0.6, 2.8], [6, 48, 0.8, 3.3], [40, 52, 0.7, 0.9],
          ].map(([x, y, r, d]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="#fff8dc" className="idle-twinkle" style={{ animationDelay: `${d}s` }} />
          ))}
          {/* the star you followed here */}
          <g transform="translate(31 40)">
            <g className="idle-glow">
              <circle r={7} fill="#f2c14e" opacity={0.25} />
              <path d="M0,-5 L1.2,-1.2 L5,0 L1.2,1.2 L0,5 L-1.2,1.2 L-5,0 L-1.2,-1.2 Z" fill="#ffe7a0" />
            </g>
          </g>
          {/* moon */}
          <path d="M14,58 a6,6 0 1,0 8,-8 a5,5 0 1,1 -8,8 Z" fill="#fff1c9" />
          <g className="shooting-star">
            <line x1={0} y1={0} x2={10} y2={4} stroke="#fff8dc" strokeWidth={1.2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </g>
        </g>
        <rect x={0} y={0} width={46} height={70} fill="none" {...FSTROKE} />
        <line x1={23} y1={0} x2={23} y2={70} {...FSTROKE} stroke={C.white} strokeWidth={5} />
        <line x1={0} y1={33} x2={46} y2={33} {...FSTROKE} stroke={C.white} strokeWidth={5} />
        <line x1={23} y1={0} x2={23} y2={70} {...FTHIN} />
        <line x1={0} y1={33} x2={46} y2={33} {...FTHIN} />
      </g>
      {/* sill */}
      <Box u={6.55} v={9.5} du={3.1} dv={0.5} z={3.3} dz={0.22} color={C.white} />
      {/* curtains */}
      <g transform={onWallA(6.35, 9.7, 7.9)}>
        <line x1={0} y1={2} x2={66} y2={2} {...FSTROKE} strokeWidth={4} />
        <g className="idle-curtain" style={{ transformOrigin: '50% 0%' }}>
          <path d="M2,3 L14,3 C13,30 16,58 12,86 C8,84 4,88 1,86 C3,58 0,30 2,3 Z" fill={C.berry} {...FSTROKE} />
          <path d="M6,8 C6,30 8,60 6,82" fill="none" {...FTHIN} stroke={shade(C.berry, -0.25)} />
        </g>
        <g className="idle-curtain" style={{ transformOrigin: '50% 0%', animationDelay: '-2.5s' }}>
          <path d="M52,3 L64,3 C66,30 63,58 65,86 C62,88 58,84 54,86 C50,58 53,30 52,3 Z" fill={C.berry} {...FSTROKE} />
          <path d="M59,8 C58,30 60,60 59,82" fill="none" {...FTHIN} stroke={shade(C.berry, -0.25)} />
        </g>
      </g>
    </g>
  )
}

function Clock() {
  return (
    <g transform={onWallA(2.4, 9.92, 8.0)}>
      <circle cx={10} cy={10} r={10} fill={C.white} {...FSTROKE} />
      <circle cx={10} cy={10} r={7.5} fill="none" {...FTHIN} stroke={C.mustard} strokeWidth={3} />
      <g className="clock-hand" style={{ transformOrigin: '10px 10px', transformBox: 'view-box' }}>
        <line x1={10} y1={10} x2={10} y2={4} {...FSTROKE} />
      </g>
      <line x1={10} y1={10} x2={14} y2={10} {...FSTROKE} />
      <circle cx={10} cy={10} r={1.2} fill={C.ink} />
    </g>
  )
}

function Bed() {
  return (
    <g>
      <Shadow u={8.2} v={8.6} rx={130} ry={40} />
      <Box u={9.78} v={7.5} du={0.22} dv={2.5} dz={2.7} color={C.wood} />
      {/* headboard heart */}
      <g transform={onWallB(9.78, 9.6, 2.35)}>
        <path d="M24,10 C24,6 30,6 30,10 C30,6 36,6 36,10 C36,14 30,17 30,18 C30,17 24,14 24,10 Z" fill={C.berry} {...FTHIN} />
      </g>
      <Box u={6.3} v={7.5} du={3.48} dv={2.5} dz={0.8} color={C.wood} />
      <Box u={6.4} v={7.6} du={3.3} dv={2.3} z={0.8} dz={0.45} color={C.white} />
      <Box u={8.85} v={7.8} du={0.8} dv={1.9} z={1.25} dz={0.35} color={C.paper} />
      {/* quilt */}
      <Box u={6.25} v={7.45} du={2.65} dv={2.45} z={1.15} dz={0.3} color={C.lavender}>
        <g transform={onTop(6.25, 7.45, 1.45)}>
          {[10, 26, 42].map((x) => (
            <line key={x} x1={x} y1={2} x2={x} y2={47} {...FTHIN} stroke={C.white} strokeWidth={2.5} strokeDasharray="4 5" />
          ))}
          {[12, 30].map((y) => (
            <line key={y} x1={2} y1={y} x2={51} y2={y} {...FTHIN} stroke={C.white} strokeWidth={2.5} strokeDasharray="4 5" />
          ))}
        </g>
      </Box>
      <Cat />
    </g>
  )
}

function Cat() {
  const [x, y] = P(7.3, 8.7, 1.45)
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="idle-breathe" style={{ transformOrigin: '50% 100%' }}>
        <path d="M-26,0 C-30,-18 -10,-26 6,-24 C22,-22 30,-12 26,0 Z" fill="#f2a65a" {...STROKE} />
        <path d="M22,-2 C34,-2 36,-14 28,-16" fill="none" {...STROKE} stroke={C.ink} />
        <path d="M22,-2 C34,-2 36,-14 28,-16" fill="none" stroke="#f2a65a" strokeWidth={4} strokeLinecap="round" />
        {/* head tucked in */}
        <circle cx={-16} cy={-10} r={11} fill="#f6b46c" {...STROKE} />
        <path d="M-25,-15 L-24,-25 L-17,-19 M-13,-20 L-8,-26 L-7,-16" fill="#f6b46c" {...THIN} />
        <path d="M-21,-9 q2,2 4,0 M-14,-9 q2,2 4,0" fill="none" {...THIN} />
        <path d="M-6,-20 q6,-3 12,0" fill="none" stroke="#d98a3e" strokeWidth={2.5} strokeLinecap="round" />
        <path d="M2,-22 q6,-2 10,1" fill="none" stroke="#d98a3e" strokeWidth={2.5} strokeLinecap="round" />
      </g>
      <g className="zzz" fontFamily="Fredoka, sans-serif" fontWeight={600} fill={C.inkSoft}>
        <text x={-8} y={-34} fontSize={12}>z</text>
        <text x={0} y={-46} fontSize={9} style={{ animationDelay: '1.3s' }}>z</text>
      </g>
    </g>
  )
}

function Dresser() {
  return (
    <g>
      <Box u={4.3} v={9.2} du={1.9} dv={0.72} dz={2} color={C.sage} />
      <g transform={onWallA(4.3, 9.2, 2)}>
        <rect x={3} y={4} width={32} height={14} rx={3} fill={shade(C.sage, 0.1)} {...FTHIN} />
        <rect x={3} y={22} width={32} height={14} rx={3} fill={shade(C.sage, 0.1)} {...FTHIN} />
        <circle cx={19} cy={11} r={2} fill={C.mustard} {...FTHIN} />
        <circle cx={19} cy={29} r={2} fill={C.mustard} {...FTHIN} />
      </g>
      {/* record player, the record turning */}
      <Box u={4.55} v={9.3} du={1.05} dv={0.62} z={2} dz={0.28} color={C.terracotta} />
      <g transform={onTop(4.6, 9.33, 2.28)}>
        <g className="spin" style={{ transformOrigin: '9px 6px', transformBox: 'view-box' }}>
          <circle cx={9} cy={6} r={5.5} fill="#2a2730" {...FTHIN} />
          <circle cx={9} cy={6} r={3.6} fill="none" stroke="#4a4652" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <circle cx={9} cy={6} r={1.8} fill={C.mustard} />
          <rect x={8.6} y={1} width={0.8} height={2.4} fill={C.white} />
        </g>
      </g>
      <Cylinder u={5.95} v={9.55} z={2} r={0.18} h={0.4} color={C.terracotta} />
      <Leaves x={P(5.95, 9.55, 2.4)[0]} y={P(5.95, 9.55, 2.4)[1]} scale={0.38} delay={-1} />
    </g>
  )
}

function Rug() {
  return (
    <g transform={onTop(3.6, 2.9, 0)}>
      <rect x={0} y={0} width={76} height={76} rx={16} fill={C.mustard} {...FSTROKE} />
      <rect x={7} y={7} width={62} height={62} rx={11} fill="none" stroke={C.terracotta} strokeWidth={3} strokeDasharray="1 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <rect x={18} y={18} width={40} height={40} rx={8} fill={shade(C.mustard, 0.25)} {...FTHIN} />
      <path d="M38,26 L44,38 L38,50 L32,38 Z" fill={C.berry} {...FTHIN} />
    </g>
  )
}

export function ShellBack() {
  return (
    <g className="room-decor">
      <Walls />
      <Window />
      <Clock />
      <Rug />
      {/* moonlight falling from the window */}
      <polygon
        points={pts(P(6.9, 9.78, 3.75), P(9.2, 9.78, 3.75), P(9.6, 7.4, 1.3), P(7.3, 7.4, 1.3))}
        fill="url(#room-moonlight)"
        className="idle-glow-soft"
      />
      <Bed />
      <Dresser />
      {/* plant in the gap between the music desk and the dresser */}
      <Shadow u={3.95} v={9.35} rx={26} ry={9} />
      <Cylinder u={3.95} v={9.35} r={0.3} h={0.9} color={C.blue} />
      <Leaves x={P(3.95, 9.35, 0.9)[0]} y={P(3.95, 9.35, 0.9)[1]} scale={0.85} delay={-2} />
    </g>
  )
}

export function DecorFront() {
  const [px, py] = P(3.2, 0.6, 0.95)
  return (
    <g className="room-decor">
      {/* pouf */}
      <Shadow u={5.6} v={1.6} rx={40} ry={14} />
      <Cylinder u={5.6} v={1.6} r={0.45} h={0.7} color={C.blue}>
        <path d={`M${P(5.6, 1.6)[0] - 20},${P(5.6, 1.6, 0.7)[1]} q20,8 40,0`} fill="none" stroke={C.white} strokeWidth={2.5} strokeLinecap="round" />
      </Cylinder>
      {/* big monstera in the front corner */}
      <Shadow u={3.2} v={0.6} rx={34} ry={12} />
      <Cylinder u={3.2} v={0.6} r={0.38} h={0.95} color={C.terracotta}>
        <path d={`M${px - 26},${py + 14} h52`} stroke={shade(C.terracotta, -0.2)} strokeWidth={3} />
      </Cylinder>
      <Leaves x={px} y={py} scale={1.25} color="#8cc27a" dark="#5f9a57" delay={-0.5} />
      {/* the reading lamp's warm pool of light */}
      <g className="idle-flicker" pointerEvents="none">
        <ellipse cx={663} cy={525} rx={95} ry={70} fill="url(#room-lamp)" />
        <ellipse cx={640} cy={690} rx={140} ry={52} fill="url(#room-lamp)" />
      </g>
      {/* dust motes in the lamp light and the moonlight */}
      {[[640, 560, 0], [672, 590, 2], [700, 545, 4], [655, 625, 1], [620, 600, 3]].map(([x, y, d]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={2} fill="#fff4cf" className="mote" style={{ animationDelay: `${-d}s` }} />
      ))}
      {[[760, 330, 1], [792, 365, 3.5], [742, 372, 2.2]].map(([x, y, d]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={1.6} fill="#e8f0ff" className="mote" style={{ animationDelay: `${-d}s` }} />
      ))}
    </g>
  )
}

export function Defs() {
  return (
    <defs>
      <linearGradient id="room-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1d2550" />
        <stop offset="1" stopColor="#4c4d8c" />
      </linearGradient>
      <linearGradient id="room-moonlight" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#dfe8ff" stopOpacity="0.32" />
        <stop offset="1" stopColor="#dfe8ff" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="room-lamp">
        <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.7" />
        <stop offset="0.5" stopColor="#ffd77a" stopOpacity="0.25" />
        <stop offset="1" stopColor="#ffd77a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="room-screen-glow">
        <stop offset="0" stopColor="#9fd3ff" stopOpacity="0.35" />
        <stop offset="1" stopColor="#9fd3ff" stopOpacity="0" />
      </radialGradient>
      <clipPath id="room-window-clip">
        <rect x={0} y={0} width={46} height={70} />
      </clipPath>
      {/* the sticker outline: a white halo grown from the shape, with a soft drop */}
      <filter id="room-sticker" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius="6" result="grown" />
        <feOffset in="grown" dy="6" result="drop" />
        <feGaussianBlur in="drop" stdDeviation="5" result="dropBlur" />
        <feFlood floodColor="#4a2c2a" floodOpacity="0.28" />
        <feComposite in2="dropBlur" operator="in" result="shadow" />
        <feFlood floodColor="#ffffff" />
        <feComposite in2="grown" operator="in" result="halo" />
        <feMerge>
          <feMergeNode in="shadow" />
          <feMergeNode in="halo" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  )
}

