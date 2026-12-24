// One animation for every theme. Each is a pure function of the time, so there is no state to keep,
// a still frame (motion off) looks right, and nothing drifts after the tab has been asleep.

export interface Frame {
  c: CanvasRenderingContext2D
  w: number
  h: number
  /** Seconds. */
  t: number
  accent: string
  ink: string
}

export type Scene = (frame: Frame) => void

const TAU = Math.PI * 2
/** A repeatable "random" number from 0 to 1 for particle i, property k. */
const r = (i: number, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return x - Math.floor(x)
}
const wrap = (v: number, m: number) => ((v % m) + m) % m

function each(n: number, fn: (i: number) => void) {
  for (let i = 0; i < n; i++) fn(i)
}
/** Draws around (x, y), turned by `angle`, without disturbing what comes after. */
function at(c: CanvasRenderingContext2D, x: number, y: number, angle: number, fn: () => void) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  fn()
  c.restore()
}
function disc(c: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  c.beginPath()
  c.arc(x, y, radius, 0, TAU)
  c.fill()
}
function ring(c: CanvasRenderingContext2D, x: number, y: number, radius: number, from = 0, to = TAU) {
  c.beginPath()
  c.arc(x, y, radius, from, to)
  c.stroke()
}
function path(c: CanvasRenderingContext2D, points: [number, number][]) {
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
}
function oval(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, TAU)
  c.fill()
}
/** A wavy line across the whole screen, at height y(x). */
function curve(c: CanvasRenderingContext2D, w: number, y: (x: number) => number) {
  c.beginPath()
  for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, y(x))
}

