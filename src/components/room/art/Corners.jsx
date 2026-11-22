import { P, onWallA, onWallB, onTop, C, STROKE, THIN, FTHIN, shade } from '../iso'
import { Box, Cylinder, Shadow, Leaves } from './shapes'

// The five clickable corners. Each is drawn in the room's shared space, so a
// corner can later be swapped for a same-size PNG layer without positioning.

const legs = (u, v, du, dv, h, color) => (
  <>
    <Box u={u + du - 0.2} v={v + dv - 0.2} du={0.14} dv={0.14} dz={h} color={color} thin />
    <Box u={u + 0.06} v={v + dv - 0.2} du={0.14} dv={0.14} dz={h} color={color} thin />
    <Box u={u + du - 0.2} v={v + 0.06} du={0.14} dv={0.14} dz={h} color={color} thin />
    <Box u={u + 0.06} v={v + 0.06} du={0.14} dv={0.14} dz={h} color={color} thin />
  </>
)

const Note = ({ x, y, delay, color }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="float-note" style={{ animationDelay: `${delay}s` }}>
      <path d="M0,0 L0,-14 L9,-17 L9,-4" fill="none" {...THIN} strokeWidth={2.5} />
      <ellipse cx={-2.5} cy={0} rx={3.6} ry={2.8} fill={color} {...THIN} />
      <ellipse cx={6.5} cy={-3} rx={3.6} ry={2.8} fill={color} {...THIN} />
    </g>
  </g>
)

// ─── Music ────────────────────────────────────────────────────────────────────

function Speaker({ u }) {
  return (
    <g>
      <Box u={u} v={9.25} du={0.55} dv={0.55} z={2.1} dz={1.05} color="#3d3a52" />
      <g transform={onWallA(u, 9.25, 3.15)}>
        <circle cx={5.5} cy={5} r={2.3} fill="#5a5672" {...FTHIN} />
        <g className="speaker-pulse" style={{ transformOrigin: '5.5px 13.5px', transformBox: 'view-box' }}>
          <circle cx={5.5} cy={13.5} r={4.2} fill="#5a5672" {...FTHIN} />
          <circle cx={5.5} cy={13.5} r={1.8} fill={C.mustard} {...FTHIN} />
        </g>
      </g>
    </g>
  )
}

function Musician() {
  const [x, y] = P(2.15, 7.55, 1.45)
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* forearms reaching for the keys, mostly hidden by the body */}
      <g className="char-tap">
        <path d="M-6,-40 L-50,-47" stroke={C.ink} strokeWidth={15} strokeLinecap="round" />
        <path d="M-6,-40 L-50,-47" stroke={C.blue} strokeWidth={10} strokeLinecap="round" />
        <circle cx={-54} cy={-48} r={5.5} fill={C.skin} {...THIN} />
        <path d="M-4,-30 L-44,-36" stroke={C.ink} strokeWidth={15} strokeLinecap="round" />
        <path d="M-4,-30 L-44,-36" stroke={C.blue} strokeWidth={10} strokeLinecap="round" />
        <circle cx={-48} cy={-37} r={5.5} fill={C.skin} {...THIN} />
      </g>
      <g className="char-breathe" style={{ transformOrigin: '50% 100%' }}>
        {/* hoodie */}
        <path d="M-24,2 C-30,-26 -20,-50 0,-52 C20,-52 28,-30 24,2 Z" fill={C.blue} {...STROKE} />
        <path d="M-6,-50 C2,-60 22,-56 20,-40 C14,-34 4,-38 -2,-44 Z" fill={shade(C.blue, -0.12)} {...STROKE} />
        <path d="M6,-20 L6,-6" stroke={C.white} strokeWidth={3} strokeLinecap="round" />
        <text x={-4} y={-14} fontSize={11} fontFamily="Fredoka, sans-serif" fontWeight={700} fill={C.white}>♪</text>
      </g>
      <g className="char-bob" style={{ transformOrigin: '50% 100%' }}>
        <circle cx={-4} cy={-76} r={24} fill={C.skin} {...STROKE} />
        <path
          d="M-28,-80 C-30,-104 18,-108 22,-80 C24,-62 12,-52 -2,-52 C-6,-60 -12,-62 -14,-70 C-20,-72 -26,-74 -28,-80 Z"
          fill={C.hair}
          {...STROKE}
        />
        <path d="M-6,-100 C-2,-110 6,-110 4,-102" fill="none" {...STROKE} stroke={C.hair} strokeWidth={4} />
        <ellipse cx={-17} cy={-64} rx={4} ry={2.4} fill={C.berry} opacity={0.5} />
        <g className="char-blink" style={{ transformOrigin: '50% 50%' }}>
          <ellipse cx={-22} cy={-72} rx={1.8} ry={2.6} fill={C.ink} />
        </g>
        {/* headphones */}
        <path d="M-25,-86 C-22,-110 16,-112 14,-80" fill="none" stroke={C.ink} strokeWidth={8} strokeLinecap="round" />
        <path d="M-25,-86 C-22,-110 16,-112 14,-80" fill="none" stroke={C.berry} strokeWidth={4} strokeLinecap="round" />
        <ellipse cx={13} cy={-74} rx={8} ry={11} fill={C.berry} {...STROKE} />
        <ellipse cx={14} cy={-74} rx={3.5} ry={5.5} fill={shade(C.berry, -0.2)} />
      </g>
    </g>
  )
}

