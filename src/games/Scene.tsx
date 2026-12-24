import { useText } from '../locale'
import { useId } from 'react'
import { games } from './catalog'
import { gateHeight, gemColors, gemHeight, nameOf, used, type Run, type World } from './engine'

const skies = {
  deep: ['#180f34', '#8557c2', '#ec9ca4'],
  forge: ['#200e25', '#982f33', '#ff9949'],
  flight: ['#113571', '#508cdf', '#ffc69f'],
  echo: ['#261830', '#73443b', '#ef9e4a'],
  stars: ['#080d2c', '#363781', '#a26faa'],
  pulse: ['#190f46', '#7f348e', '#ff797c'],
  siege: ['#210e20', '#842439', '#fb704a'],
  reef: ['#117a9a', '#103a66', '#06152c'],
  gems: ['#141538', '#3a427b', '#257ba0'],
  signal: ['#091f2b', '#18564e', '#85a55c'],
}
const points = (n: number) => Array.from({ length: n }, (_, i) => i)
const polar = (i: number, n: number, rx: number, ry = rx) => [
  320 + rx * Math.sin((i * 2 * Math.PI) / n),
  145 - ry * Math.cos((i * 2 * Math.PI) / n),
]
function citadel() {
  return (
    <g>
      <path
        fill="#261936"
        d="M63 265 221 221 242 187 308 154 363 167 407 155 434 200 579 250 530 300H90Z"
      />
      {[
        [217, 137, 29],
        [265, 92, 33],
        [366, 86, 38],
        [405, 134, 23],
        [309, 53, 52],
        [274, 129, 31],
        [352, 124, 38],
        [230, 172, 59],
      ].map(([x, y, size], i) => (
        <g key={i} transform={`translate(${x} ${y})`} fill="#160f2a">
          <path d={`M0 0h${size}V${215 - y}H0Z`} />
          <path fill="#362044" d={`M0 0h${size * 0.34}V${215 - y}H0Z`} />
          <path d={`M-5 2L${size * 0.5} ${-size * 1.28} ${size + 5} 2Z`} />
          {points(3).map((j) => (
            <rect
              key={j}
              fill="#ffbc81"
              x={size * 0.45}
              y={9 + j * 16}
              width="3"
              height="8"
              opacity={j === i % 3 ? 0.22 : 1}
            />
          ))}
        </g>
      ))}
      <path d="M282 215V121h16v9h14v-9h16v9h15v-9h15v94" fill="#21152f" />
      <path d="M302 209v-28Q302 165 320 154Q338 165 338 181v28" fill="#ffc588" />
      <path d="M305 200h30l85 100H211Z" fill="#cc7897" />
      {points(8).map((i) => (
        <rect
          key={i}
          x={304 - i * 8}
          width={31 + i * 16}
          y={201 + i * 10}
          height={2 + i * 0.52}
          fill="#5b3569"
        />
      ))}
      <path
        d="M0 188 103 209 189 248 313 280 363 300H0ZM640 159 530 230 400 265 300 300H640Z"
        fill="#100d20"
      />
      <g transform="translate(186 244)">
        <path d="M4 -31Q-8 -23 -12 -3L-42 14 -20 13 -30 26 12 16 16 -5Z" fill="#f15f64" />
        <path d="M-6 -29q1 -20 13 -19 12 4 8 19l-7 6 11 26 -6 23h-6L4 8 -4 24h-7l5-27Z" fill="#100e20" />
        <path d="M10-9 45-38 18-6Z" fill="#ffebbe" />
      </g>
    </g>
  )
}
function monster(siege: boolean, health: number, enemy = '', phase = 0) {
  const keeper = enemy === 'The keeper'
  return (
    <g transform="translate(320 151)">
      <g className="arc-float">
        {enemy.endsWith('Watcher') ? (
          <g>
            <circle r="86" fill="#211835" stroke="#ac73da" strokeWidth="5" strokeDasharray="5 12" />
            <path
              d="M-141 0Q0 -137 141 0Q0 137 -141 0Z"
              fill="#211835"
              stroke="#efbf85"
              strokeWidth="6"
            />
            <circle r="41" fill="#c88fff" className="arc-glow" />
            <path d="M0 -38Q-31 0 0 38Q31 0 0 -38Z" fill="#180b2a" />
            <circle cx="14" cy="-18" r="7" fill="#fff" />
          </g>
        ) : enemy.endsWith('Mimic') ? (
          <g>
            <path d="M-111 -31V70H111V-31Z" fill="#341526" />
            <path
              d="M-117 16H117V73H-117ZM-117 -33Q-117 -92 -69 -92H69Q117 -92 117 -33Z"
              fill="#682e3a"
              stroke="#ffbf6b"
              strokeWidth="9"
            />
            {points(8).map((i) => (
              <path
                key={i}
                transform={`translate(${-105 + i * 26} 0)`}
                d="M0 -27 13 5 25 -27M3 11 15 -7 25 11"
                fill="#fff0c9"
              />
            ))}
            <path
              d="M-65 -73L-20 -52 -56 -53ZM65 -73L20 -52 56 -53Z"
              fill="#ff616c"
              className="arc-glow"
            />
            <rect x="-18" y="22" width="36" height="25" rx="3" fill="#ffbf6b" />
            <circle cy="33" r="6" fill="#421742" />
          </g>
        ) : enemy.endsWith('Wraith') ? (
          <g>
            <path
              d="M-121 71 Q-83 28 -71 -33 Q-56 -111 5 -98Q68 -96 77 -24Q79 16 126 75L62 55 39 86 1 59 -38 89 -58 50Z"
              fill="#362456"
              stroke="#9365be"
              strokeWidth="5"
            />
            <path d="M-56 -17Q0 -146 56 -17L30 43H-30Z" fill="#120f2a" />
            <path
              d="M-41 -16L-10 -4 -21 3 -33 0ZM41 -16L10 -4 21 3 33 0Z"
              fill="#7effec"
              className="arc-glow"
            />
          </g>
        ) : (
          <>
            {[-1, 1].map((sign) => (
              <g key={sign} transform={`scale(${sign} 1)`}>
                <path
                  d="M53 -18Q91 -90 190 -109L146 -61 237 -93 183 -36 206 -41 170 21 173 64Q120 34 60 56Z"
                  fill="#180e24"
                  stroke="#99516b"
                  strokeWidth="3"
                />
                <path d="M73 -6 205 -76 149 2 161 37 83 22" fill={siege ? '#873547' : '#553068'} />
                <path d="M64 14 178 -49 128 -4 155 21Z" fill="#342339" />
                <path d="M42-56 87-103 77-46 53-21" fill="#fed69b" />
                <path d="M0-76 36-61 72-32 62 29 27 74 0 70" fill={siege ? '#352135' : '#271c42'} />
                <path d="M2-68 48-41 58-24 9-32Z" fill="#594059" />
                <path
                  d="M9 3 62 -18 39 9 15 13Z"
                  fill={siege ? '#ff744a' : '#c887ff'}
                  className="arc-glow"
                />
                <path d="M10 40 37 34 29 64 22 50 17 66Z" fill="#fcdfc0" />
                {siege && phase === 0 && (
                  <path d="M0 -76 13 -61 6 -14 28-27 81-31 60-51 70-26 12 2 0 32" fill="#8f7581" />
                )}
              </g>
            ))}
            {keeper && (
              <path
                d="M-43 -54 -62 -100 -18 -80 0 -113 18 -80 62 -100 43 -54Z"
                fill="#ffcd68"
                stroke="#502746"
                strokeWidth="5"
              />
            )}
            {siege && phase === 1 && (
              <path
                d="M0 -103 111 -60 94 29 0 98 -94 29 -111 -60Z"
                fill="#60c8ff44"
                stroke="#66dfff"
                strokeWidth="6"
              />
            )}
          </>
        )}
      </g>
      <rect x="-124" y="104" width="248" height="7" rx="3" fill="#140d21" />
      <rect
        x="-124"
        y="104"
        style={{ transition: 'width .25s' }}
        width={248 * health}
        height="7"
        rx="3"
        fill="#ff897c"
      />
    </g>
  )
}
function Gem({ x, y, color }: { x: number; y: number; color: number }) {
  const d = [
    'M0-16 14 0 0 16 -14 0Z',
    'M-14-13H14V13H-14Z',
    'M0-16 16 13H-16Z',
    'M-14-7 0-16 14-7 14 7 0 16 -14 7Z',
  ][color]
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="arc-drop">
        <path d={d} fill={gemColors[color]} />
        <path d="M-9 0 0-10 8 1 -1 10Z" fill="#1e204f" opacity=".34" />
        <path d="M-5-4 0-10 4-3Z" fill="white" opacity=".75" />
      </g>
    </g>
  )
}
function Board({ w, cover, cue, streak }: { w: World; cover: boolean; cue: number; streak: number }) {
  const tr = useText()

  switch (w.kind) {
    case 'deep':
      return w.phase === 'battle' ? monster(false, w.foe / w.total, w.enemy) : citadel()
    case 'siege':
      return monster(true, 1 - w.step / w.phases[w.phase].length, '', w.phase)
    case 'forge':
      return (
        <>
          {points(30).map((i) => (
            <path
              key={i}
              className="arc-spark"
              d={`M${(i * 61) % 640} ${260 - ((i * 43) % 160)}l6 -10`}
              stroke="#ffbe54"
              strokeWidth="3"
              style={{ animationDelay: -i * 0.31 + 's' }}
            />
          ))}
          <path
            d="M167 176H476L450 217H389L376 258 415 282H229L261 258 249 217 205 211Z"
            fill="#1b1828"
            stroke="#653943"
            strokeWidth="6"
          />
          <path d="M186 179H466L451 198H211Z" fill="#775261" />
          <g transform="translate(320 134) rotate(-19)">
            <path d="M-95 -20H155L209 0 155 20H-95Z" fill="#311e34" stroke="#ffdb99" strokeWidth="3" />
            {points(w.goal).map((i) => (
              <path
                key={i}
                d={`M${-94 + (i * 246) / w.goal} -18h${246 / w.goal - 2}v36h-${246 / w.goal - 2}Z`}
                fill={i < (cover ? 6 : w.sections) ? '#ffbb52' : '#674050'}
              />
            ))}
            <path d="M-95 -18H156L202 0H-95Z" fill="#fff2b7" opacity=".45" />
            <path d="M-185 0H-92" stroke="#49273b" strokeWidth="23" />
            <path d="M-185-11V11M-102-42 -88 0 -102 42" fill="none" stroke="#ffb560" strokeWidth="15" />
            <circle cx="-93" r="13" fill="#ff4d40" stroke="#ffe7a1" strokeWidth="4" />
          </g>
          {!cover &&
            points(8).map((i) => (
              <rect
                key={i}
                x={216 + i * 26}
                y={231}
                rx={4}
                width={21}
                height={13}
                fill={i >= w.heat ? '#534350' : i >= 5 ? '#ff7854' : '#ffcd68'}
              />
            ))}
        </>
      )
    case 'flight': {
      const gate = w.course[Math.min(w.course.length - 1, w.lane - 1)]
      return (
        <>
          {points(4).map((i) => (
            <path
              key={i}
              d={`M${(i * 235) % 590} ${65 + i * 50}q25-32 43-15q27-29 52 8l45 7Z`}
              fill="#edffff"
              opacity=".4"
            />
          ))}
          <g
            style={{ transform: 'translate(152px,' + w.altitude + 'px)', transition: 'transform .42s' }}
          >
            <path d="M-110 14H-15M-164 27H-36" stroke="#c8fff9" strokeWidth="4" opacity=".6" />
            <path d="M-66 -22 90 -31 -25 40 -13 3Z" fill="#ebffff" />
            <path d="M-14 2 90-31 -27 40Z" fill="#1884aa" />
            <path d="M90-31 -26 15 13 37Z" fill="#ff8849" />
          </g>
          {w.course.slice(w.lane - 1, w.lane + 2).map((g, i) => (
            <g
              key={w.lane + i}
              style={{ transform: 'translateX(' + (324 + i * 115) + 'px)', transition: 'transform .3s' }}
              opacity={i === 0 ? 1 : 0.46}
            >
              {[g.sun, g.cell].map((p, j) => (
                <g key={j} transform={`translate(0 ${gateHeight(p, j ? g.sun : g.cell)})`}>
                  <circle r="17" fill={j ? '#59e9ff' : '#ffdc52'} stroke="#fff9d5" strokeWidth="3" />
                  <path d={j ? 'M-9 0H9M0 -9V9' : 'M-6 0H6'} stroke="#4a3853" strokeWidth={4} />
                  {!cover && (
                    <text x="27" y="6">
                      {nameOf(p)}
                    </text>
                  )}
                </g>
              ))}
            </g>
          ))}
          {!cover && (
            <text x="275" y="285">
              {tr('Gate cost · −')}
              {gate.cost}
            </text>
          )}
        </>
      )
    }
    case 'echo':
      return (
        <>
          {[118, 104, 81, 64].map((r, i) => (
            <circle
              key={r}
              cx="320"
              cy="147"
              r={r}
              fill={i % 2 ? '#392033' : '#755044'}
              stroke={i % 2 ? '#f7b969' : '#362137'}
              strokeWidth="6"
            />
          ))}
          {points(24).map((i) => {
            const [x, y] = polar(i, 24, 92)
            return <circle key={i} cx={x} cy={y + 2} r={i % 3 ? 3 : 6} fill="#ffcd71" />
          })}
          <path d="M307 145a23 23 0 1 1 26 0L344 185H296Z" fill="#ffce67" className="arc-glow" />
          {points(w.size).map((i) => (
            <g key={i} transform={`translate(${320 + (i - (w.size - 1) / 2) * 46} 262)`}>
              <rect
                x="-19"
                y="-17"
                width="38"
                height="33"
                rx="9"
                fill={cue === i ? '#ffbb57' : i < w.step ? '#59efc1' : '#23192f'}
                stroke="#ffcb75"
              />
              <text textAnchor="middle" y="6">
                {i < w.step ? '✓' : i + 1}
              </text>
            </g>
          ))}
        </>
      )
    case 'stars': {
      const coords = w.nodes.map((_, i) => polar(i, w.nodes.length, 201, 111))
      return (
        <>
          {w.edges.map(([a, b], i) => (
            <line
              key={i}
              x1={coords[a][0]}
              y1={coords[a][1]}
              x2={coords[b][0]}
              y2={coords[b][1]}
              stroke={used(w, a, b) ? '#69ffd1' : '#a5b3f0'}
              strokeWidth={used(w, a, b) ? 6 : 3}
              strokeDasharray={used(w, a, b) ? '' : '7 7'}
            />
          ))}
          {coords.map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <circle
                r={26}
                fill={w.trail[w.trail.length - 1] === i ? '#60e9c1' : '#293169'}
                stroke="#c4cdff"
                strokeWidth="3"
                className="arc-glow"
              />
              <text textAnchor="middle" y="7">
                {nameOf(w.nodes[i])}
              </text>
            </g>
          ))}
        </>
      )
    }
    case 'pulse':
      return (
        <>
          {points(25).map((i) => (
            <path
              key={i}
              d={`M320 132L${i * 76 - 590} 300`}
              stroke="#e269ff"
              strokeWidth="2"
              opacity=".55"
            />
          ))}
          <path d="M0 204H640M0 264H640" stroke="#ff8bdb" strokeWidth="5" />
          {streak >= 3 && (
            <path
              className="arc-boost"
              d="M79 195 -11 180 31 203 -48 217 68 222Z"
              fill={streak >= 6 ? '#ffe68a' : '#6ffff2'}
            />
          )}
          <path d="M74 182H190L247 228H54Z" fill="#1b1241" stroke="#ff8dd1" strokeWidth="4" />
          <path d="M105 192H181L210 215H105Z" fill="#56e9ef" />
          <path d="M181 25V175" stroke="white" strokeWidth="5" className="arc-glow" />
          <g className="rail-notes">
            {w.track.map((t, i) =>
              i >= w.slot - 2 && i <= w.slot + 7 ? (
                <g key={i} transform={`translate(${181 + (i - w.slot) * 94} 105)`}>
                  <circle
                    r="29"
                    fill={t ? '#28183f' : 'none'}
                    stroke={w.history[i] === false ? '#ff594e' : t ? '#ff91e1' : '#b1a4cd'}
                    strokeWidth="4"
                    strokeDasharray={t ? '' : '4 4'}
                  />
                  <text y="7" textAnchor="middle">
                    {t ? nameOf(t) : '–'}
                  </text>
                </g>
              ) : null,
            )}
          </g>
        </>
      )
    case 'signal':
      return (
        <>
          {w.links.map((links, i) =>
            links.map((j) => {
              const [x, y] = polar(i, w.keys.length, 185, 99),
                [a, b] = polar(j, w.keys.length, 185, 99)
              return j > i ? (
                <line
                  key={i + '-' + j}
                  x1={x}
                  y1={y}
                  x2={a}
                  y2={b}
                  stroke="#72a39a"
                  strokeWidth="5"
                  strokeDasharray="9 5"
                />
              ) : null
            }),
          )}
          {w.lamps.map((on, i) => {
            const [x, y] = polar(i, w.keys.length, 185, 99)
            return (
              <g key={i} transform={`translate(${x} ${y})`}>
                <circle
                  r="40"
                  stroke="#132b37"
                  strokeWidth="7"
                  fill={on ? '#b7ff76' : '#23303a'}
                  className={on ? 'arc-glow' : ''}
                />
                <text textAnchor="middle" y="-6">
                  {i + 1}
                </text>
                <text textAnchor="middle" y="20">
                  {w.keys[i]}
                </text>
              </g>
            )
          })}
        </>
      )
    case 'reef': {
      const width = w.map[0].length,
        cell = 44,
        x = (i: number) => 320 + ((i % width) - (width - 1) / 2) * cell,
        y = (i: number) => 148 + (Math.floor(i / width) - (w.map.length - 1) / 2) * cell
      return (
        <>
          {w.map
            .join('')
            .split('')
            .map((c, i) => (
              <g key={i} transform={`translate(${x(i)} ${y(i)})`}>
                <rect
                  x="-21"
                  y="-21"
                  width="42"
                  height="42"
                  rx="7"
                  fill={c === '#' ? '#07182e' : '#2689a8'}
                  opacity={c === '#' ? 1 : 0.46}
                />
                {c === '#' && <path d="M-18 13 -8 -11 0 -4 9 -16 19 13Z" fill="#275169" />}
                {w.divers.includes(i) && (
                  <>
                    <circle r="13" fill="#ff994b" />
                    <rect x="-10" y="-6" width="20" height="9" rx="4" fill="#443646" />
                    <path d="M-5 7H5" stroke="white" strokeWidth="3" />
                  </>
                )}
                {w.bubbles.includes(i) && (
                  <circle r="12" stroke="#9cffff" strokeWidth="3" fill="#42bdf9" />
                )}
                {c === 'X' && (
                  <>
                    <path d="M-13 13 -7 -12H7L13 13Z" fill="#fff" />
                    <path d="M-11 4H11" stroke="#e53555" strokeWidth="7" />
                  </>
                )}
              </g>
            ))}
          <g
            style={{ transform: `translate(${x(w.pos)}px,${y(w.pos)}px)`, transition: 'transform .32s' }}
          >
            <rect x="-14" y="-11" width="32" height="22" rx="11" fill="#ffe15e" />
            <path d="M-10 0 -20-8V8Z" fill="#ffe15e" />
            <circle cx="6" r="6" fill="#135974" />
            <path d="M-3-8v-8h8" stroke="#ffe15e" strokeWidth="4" fill="none" />
          </g>
        </>
      )
    }
    case 'gems':
      return (
        <>
          {w.board.map((col, i) => {
            const x = 320 + (i - (w.board.length - 1) / 2) * 54
            return (
              <g key={i}>
                <rect x={x - 25} y="13" width="50" height="271" fill="#111c37" rx="9" opacity=".85" />
                {points(gemHeight).map((j) => (
                  <circle key={j} cx={x} cy={220 - j * 37} r="3" fill="#647eaf" />
                ))}
                {col.map((color, j) => (
                  <Gem key={j} x={x} y={220 - j * 37} color={color} />
                ))}
                <text x={x} y="266" textAnchor="middle">
                  {nameOf(w.keys[i])}
                </text>
              </g>
            )
          })}
          <text x="562" y="67" textAnchor="middle">
            {tr('Next')}
          </text>
          {w.queue.slice(0, 3).map((color, i) => (
            <Gem key={i} x={562} y={104 + i * 45} color={color} />
          ))}
        </>
      )
  }
}
export function Scene({ run, cover = false, cue = -1 }: { run: Run; cover?: boolean; cue?: number }) {
  const uid = useId().replace(/:/g, '')
  const colors = skies[run.id]
  const city = run.id === 'pulse' || run.id === 'signal'
  return (
    <svg
      className={'arc-scene arc-' + run.id}
      viewBox="0 0 640 300"
      preserveAspectRatio={cover ? 'xMidYMid slice' : 'xMidYMid meet'}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={uid} x2="0%" y2="100%">
          {colors.map((color, i) => (
            <stop key={i} offset={i * 0.5} stopColor={color} />
          ))}
        </linearGradient>
      </defs>
      <rect width="640" height="300" fill={`url(#${uid})`} />
      {points(74).map((i) => (
        <circle
          key={i}
          cx={(i * 233) % 641}
          cy={(i * i * 37) % 251}
          r={i % 8 === 0 ? 1.8 : 0.9}
          fill="#e0faff"
          opacity={0.2 + (i % 5) * 0.14}
        />
      ))}
      {!['reef', 'stars', 'gems', 'echo', 'forge'].includes(run.id) && (
        <g>
          <circle cx="436" cy="107" r="87" fill={games[run.id].hue} opacity=".17" />
          <circle cx="436" cy="107" r="72" fill="#ffd6ac" opacity=".86" />
        </g>
      )}
      {points(3).map((i) => (
        <path
          key={i}
          d={
            city
              ? 'M0 300' +
                points(23)
                  .map((j) => ` L${j * 30} ${190 + i * 27 - ((j * 43 + i * 73) % 84)}h30`)
                  .join('') +
                'V300Z'
              : 'M0 300' +
                points(17)
                  .map((j) => ` L${j * 40} ${210 + i * 35 - ((j * j * 31 + 63 * i) % 102)}`)
                  .join('') +
                'V300Z'
          }
          fill={i === 2 ? '#090f21' : '#12132f'}
          opacity={0.23 + i * 0.2}
        />
      ))}
      {run.id !== 'deep' && (
        <path
          d="M0 123 57 217 65 191 116 257 215 300H0ZM640 155 565 213 584 200 538 281 398 300H640"
          fill="#070c20"
          opacity=".6"
        />
      )}
      <Board w={run.world} cover={cover} cue={cue} streak={run.streak} />
    </svg>
  )
}