export const SCENES: Record<string, Scene> = {
  // Bubbles rising.
  seaview({ c, w, h, t, accent }) {
    c.strokeStyle = accent
    each(45, (i) => {
      const y = h + 20 - wrap(r(i, 1) * h + t * (20 + r(i, 2) * 40), h + 40)
      const x = r(i) * w + Math.sin(t + i) * 12
      ring(c, x, y, 3 + r(i, 3) * 11)
      ring(c, x, y, (3 + r(i, 3) * 11) * 0.55, 3.6, 4.6)
    })
  },
  // Leaves tumbling down.
  springwood({ c, w, h, t, accent }) {
    c.fillStyle = accent
    each(32, (i) => {
      const y = wrap(r(i, 1) * h + t * (22 + r(i, 2) * 30), h + 40) - 20
      const x = r(i) * w + Math.sin(t * 0.7 + i) * 50
      oval(c, x, y, 11, 5, t * (r(i, 3) - 0.5) * 3 + i)
    })
  },
  // Roses slowly opening and turning.
  blooms({ c, w, h, t, accent }) {
    c.strokeStyle = accent
    each(8, (i) => {
      const size = (30 + r(i, 2) * 50) * (0.6 + 0.4 * Math.sin(t * 0.5 + i * 2))
      at(c, r(i) * w, r(i, 1) * h, t * 0.15 * (i % 2 ? 1 : -1), () => {
        path(c, Array.from({ length: 160 }, (_, s): [number, number] => {
          const a = (s / 159) * TAU
          const d = size * Math.cos(2.5 * a * 2)
          return [d * Math.cos(a), d * Math.sin(a)]
        }))
        c.stroke()
      })
    })
  },
  // A low sun turning its rays.
  sunnyday({ c, w, h, t, accent }) {
    c.fillStyle = accent
    each(18, (i) => {
      at(c, w / 2, h, (i / 18) * TAU + t * 0.06, () => {
        path(c, [[0, 0], [Math.hypot(w, h), -40], [Math.hypot(w, h), 40]])
        c.globalAlpha = 0.09
        c.fill()
      })
    })
    c.globalAlpha = 0.35
    disc(c, w / 2, h, 110 + Math.sin(t) * 8)
  },
  // Lavender swaying in a breeze.
  bluebonnet({ c, w, h, t, accent }) {
    c.strokeStyle = c.fillStyle = accent
    each(Math.ceil(w / 28), (i) => {
      const x = i * 28 + r(i) * 14
      const tall = 60 + r(i, 1) * 120
      const bend = Math.sin(t * 1.2 + i * 0.35) * 18
      c.beginPath()
      c.moveTo(x, h)
      c.quadraticCurveTo(x, h - tall / 2, x + bend, h - tall)
      c.stroke()
      each(6, (b) => oval(c, x + bend * (1 - b * 0.11) + (b % 2 ? 4 : -4), h - tall + b * 8, 3, 5))
    })
  },
  // A neon grid rushing towards you.
  morpheon({ c, w, h, t, accent }) {
    const horizon = h * 0.62
    c.strokeStyle = c.shadowColor = accent
    c.shadowBlur = 10
    each(21, (i) => {
      path(c, [[w / 2 + (i - 10) * 30, horizon], [w / 2 + (i - 10) * w * 0.18, h]])
      c.stroke()
    })
    each(12, (i) => {
      const d = wrap(i / 12 + t * 0.12, 1)
      path(c, [[0, horizon + d * d * (h - horizon)], [w, horizon + d * d * (h - horizon)]])
      c.stroke()
    })
  },
  // Pencil strokes sketching themselves.
  charcoal({ c, w, h, t, ink }) {
    c.strokeStyle = ink
    each(14, (i) => {
      const drawn = wrap(t * 0.12 + r(i, 3), 1)
      const x = r(i) * w
      const y = r(i, 1) * h
      path(c, Array.from({ length: Math.ceil(drawn * 60) }, (_, s): [number, number] => [x + s * 3 + Math.sin(s * 0.7) * 9, y + Math.sin(s * 0.23 + i) * 25 + Math.cos(s * 0.7) * 9]))
      c.stroke()
    })
  },
  // Shooting stars.
  night({ c, w, h, t, accent, ink }) {
    c.fillStyle = ink
    each(70, (i) => disc(c, r(i) * w, r(i, 1) * h, 0.6 + r(i, 2)))
    c.strokeStyle = accent
    c.lineWidth = 2
    each(5, (i) => {
      const p = wrap(t * 0.22 + r(i, 3), 1)
      const x = r(i, 4) * w + p * 420
      const y = r(i, 5) * h * 0.6 + p * 220
      c.globalAlpha = Math.sin(p * Math.PI) * 0.8
      path(c, [[x, y], [x - 90, y - 47]])
      c.stroke()
    })
  },
  // Sparks rising from a fire.
  haze({ c, w, h, t, accent }) {
    c.fillStyle = c.shadowColor = accent
    c.shadowBlur = 8
    each(90, (i) => {
      const p = wrap(r(i, 1) + t * (0.05 + r(i, 2) * 0.12), 1)
      c.globalAlpha = (1 - p) * 0.8
      disc(c, r(i) * w + Math.sin(t * 2 + i) * 18 * p, h - p * h, 1 + r(i, 3) * 2.5 * (1 - p))
    })
  },
  // Ripples in a bowl of tea.
  meadow({ c, w, h, t, accent }) {
    c.strokeStyle = accent
    c.lineWidth = 2
    each(9, (i) => {
      const p = wrap(t * 0.14 + r(i, 2), 1)
      c.globalAlpha = (1 - p) * 0.6
      ring(c, r(i) * w, r(i, 1) * h, p * 130)
      ring(c, r(i) * w, r(i, 1) * h, p * 80)
    })
  },
  // Cherry blossom falling on the wind.
  cherry({ c, w, h, t, accent }) {
    c.fillStyle = accent
    each(30, (i) => {
      const y = wrap(r(i, 1) * h + t * (18 + r(i, 2) * 24), h + 40) - 20
      const x = wrap(r(i) * w + t * 22 + Math.sin(t + i) * 30, w + 40) - 20
      at(c, x, y, t * 0.6 + i, () => each(5, (p) => oval(c, Math.cos((p / 5) * TAU) * 6, Math.sin((p / 5) * TAU) * 6, 5.5, 3.5, (p / 5) * TAU)))
    })
  },
  // Northern lights.
  violet({ c, w, h, t, accent }) {
    c.strokeStyle = accent
    each(3, (band) => {
      for (let x = 0; x < w; x += 9) {
        const top = h * (0.08 + band * 0.12) + Math.sin(x * 0.006 + t * 0.5 + band * 2) * 60
        const long = 90 + Math.sin(x * 0.021 - t + band) * 60
        const fade = c.createLinearGradient(0, top, 0, top + long)
        fade.addColorStop(0, 'transparent')
        fade.addColorStop(0.7, accent)
        fade.addColorStop(1, 'transparent')
        c.strokeStyle = fade
        c.lineWidth = 7
        c.globalAlpha = 0.22
        path(c, [[x, top], [x, top + long]])
        c.stroke()
      }
    })
  },
  // Planets circling.
  blackhole({ c, w, h, t, accent, ink }) {
    c.strokeStyle = ink
    c.fillStyle = accent
    each(6, (i) => {
      const radius = 110 + i * 95
      c.globalAlpha = 0.12
      ring(c, w / 2, h / 2, radius)
      c.globalAlpha = 0.6
      const a = t * (0.5 / (i + 1)) + r(i) * TAU
      disc(c, w / 2 + Math.cos(a) * radius, h / 2 + Math.sin(a) * radius, 5 + r(i, 1) * 10)
    })
  },
  // Citrus slices spinning.
  colourful({ c, w, h, t, accent }) {
    c.strokeStyle = accent
    c.lineWidth = 2
    each(11, (i) => {
      const size = 18 + r(i, 2) * 26
      const y = wrap(r(i, 1) * h - t * 14, h + 100) - 50
      at(c, r(i) * w, y, t * (r(i, 3) - 0.5), () => {
        ring(c, 0, 0, size)
        ring(c, 0, 0, size * 0.82)
        each(8, (s) => {
          path(c, [[0, 0], [Math.cos((s / 8) * TAU) * size * 0.82, Math.sin((s / 8) * TAU) * size * 0.82]])
          c.stroke()
        })
      })
    })
  },
  // Flowing ribbons.
  smooth({ c, w, h, t, accent }) {
    c.strokeStyle = accent
    each(22, (i) => {
      c.globalAlpha = 0.08 + (i % 5) * 0.05
      curve(c, w, (x) => h * 0.6 + Math.sin(x * 0.004 + t * 0.6 + i * 0.09) * 90 + Math.sin(x * 0.011 - t * 0.4 + i * 0.2) * 28 + i * 4)
      c.stroke()
    })
  },
  // A small neural network passing signals along.
  deepdark({ c, w, h, t, accent }) {
    c.strokeStyle = c.fillStyle = accent
    const node = (i: number): [number, number] => [r(i) * w + Math.sin(t * 0.3 + i) * 30, r(i, 1) * h + Math.cos(t * 0.25 + i * 2) * 30]
    each(34, (i) => {
      const a = node(i)
      c.globalAlpha = 0.6
      disc(c, a[0], a[1], 3.5)
      each(2, (k) => {
        const b = node((i + 1 + k * 6) % 34)
        c.globalAlpha = 0.14
        path(c, [a, b])
        c.stroke()
        const p = wrap(t * 0.3 + r(i, k + 2), 1)
        c.globalAlpha = 0.8
        disc(c, a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, 1.8)
      })
    })
  },
  // Mountain ridges with mist moving through them.
  dusk({ c, w, h, t, accent, ink }) {
    each(3, (layer) => {
      c.fillStyle = accent
      c.globalAlpha = 0.1 + layer * 0.07
      curve(c, w, (x) => h * (0.62 + layer * 0.11) - Math.abs(Math.sin(x * (0.004 + layer * 0.002) + layer * 3)) * (130 - layer * 30))
      c.lineTo(w, h)
      c.lineTo(0, h)
      c.fill()
      c.fillStyle = ink
      c.globalAlpha = 0.04
      each(4, (i) => oval(c, wrap(r(i, layer) * w + t * (12 + layer * 9), w + 500) - 250, h * (0.62 + layer * 0.11), 220, 22))
    })
  },
  // The arcs of a sundial turning.
  mono({ c, w, h, t, accent }) {
    c.strokeStyle = accent
    each(10, (i) => {
      c.lineWidth = 2 + (i % 3) * 3
      c.globalAlpha = 0.28
      const a = t * (0.12 + r(i) * 0.25) * (i % 2 ? 1 : -1) + i
      ring(c, w * 0.85, h * 0.25, 40 + i * 38, a, a + 1 + r(i, 1) * 2.5)
    })
  },
  // Retro blocks dropping into place.
  carbon({ c, w, h, t, accent }) {
    c.fillStyle = accent
    each(Math.ceil(w / 34), (col) => {
      const p = wrap(t * (0.07 + r(col) * 0.1) + r(col, 1), 1)
      const floor = h - Math.floor(r(col, 2) * 4) * 34
      const y = Math.floor((Math.min(1, p * 1.4) * floor) / 34) * 34
      c.globalAlpha = 0.3
      c.fillRect(col * 34 + 2, y - 34, 30, 30)
      c.globalAlpha = 0.14
      for (let below = floor + 34; below <= h; below += 34) c.fillRect(col * 34 + 2, below - 34, 30, 30)
    })
  },
  // Six-armed snowflakes.
  winter({ c, w, h, t, ink }) {
    c.strokeStyle = ink
    c.lineWidth = 1.2
    each(60, (i) => {
      const size = 3 + r(i, 2) * 8
      const y = wrap(r(i, 1) * h + t * (14 + size * 3), h + 30) - 15
      at(c, r(i) * w + Math.sin(t * 0.8 + i) * 24, y, t * (r(i, 3) - 0.5), () => {
        each(6, (arm) => {
          const a = (arm / 6) * TAU
          path(c, [[0, 0], [Math.cos(a) * size, Math.sin(a) * size]])
          c.stroke()
          path(c, [[Math.cos(a - 0.4) * size * 0.75, Math.sin(a - 0.4) * size * 0.75], [Math.cos(a) * size * 0.45, Math.sin(a) * size * 0.45], [Math.cos(a + 0.4) * size * 0.75, Math.sin(a + 0.4) * size * 0.75]])
          c.stroke()
        })
      })
    })
  },
  // Tiles of four squares drifting and turning.
  bluegrey({ c, w, h, t, accent }) {
    c.fillStyle = accent
    each(14, (i) => {
      const size = 9 + r(i, 2) * 20
      const y = h + 60 - wrap(r(i, 1) * h + t * (12 + r(i, 3) * 20), h + 120)
      at(c, r(i) * w, y, Math.sin(t * 0.4 + i) * 0.8, () => {
        each(4, (q) => {
          c.globalAlpha = 0.2 + q * 0.1
          c.fillRect(q % 2 ? 2 : -size - 2, q > 1 ? 2 : -size - 2, size, size)
        })
      })
    })
  },
  // Large soft shapes slowly folding into each other.
  fusion({ c, w, h, t, accent }) {
    each(5, (i) => {
      const x = w * (0.5 + Math.sin(t * 0.13 + i * 1.7) * 0.42)
      const y = h * (0.5 + Math.cos(t * 0.17 + i * 2.3) * 0.4)
      const radius = Math.max(w, h) * 0.28
      c.filter = `hue-rotate(${(i - 2) * 38}deg)`
      const glow = c.createRadialGradient(x, y, 0, x, y, radius)
      glow.addColorStop(0, accent)
      glow.addColorStop(1, 'transparent')
      c.fillStyle = glow
      c.globalAlpha = 0.28
      disc(c, x, y, radius)
    })
  },
  // A sweeping arc of light with a sparkling tail.
  justblack({ c, w, h, t, accent, ink }) {
    c.fillStyle = ink
    each(60, (i) => {
      c.globalAlpha = 0.25 + 0.35 * Math.sin(t * 2 + i)
      disc(c, r(i) * w, r(i, 1) * h, 1.3)
    })
    const head = wrap(t * 0.16, 1.4)
    c.fillStyle = accent
    each(60, (i) => {
      const p = head - i * 0.006
      if (p < 0 || p > 1) return
      c.globalAlpha = (1 - i / 60) * 0.8
      disc(c, w * (0.08 + p * 0.84), h * 0.55 - Math.sin(p * Math.PI) * h * 0.45 + (r(i) - 0.5) * i * 0.35, 4 * (1 - i / 70))
    })
  },
  // A contribution graph filling in.
  slate({ c, w, h, t, accent, ink }) {
    for (let col = 0; col * 18 < w; col++) {
      each(7, (row) => {
        const level = Math.floor(wrap(r(col, row) + t * 0.05 + Math.sin(col * 0.2 - t) * 0.15, 1) * 5)
        c.fillStyle = level ? accent : ink
        c.globalAlpha = level ? level * 0.13 : 0.06
        c.fillRect(col * 18, h - 126 + row * 18, 14, 14)
      })
    }
  },
  // Flying through stars.
  black({ c, w, h, t, ink }) {
    c.strokeStyle = ink
    each(150, (i) => {
      const p = wrap(r(i, 1) + t * 0.12, 1)
      const a = r(i) * TAU
      const reach = Math.hypot(w, h) / 2
      const near = p * p * reach
      const far = near + p * p * 28
      c.globalAlpha = p * 0.8
      path(c, [[w / 2 + Math.cos(a) * near, h / 2 + Math.sin(a) * near], [w / 2 + Math.cos(a) * far, h / 2 + Math.sin(a) * far]])
      c.stroke()
    })
  },
  // Daisies turning on their stems.
  daisies({ c, w, h, t, accent, ink }) {
    each(Math.ceil(w / 70), (i) => {
      const x = i * 70 + r(i) * 40 + Math.sin(t + i) * 6
      const y = h - 40 - r(i, 1) * 110
      c.strokeStyle = accent
      path(c, [[i * 70 + r(i) * 40, h], [x, y]])
      c.stroke()
      at(c, x, y, t * 0.2 + i, () => {
        c.fillStyle = ink
        each(10, (p) => oval(c, Math.cos((p / 10) * TAU) * 12, Math.sin((p / 10) * TAU) * 12, 9, 3.5, (p / 10) * TAU))
        c.fillStyle = accent
        disc(c, 0, 0, 6)
      })
    })
  },
  // A blossoming branch shedding petals.
  blossomtree({ c, w, h, t, accent, ink }) {
    c.strokeStyle = ink
    c.lineCap = 'round'
    const tips: [number, number][] = []
    each(7, (i) => {
      const x = w - i * 55 - r(i) * 40
      const y = 40 + r(i, 1) * 130 + Math.sin(t * 0.7 + i) * 4
      c.lineWidth = 7 - i * 0.7
      path(c, [[w, 20], [(x + w) / 2, y * 0.4], [x, y]])
      c.stroke()
      tips.push([x, y])
    })
    c.fillStyle = accent
    tips.forEach(([x, y], i) => each(9, (p) => disc(c, x + (r(i, p) - 0.5) * 70, y + (r(p, i) - 0.5) * 50, 6)))
    each(30, (i) => {
      const p = wrap(t * 0.07 + r(i, 3), 1)
      oval(c, w - r(i) * 420 - p * 200, 80 + p * h, 5, 3, t * 2 + i)
    })
  },
  // Pine trees with slow mist between them.
  pines({ c, w, h, t, accent, ink }) {
    each(Math.ceil(w / 46), (i) => {
      const tall = 70 + r(i) * 130
      const x = i * 46 + r(i, 1) * 20
      c.fillStyle = accent
      c.globalAlpha = 0.18 + r(i, 2) * 0.2
      each(3, (k) => {
        path(c, [[x, h - tall + k * tall * 0.22], [x - 14 - k * 7, h - tall * 0.5 + k * tall * 0.22], [x + 14 + k * 7, h - tall * 0.5 + k * tall * 0.22]])
        c.fill()
      })
    })
    c.fillStyle = ink
    c.globalAlpha = 0.05
    each(7, (i) => oval(c, wrap(r(i) * w + t * (8 + i * 3), w + 600) - 300, h - 30 - r(i, 1) * 100, 260, 20))
  },
}