export function MusicCorner() {
  const clamp = P(3.45, 9.7, 2.1)
  const elbow = P(3.45, 9.7, 4.6)
  return (
    <g>
      {/* sound-wave poster */}
      <Box u={1.15} v={9.86} du={1.6} dv={0.14} z={5.5} dz={1.9} color={C.night} thin />
      <g transform={onWallA(1.15, 9.86, 7.4)}>
        <path
          d="M3,19 L7,19 L9,12 L12,26 L15,8 L18,30 L21,14 L24,22 L27,17 L29,19"
          fill="none"
          stroke={C.mustard}
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <circle cx={26} cy={6} r={2.5} fill={C.berry} />
      </g>
      {/* record shelf */}
      <Box u={0.55} v={9.5} du={3.1} dv={0.5} z={4.55} dz={0.2} color={C.wood} />
      {[
        [0.75, C.berry], [0.92, C.mustard], [1.09, C.blue], [1.26, C.sage], [1.43, C.terracotta],
      ].map(([u, c]) => (
        <Box key={u} u={u} v={9.58} du={0.15} dv={0.4} z={4.75} dz={1.0} color={c} thin />
      ))}
      <Box u={1.62} v={9.58} du={0.15} dv={0.4} z={4.75} dz={0.82} color={C.lavender} thin />
      <Cylinder u={3.2} v={9.75} z={4.75} r={0.16} h={0.32} color={C.white} />
      <Leaves x={P(3.2, 9.75, 5.07)[0]} y={P(3.2, 9.75, 5.07)[1]} scale={0.34} delay={-3} />

      {/* desk */}
      <Shadow u={2.1} v={9.1} rx={120} ry={30} />
      {legs(0.5, 8.35, 3.25, 1.6, 1.85, C.woodDark)}
      <Box u={0.5} v={8.35} du={3.25} dv={1.6} z={1.85} dz={0.25} color={C.wood} />

      <Speaker u={0.62} />
      <Speaker u={3.02} />

      {/* laptop with a DAW open */}
      <Box u={1.35} v={8.75} du={1.4} dv={0.72} z={2.1} dz={0.08} color="#d5d9e2" />
      <Box u={1.35} v={9.45} du={1.4} dv={0.08} z={2.18} dz={1.05} color="#d5d9e2" />
      <g transform={onWallA(1.42, 9.45, 3.17)}>
        <clipPath id="room-daw-clip">
          <rect x={0} y={0} width={25} height={19} />
        </clipPath>
        <g clipPath="url(#room-daw-clip)">
          <rect x={0} y={0} width={25} height={19} fill={C.screen} />
          <rect x={0} y={0} width={25} height={2.4} fill="#46426a" />
          {[
            [3, [[1, 7, C.berry], [10, 6, C.berry], [18, 6, C.berry]]],
            [7.2, [[3, 9, C.mustard], [14, 9, C.mustard]]],
            [11.4, [[1, 4, C.sage], [6, 4, C.sage], [11, 4, C.sage], [16, 4, C.sage], [21, 3, C.sage]]],
            [15.6, [[5, 15, C.blue]]],
          ].map(([y, clips]) =>
            clips.map(([x, w, c]) => <rect key={`${y}-${x}`} x={x} y={y} width={w} height={2.8} rx={0.8} fill={c} />)
          )}
          <g className="playhead">
            <rect x={0} y={2.4} width={0.7} height={17} fill="#fff" opacity={0.9} />
          </g>
        </g>
        <rect x={0} y={0} width={25} height={19} fill="none" {...FTHIN} />
      </g>
      <ellipse cx={P(2.05, 9.4, 2.7)[0]} cy={P(2.05, 9.4, 2.7)[1]} rx={60} ry={34} fill="url(#room-screen-glow)" className="idle-glow-soft" />

      {/* MIDI keyboard */}
      <Box u={1.15} v={8.42} du={1.8} dv={0.34} z={2.1} dz={0.12} color={C.white}>
        <g transform={onTop(1.15, 8.42, 2.22)}>
          {[3, 7, 13, 17, 21, 27, 31].map((x) => (
            <rect key={x} x={x} y={2.6} width={2} height={4} fill={C.ink} />
          ))}
          {[...Array(9)].map((_, i) => (
            <line key={i} x1={i * 4} y1={0} x2={i * 4} y2={6.8} stroke={C.ink} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      </Box>

      {/* stool + the musician */}
      <Shadow u={2.15} v={7.55} rx={34} ry={12} />
      <Box u={2.1} v={7.5} du={0.12} dv={0.12} dz={1.2} color={C.ink} thin />
      <Cylinder u={2.16} v={7.56} z={1.2} r={0.42} h={0.22} color={C.terracotta} />
      <Musician />

      {/* boom arm + mic + pop filter */}
      <path
        d={`M${clamp[0]},${clamp[1]} L${elbow[0]},${elbow[1]} L${elbow[0] + 10},${elbow[1] + 30}`}
        fill="none"
        stroke={C.ink}
        strokeWidth={5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <g transform={`translate(${elbow[0] + 12} ${elbow[1] + 34}) rotate(28)`}>
        <rect x={-6} y={-2} width={12} height={24} rx={6} fill="#5a5672" {...STROKE} />
        <path d="M-6,8 h12 M-6,13 h12" stroke={C.inkSoft} strokeWidth={1.5} />
      </g>
      <g transform={`translate(${elbow[0] + 32} ${elbow[1] + 58})`}>
        <g className="idle-wobble">
          <circle r={11} fill={C.ink} fillOpacity={0.25} {...THIN} />
        </g>
      </g>

      <Note x={P(0.9, 9.5, 3.4)[0]} y={P(0.9, 9.5, 3.4)[1]} delay={0} color={C.mustard} />
      <Note x={P(3.3, 9.5, 3.4)[0]} y={P(3.3, 9.5, 3.4)[1]} delay={-2.2} color={C.berry} />
    </g>
  )
}

// ─── Product ──────────────────────────────────────────────────────────────────

function Sticky({ x, y, color, delay = 0, rot = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <g className="flutter" style={{ animationDelay: `${delay}s`, transformOrigin: '50% 0%' }}>
        <rect x={0} y={0} width={10} height={9} fill={color} {...FTHIN} />
        <line x1={2} y1={4} x2={8} y2={4} stroke={C.inkSoft} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <line x1={2} y1={6.4} x2={6} y2={6.4} stroke={C.inkSoft} strokeWidth={1} vectorEffect="non-scaling-stroke" />
      </g>
    </g>
  )
}

function Kulhad({ u, v, z }) {
  const [x, y] = P(u, v, z)
  return (
    <g>
      <path d={`M${x - 9},${y - 18} L${x - 7},${y} Q${x},${y + 4} ${x + 7},${y} L${x + 9},${y - 18} Z`} fill={C.terracotta} {...THIN} />
      <ellipse cx={x} cy={y - 18} rx={9} ry={4} fill="#b8743e" {...THIN} />
      <ellipse cx={x} cy={y - 18} rx={6.5} ry={2.6} fill="#e3b07a" />
      {[-4, 3].map((dx, i) => (
        <path
          key={dx}
          d={`M${x + dx},${y - 24} c-5,-6 5,-10 0,-17 c-4,-5 3,-9 1,-13`}
          fill="none"
          stroke="#fff"
          strokeWidth={2.5}
          strokeLinecap="round"
          className="steam"
          style={{ animationDelay: `${-i * 1.4}s` }}
        />
      ))}
    </g>
  )
}

export function ProductCorner() {
  return (
    <g>
      {/* roadmap whiteboard */}
      <Box u={9.8} v={3.55} du={0.2} dv={3.25} z={4.1} dz={3.1} color={C.mustard} />
      <g transform={onWallB(9.8, 6.7, 7.1)}>
        <rect x={0} y={0} width={61} height={58} fill={C.white} {...FTHIN} />
        <g fontFamily="Fredoka, sans-serif" fontWeight={600} fontSize={5} fill={C.inkSoft}>
          <text x={4} y={8}>NOW</text>
          <text x={23} y={8}>NEXT</text>
          <text x={44} y={8}>LATER</text>
        </g>
        <line x1={20} y1={4} x2={20} y2={40} stroke={C.stripe} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <line x1={41} y1={4} x2={41} y2={40} stroke={C.stripe} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <Sticky x={4} y={12} color={C.mustard} delay={0} rot={-4} />
        <Sticky x={6} y={25} color={C.sage} delay={-1.1} rot={3} />
        <Sticky x={24} y={12} color={C.blue} delay={-2.3} rot={2} />
        <Sticky x={26} y={25} color={C.mustard} delay={-0.6} rot={-3} />
        <Sticky x={45} y={14} color={C.lavender} delay={-1.7} rot={4} />
        {/* the question behind every roadmap */}
        <g transform="translate(40 32) rotate(-6)">
          <g className="flutter" style={{ animationDelay: '-0.9s', transformOrigin: '50% 0%' }}>
            <rect x={0} y={0} width={17} height={15} fill={C.berry} {...FTHIN} />
            <text x={2.2} y={10} fontFamily="Fredoka, sans-serif" fontWeight={700} fontSize={6} fill={C.white}>
              WHY?
            </text>
          </g>
        </g>
        {/* a little funnel doodle + arrow */}
        <path d="M5,44 L19,44 L15,50 L15,55 L9,55 L9,50 Z" fill="none" stroke={C.blueDark} strokeWidth={1.6} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path d="M22,49 C28,45 32,52 37,47 M34,46 L37,47 L36,50" fill="none" stroke={C.terracotta} strokeWidth={1.6} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </g>
      <Box u={9.55} v={3.6} du={0.45} dv={3.1} z={3.9} dz={0.12} color={C.white} thin />

      {/* desk */}
      <Shadow u={9.1} v={5.1} rx={110} ry={36} />
      {legs(8.3, 3.3, 1.7, 3.7, 1.85, C.terracotta)}
      <Box u={8.3} v={3.3} du={1.7} dv={3.7} z={1.85} dz={0.25} color={shade(C.wood, 0.32)} />

      {/* monitor with a wireframe */}
      <Box u={9.48} v={5.0} du={0.25} dv={0.3} z={2.1} dz={0.5} color={C.white} thin />
      <Box u={9.32} v={3.95} du={0.18} dv={2.35} z={2.55} dz={1.5} color={C.white} />
      <g transform={onWallB(9.32, 6.2, 3.95)}>
        <rect x={0} y={0} width={43} height={26} fill="#eaf3ff" {...FTHIN} />
        <rect x={0} y={0} width={43} height={4} fill={C.blue} />
        <rect x={3} y={7} width={17} height={10} rx={1.5} fill="#fff" stroke={C.blueDark} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
        <rect x={23} y={7} width={17} height={4} rx={1} fill={C.mustard} />
        <rect x={23} y={13} width={12} height={2} rx={1} fill="#bccde4" />
        <rect x={23} y={17} width={14} height={2} rx={1} fill="#bccde4" />
        <rect x={3} y={20} width={10} height={4} rx={2} fill={C.berry} />
        <g className="caret">
          <rect x={30} y={21} width={0.9} height={3.5} fill={C.ink} />
        </g>
      </g>
      <ellipse cx={P(9.3, 5.1, 3.3)[0]} cy={P(9.3, 5.1, 3.3)[1]} rx={60} ry={40} fill="url(#room-screen-glow)" className="idle-glow-soft" />

      {/* keyboard, notebook, chai */}
      <Box u={8.72} v={4.55} du={0.38} dv={1.45} z={2.1} dz={0.07} color={C.white} thin />
      <Box u={8.62} v={6.15} du={0.62} dv={0.55} z={2.1} dz={0.08} color={C.berry} thin />
      <Box u={8.72} v={6.2} du={0.42} dv={0.45} z={2.18} dz={0.03} color={C.paper} thin />
      <Kulhad u={8.8} v={3.75} z={2.1} />

      {/* chair, turned to the desk */}
      <Shadow u={7.6} v={5.0} rx={36} ry={13} />
      <Box u={7.55} v={4.95} du={0.12} dv={0.12} dz={1.05} color={C.ink} thin />
      <Box u={7.15} v={4.55} du={0.9} dv={0.9} z={1.05} dz={0.25} color={C.terracotta} />
      <Box u={7.1} v={4.55} du={0.2} dv={0.9} z={1.3} dz={1.3} color={C.terracotta} />
    </g>
  )
}

// ─── Technology ───────────────────────────────────────────────────────────────

const CODE = [
  [0, 10, C.berry], [3, 14, C.blue], [3, 8, C.mustard], [6, 12, C.sage], [6, 6, C.white],
  [3, 10, C.blue], [0, 5, C.berry], [0, 13, C.lavender], [3, 9, C.mustard], [6, 15, C.sage],
]

export function TechCorner() {
  return (
    <g>
      {/* pegboard */}
      <Box u={9.85} v={0.35} du={0.15} dv={2.5} z={3.7} dz={2.8} color={C.peach} />
      <g transform={onWallB(9.85, 2.85, 6.5)}>
        {[...Array(5)].map((_, r) =>
          [...Array(9)].map((_, c) => <circle key={`${r}${c}`} cx={4 + c * 5} cy={5 + r * 11} r={0.8} fill={shade(C.peach, -0.3)} />)
        )}
        {/* coiled cable */}
        <g className="idle-sway-small" style={{ transformOrigin: '50% 0%' }}>
          <path d="M9,5 C2,14 16,18 9,26 C3,32 14,36 10,42" fill="none" stroke={C.blueDark} strokeWidth={2.4} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </g>
        <rect x={20} y={8} width={14} height={9} rx={2} fill={C.screen} {...FTHIN} />
        <text x={22.5} y={14.6} fontFamily="monospace" fontWeight={700} fontSize={5} fill={C.sage}>{'</>'}</text>
        <rect x={20} y={24} width={18} height={12} fill={C.paper} {...FTHIN} transform="rotate(-4 29 30)" />
        <text x={21.5} y={31.5} fontFamily="Fredoka, sans-serif" fontSize={3.6} fill={C.inkSoft} transform="rotate(-4 29 30)">hello, world</text>
        <circle cx={41} cy={44} r={3.6} fill={C.mustard} {...FTHIN} />
        <path d="M39.5,44 l1,1 2,-2.2" fill="none" stroke={C.ink} strokeWidth={1} vectorEffect="non-scaling-stroke" />
      </g>

      {/* bench */}
      <Shadow u={9.1} v={1.6} rx={90} ry={30} />
      {legs(8.35, 0.3, 1.65, 2.6, 1.85, C.blueDark)}
      <Box u={8.35} v={0.3} du={1.65} dv={2.6} z={1.85} dz={0.25} color={C.blue} />

      {/* vertical monitor, code scrolling */}
      <Box u={9.55} v={1.6} du={0.2} dv={0.25} z={2.1} dz={0.45} color={C.ink} thin />
      <Box u={9.4} v={0.95} du={0.16} dv={1.55} z={2.5} dz={1.6} color="#3d3a52" />
      <g transform={onWallB(9.4, 2.42, 4.02)}>
        <clipPath id="room-code-clip">
          <rect x={0} y={0} width={28} height={29} />
        </clipPath>
        <g clipPath="url(#room-code-clip)">
          <rect x={0} y={0} width={28} height={29} fill={C.screen} />
          <g className="code-scroll">
            {[0, 1].map((rep) =>
              CODE.map(([indent, w, c], i) => (
                <rect key={`${rep}-${i}`} x={2 + indent} y={2 + rep * 30 + i * 3} width={w} height={1.5} rx={0.7} fill={c} opacity={0.9} />
              ))
            )}
          </g>
        </g>
        <rect x={0} y={0} width={28} height={29} fill="none" {...FTHIN} />
      </g>
      <ellipse cx={P(9.3, 1.7, 3.3)[0]} cy={P(9.3, 1.7, 3.3)[1]} rx={46} ry={36} fill="url(#room-screen-glow)" className="idle-glow-soft" />

      {/* mechanical keyboard with candy keycaps */}
      <Box u={8.68} v={0.85} du={0.48} dv={1.35} z={2.1} dz={0.12} color={C.white} thin>
        <g transform={onTop(8.68, 0.85, 2.22)}>
          {[...Array(3)].map((_, r) =>
            [...Array(8)].map((_, c) => (
              <rect
                key={`${r}${c}`}
                x={1 + r * 2.8}
                y={1 + c * 3.2}
                width={2.2}
                height={2.6}
                rx={0.5}
                fill={(r + c) % 5 === 0 ? C.berry : (r * c) % 7 === 3 ? C.mustard : '#e8e2f2'}
              />
            ))
          )}
        </g>
      </Box>

      {/* a tiny circuit board, LED blinking */}
      <Box u={8.55} v={2.35} du={0.55} dv={0.42} z={2.1} dz={0.06} color={C.green} thin>
        <g transform={onTop(8.55, 2.35, 2.16)}>
          <rect x={3} y={2} width={4} height={3} fill={C.ink} />
          <path d="M1,7 h4 v-2 M8,2 h2" stroke={C.mustard} strokeWidth={0.8} fill="none" vectorEffect="non-scaling-stroke" />
          <circle cx={9} cy={6.5} r={1.2} fill="#ff5d5d" className="led" />
        </g>
      </Box>

      {/* phone on a stand, glyph lights breathing */}
      <Box u={9.05} v={0.42} du={0.25} dv={0.42} z={2.1} dz={0.12} color={C.ink} thin />
      <Box u={9.08} v={0.45} du={0.08} dv={0.36} z={2.22} dz={0.72} color="#e8ecf2" thin />
      <g transform={onWallB(9.08, 0.81, 2.94)}>
        <g className="glyph">
          <circle cx={3.6} cy={4} r={1.6} fill="none" stroke="#fff" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
          <line x1={3.6} y1={8} x2={3.6} y2={11} stroke="#fff" strokeWidth={1.2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </g>
      </g>

      {/* cactus */}
      <Cylinder u={9.6} v={2.65} z={2.1} r={0.13} h={0.25} color={C.terracotta} />
      <path
        d={`M${P(9.6, 2.65, 2.35)[0]},${P(9.6, 2.65, 2.35)[1]} v-22 a5,5 0 0 1 10,0 v22 M${P(9.6, 2.65, 2.35)[0] + 10},${P(9.6, 2.65, 2.35)[1] - 12} h5 v-6`}
        fill={C.sageDark}
        {...THIN}
      />

      {/* stool */}
      <Shadow u={7.6} v={1.6} rx={30} ry={11} />
      <Box u={7.55} v={1.55} du={0.1} dv={0.1} dz={1.4} color={C.ink} thin />
      <Cylinder u={7.6} v={1.6} z={1.4} r={0.36} h={0.2} color={C.mustard} />
    </g>
  )
}

// ─── Reading ──────────────────────────────────────────────────────────────────

function BookStack({ u, v, z = 0, books }) {
  let h = z
  return (
    <g>
      {books.map(([c, dz, off], i) => {
        const el = <Box key={i} u={u + off} v={v} z={h} du={0.62} dv={0.42} dz={dz} color={c} thin />
        h += dz
        return el
      })}
    </g>
  )
}

export function ReadingCorner() {
  const [bx, by] = P(1.05, 4.0, 2.0)
  return (
    <g>
      {/* floor lamp, behind the armchair's shoulder */}
      <Shadow u={3.45} v={6.2} rx={22} ry={8} />
      <Cylinder u={3.45} v={6.2} r={0.25} h={0.08} color={C.ink} />
      <line {...line(P(3.45, 6.2, 0.1), P(3.45, 6.2, 4.1))} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
      <path
        d={`M${P(3.45, 6.2, 4.9)[0] - 16},${P(3.45, 6.2, 4.9)[1]} L${P(3.45, 6.2, 4.9)[0] + 16},${P(3.45, 6.2, 4.9)[1]} L${P(3.45, 6.2, 3.9)[0] + 28},${P(3.45, 6.2, 3.9)[1]} L${P(3.45, 6.2, 3.9)[0] - 28},${P(3.45, 6.2, 3.9)[1]} Z`}
        fill={C.mustard}
        {...STROKE}
      />

      {/* armchair */}
      <Shadow u={1.9} v={4.9} rx={80} ry={28} />
      <Box u={0.9} v={5.5} du={2.0} dv={0.5} z={0.3} dz={2.7} color={C.terracotta} />
      <Box u={2.5} v={3.8} du={0.42} dv={2.2} z={0.3} dz={1.75} color={C.terracotta} />
      <Box u={1.3} v={3.8} du={1.2} dv={1.7} z={0.3} dz={0.95} color={C.terracotta} />
      <Box u={1.32} v={3.9} du={1.16} dv={1.55} z={1.25} dz={0.28} color={C.peach} />
      <Box u={1.45} v={5.05} du={0.9} dv={0.4} z={1.5} dz={0.9} color={C.mustard} />
      <Box u={0.9} v={3.8} du={0.42} dv={2.2} z={0.3} dz={1.75} color={C.terracotta} />
      {[[0.95, 3.85], [2.75, 3.85]].map(([u, v]) => (
        <Box key={u} u={u} v={v} du={0.14} dv={0.14} dz={0.3} color={C.woodDark} thin />
      ))}

      {/* knitted blanket over the arm, its edge swaying */}
      <g transform={`translate(${bx} ${by})`}>
        <g className="idle-blanket" style={{ transformOrigin: '50% 0%' }}>
          <path d="M-14,-6 C10,-14 30,-8 38,-2 L36,40 C26,46 6,44 -12,36 Z" fill={C.sage} {...STROKE} />
          {[6, 16, 26].map((y) => (
            <path key={y} d={`M-12,${y} C6,${y - 4} 24,${y} 37,${y + 4}`} fill="none" stroke={C.white} strokeWidth={2.5} strokeDasharray="3 4" strokeLinecap="round" />
          ))}
          {[-8, -1, 6, 13, 20, 27, 33].map((x) => (
            <line key={x} x1={x} y1={39 + x * 0.12} x2={x} y2={46 + x * 0.12} stroke={C.sageDark} strokeWidth={2.5} strokeLinecap="round" />
          ))}
        </g>
      </g>

      {/* side table with an open book */}
      <Shadow u={3.3} v={4.8} rx={30} ry={10} />
      <Box u={3.26} v={4.76} du={0.1} dv={0.1} dz={1.3} color={C.woodDark} thin />
      <Cylinder u={3.3} v={4.8} z={1.3} r={0.5} h={0.12} color={C.wood} />
      <BookStack u={3.05} v={4.9} z={1.42} books={[[C.blue, 0.16, 0], [C.berry, 0.14, 0.04]]} />
      <OpenBook u={3.3} v={4.55} z={1.42} />

      {/* books on the floor */}
      <BookStack u={2.95} v={2.95} books={[[C.sage, 0.2, 0], [C.mustard, 0.16, 0.05], [C.lavender, 0.18, -0.03], [C.terracotta, 0.15, 0.04]]} />
    </g>
  )
}

const line = (a, b) => ({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] })

function OpenBook({ u, v, z }) {
  const [x, y] = P(u, v, z)
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-20,-2 L0,4 L20,-6 L0,-12 Z" fill={C.paper} {...THIN} />
      <line x1={0} y1={4} x2={0} y2={-12} stroke={C.ink} strokeWidth={1.5} />
      <path d="M-14,-2 L-4,1 M-14,-5 L-4,-2 M5,-4 L14,-7" stroke={C.stripe} strokeWidth={1.5} />
      {/* the page that keeps lifting */}
      <g className="page-flip" style={{ transformOrigin: '0px 0px', transformBox: 'view-box' }}>
        <path d="M0,4 L18,-5 L18,-7 L0,-12 Z" fill={C.white} {...THIN} />
      </g>
    </g>
  )
}

// ─── Photos ───────────────────────────────────────────────────────────────────

export const SCENES = [
  // sunset
  (
    <g key="s">
      <rect width={12} height={10} fill="#f6b98f" />
      <rect y={5} width={12} height={5} fill="#d96c8a" />
      <circle cx={6} cy={5.5} r={2.4} fill="#ffe08a" />
    </g>
  ),
  // mountains
  (
    <g key="m">
      <rect width={12} height={10} fill="#bfe0f5" />
      <path d="M0,10 L4,3 L7,8 L9,5 L12,10 Z" fill="#6f9a63" />
      <path d="M4,3 L5,4.6 L3.2,4.4 Z" fill="#fff" />
    </g>
  ),
  // sea
  (
    <g key="w">
      <rect width={12} height={10} fill="#e9f4ff" />
      <rect y={5} width={12} height={5} fill="#4f7aa3" />
      <path d="M1,7 q1,-1 2,0 t2,0 M6,8.5 q1,-1 2,0 t2,0" stroke="#fff" strokeWidth={0.6} fill="none" />
    </g>
  ),
  // city at night
  (
    <g key="c">
      <rect width={12} height={10} fill="#2b3a67" />
      <path d="M0,10 V6 H2 V4 H4 V7 H6 V3 H8 V6 H10 V5 H12 V10 Z" fill="#46426a" />
      <rect x={6.6} y={4} width={0.8} height={0.8} fill="#ffe08a" />
      <rect x={2.6} y={5} width={0.8} height={0.8} fill="#ffe08a" />
    </g>
  ),
  // flower
  (
    <g key="f">
      <rect width={12} height={10} fill="#fdeccf" />
      <line x1={6} y1={10} x2={6} y2={5} stroke="#6f9a63" strokeWidth={0.8} />
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx={6} cy={2.8} rx={1.1} ry={1.8} fill="#d96c8a" transform={`rotate(${r} 6 4.4)`} />
      ))}
      <circle cx={6} cy={4.4} r={1} fill="#f2c14e" />
    </g>
  ),
]

