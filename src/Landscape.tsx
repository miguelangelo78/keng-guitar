import { memo } from 'react'

// A fixed seed keeps the ridgelines, stars and reflection still during playback.
export const Landscape = memo(function Landscape() {
  let seed = 125
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const f = (x: number) => +x.toFixed(1)
  function mountain(coords: number[], rough: number) {
    function segment(x: number, y: number, u: number, v: number, r: number): string {
      if (u - x < 2) return 'L' + f(u) + ' ' + f(v)
      const mid = (x + u) / 2,
        h = (y + v) / 2 + (rand() - 0.5) * r
      return segment(x, y, mid, h, r * 0.62) + segment(mid, h, u, v, r * 0.62)
    }
    let path = 'M0 200L0 ' + coords[0]
    for (let i = 1; i < coords.length; i += 2)
      path += segment(coords[i - 2] || 0, coords[i - 1], coords[i], coords[i + 1], rough)
    return path + 'V200Z'
  }
  function tree(x: number, y: number, h: number) {
    const width = h * (0.11 + rand() * 0.115)
    let path = 'M' + f(x) + ' ' + f(y - h)
    for (let dir = -1; dir <= 1; dir += 2) {
      for (let i = 1; i <= 13; i++) {
        const n = dir < 0 ? i : 14 - i
        const w = (width * dir * (0.48 + 0.52 * rand()) * n) / 13
        path += 'L' + f(x + w) + ' ' + f(y - h + n * h * 0.07) + 'l' + f(-w * 0.6) + ' ' + f(-h * 0.034)
      }
      if (dir < 0) path += 'L' + f(x) + ' ' + f(y)
    }
    return path + 'Z'
  }
  function bank(right: boolean, offset: number, fill: string, height: number) {
    let path = ''
    for (let x = 0; x <= (right ? 330 : 720); x += 2) {
      const pos = right ? 1200 - x : x
      const t = 1 - x / (right ? 330 : 720)
      const y = offset - 70 * t ** 2 + Math.sin(30 * t) * 3 * t + rand() * 2
      if (rand() < 0.8) path += tree(pos, y + 2, (rand() ** 3 + 0.1) * height * t ** 1.5 + 3)
    }
    // Draw the shoreline independently so the trees can be separate paths.
    let base = 'M' + (right ? 1200 : 0) + ' 200'
    for (let x = 0; x <= (right ? 330 : 720); x++) {
      const t = 1 - x / (right ? 330 : 720)
      base += 'L' + (right ? 1200 - x : x) + ' ' + f(offset - 70 * t ** 2 + Math.sin(30 * t) * 3 * t)
    }
    return (
      <path fill={fill} d={path + base + 'l' + (right ? 96 : -134) + ' 5H' + (right ? 1200 : 0) + 'Z'} />
    )
  }
  return (
    <svg
      viewBox="0 0 1200 200"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="landscape"
    >
      <defs>
        <radialGradient
          id="sky"
          cx="68%"
          cy="72%"
          r="54%"
          gradientTransform="translate(0 -1.08) scale(1 2.5)"
        >
          <stop stopColor="#ffb27e" />
          <stop offset=".16" stopColor="#fc8281" />
          <stop offset=".38" stopColor="#a35891" />
          <stop offset=".64" stopColor="#4d3e82" />
          <stop offset="1" stopColor="#191b38" />
        </radialGradient>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#fff6bd" />
          <stop offset="1" stopColor="#ffa373" />
        </linearGradient>
        <linearGradient id="lake">
          <stop stopColor="#413779" />
          <stop offset=".54" stopColor="#ce6a99" />
          <stop offset=".64" stopColor="#ff9a86" />
          <stop offset=".77" stopColor="#ab5792" />
          <stop offset="1" stopColor="#372e68" />
        </linearGradient>
        <linearGradient id="haze">
          <stop stopColor="#141622" />
          <stop offset=".21" stopColor="#141622" />
          <stop offset=".53" stopColor="#141622" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="mist" x2="0" y2="1">
          <stop stopColor="#291d5c" stopOpacity=".55" />
          <stop offset=".68" stopColor="#c45a94" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="comet" x1="1" x2="0">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset="1" stopColor="white" />
        </linearGradient>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" stitchTiles="stitch" />
        </filter>
      </defs>
      <path fill="url(#sky)" d="M0 0H1200V200H0Z" />
      <path fill="url(#mist)" d="M0 0H1200V200H0Z" />
      {Array.from({ length: 165 }, (_, i) => (
        <circle
          key={i}
          cx={rand() * 900 + 300}
          cy={rand() * 108}
          r={rand() ** 3 * 1 + 0.25}
          fill="#fffadc"
          opacity={rand() * 0.7 + 0.2}
        />
      ))}
      {[
        [620, 41, 63],
        [1005, 23, 39],
        [580, 33, 34],
      ].map(([x, y, w]) => (
        <path
          key={x}
          d={'M' + x + ' ' + y + 'l' + w + ' -' + w * 0.35}
          stroke="url(#comet)"
          opacity=".8"
        />
      ))}
      <circle cx="817" cy="92" r="51" fill="url(#sun)" />
      {Array.from({ length: 45 }, (_, i) => {
        const x = rand() * 730 + 420,
          y = rand() * 70 + 46,
          w = rand() * 100 + 8
        return (
          <path
            key={i}
            d={'M' + x + ' ' + y + 'l' + w + ' -1 -' + w * 0.5 + ' ' + rand() * 3 + 'Z'}
            fill={i % 3 ? '#ffbea3' : '#ff8183'}
            opacity=".36"
          />
        )
      })}
      <path
        fill="#a35484"
        d={mountain(
          [
            82, 490, 55, 580, 86, 663, 62, 738, 100, 765, 95, 840, 123, 924, 72, 947, 81, 1018, 52, 1200,
            80,
          ],
          14,
        )}
      />
      <path
        fill="#704283"
        d={mountain(
          [65, 465, 78, 588, 49, 705, 107, 740, 103, 798, 130, 882, 120, 1025, 68, 1122, 83, 1200, 76],
          14,
        )}
      />
      <path
        fill="#493576"
        d={mountain(
          [64, 420, 58, 498, 93, 530, 80, 720, 124, 791, 139, 892, 129, 1010, 92, 1140, 55, 1200, 64],
          11,
        )}
      />
      <path
        fill="#32295e"
        d={mountain(
          [66, 428, 70, 530, 94, 590, 95, 766, 142, 878, 141, 965, 116, 1010, 113, 1120, 72, 1200, 68],
          9,
        )}
      />
      <path fill="url(#lake)" d="M420 140H1040V200H420Z" />
      {Array.from({ length: 270 }, (_, i) => {
        const light = i < 110,
          x = light ? 817 + (rand() - 0.5) * 95 * rand() : rand() * 470 + 580,
          y = rand() * 60 + 140
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={rand() * (light ? 24 : 75)}
            height={rand() * 1.8}
            opacity={rand() * 0.85}
            fill={light ? '#ffdb98' : '#503276'}
          />
        )
      })}
      {bank(false, 150, '#29224d', 48)}
      {bank(true, 152, '#27204c', 43)}
      {bank(false, 170, '#191b3c', 120)}
      {bank(true, 178, '#171632', 120)}
      <path
        fill="#101226"
        d="M0 110L420 116 578 153 680 184 759 200H0ZM1200 108L1100 141 1060 153 1000 176 938 189 908 200H1200Z"
      />
      <path
        fill="#101226"
        d={[
          [485, 160, 158],
          [516, 157, 102],
          [549, 167, 94],
          [578, 182, 103],
          [601, 171, 47],
          [632, 187, 51],
          [665, 194, 46],
          [1190, 151, 180],
          [1140, 156, 140],
          [1100, 162, 92],
          [1082, 170, 126],
          [1053, 180, 85],
          [1022, 185, 56],
          [983, 196, 49],
          [967, 194, 28],
        ]
          .map(([x, y, h]) => tree(x, y, h))
          .join('')}
      />
      <path filter="url(#grain)" opacity=".083" d="M0 0H1200V200H0Z" />
      <path fill="url(#haze)" d="M0 0H1200V200H0Z" />
    </svg>
  )
})