const POLAROIDS = [
  [5, 14, -6, C.berry],
  [22, 11, 4, C.mustard],
  [36, 16, -3, C.blue],
  [10, 37, 5, C.sage],
  [29, 38, -5, C.terracotta],
]

export function PhotoCorner() {
  return (
    <g>
      <Box u={4.0} v={9.8} du={2.45} dv={0.2} z={3.45} dz={3.3} color={C.woodDark} />
      <g transform={onWallA(4.0, 9.8, 6.75)}>
        <rect x={2} y={2} width={45} height={62} fill={C.cork} {...FTHIN} />
        {[[8, 30], [40, 8], [20, 58], [44, 52], [14, 6]].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r={0.8} fill={shade(C.cork, -0.25)} />
        ))}
        {POLAROIDS.map(([x, y, rot, pin], i) => (
          <g key={i} transform={`translate(${x + 7} ${y})`}>
            <g className={i === 2 ? 'swing' : undefined} style={{ transformOrigin: '0px 0px', transformBox: 'view-box' }}>
              <g transform={`rotate(${rot})`}>
                <rect x={-7} y={0} width={14} height={17} fill={C.white} {...FTHIN} />
                <g transform="translate(-6 1)">{SCENES[i]}</g>
              </g>
            </g>
            <circle cx={0} cy={0.5} r={1.4} fill={pin} {...FTHIN} />
          </g>
        ))}
        {/* string lights */}
        <path d="M0,4 Q12,12 24,6 T49,5" fill="none" stroke={C.ink} strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
        {[[4, 6.3], [10, 8.6], [16, 8.9], [22, 7], [28, 5], [34, 4.6], [40, 5.4], [46, 5.2]].map(([x, y], i) => (
          <circle
            key={x}
            cx={x}
            cy={y + 1.6}
            r={1.5}
            fill={[C.mustard, C.berry, C.sage, C.blue][i % 4]}
            className="bulb"
            style={{ animationDelay: `${i * 0.35}s` }}
            {...FTHIN}
          />
        ))}
      </g>
    </g>
  )
}

