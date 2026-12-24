// Colour themes. Each has a light and a dark variant; every muted/ink colour is chosen to keep
// at least 4.5:1 contrast on its own background and card (checked by the axe tests).

export interface Tokens {
  bg: string
  card: string
  ink: string
  muted: string
  line: string
  hover: string
  accent: string
  accentInk: string
  accentSoft: string
}

export interface Palette {
  id: string
  name: string
  light: Tokens
  dark: Tokens
}

const t = (bg: string, card: string, ink: string, muted: string, line: string, hover: string, accent: string, accentInk: string, accentSoft: string): Tokens => ({ bg, card, ink, muted, line, hover, accent, accentInk, accentSoft })

function hsl(h: number, s: number, l: number): string {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100)
  const channel = (n: number) => {
    const k = (n + h / 30) % 12
    return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0')
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`
}

/** Builds both modes of a theme from a background hue and an accent. The accent is lightened or
    darkened until it can be read on a card (in light mode, on the page behind a see-through card),
    so every theme keeps its contrast. */
function make(id: string, name: string, hue: number, sat: number, accentHue: number, accentSat: number): Palette {
  const accent = (card: string, from: number, step: number) => {
    let l = from
    while (contrast(hsl(accentHue, accentSat, l), card) < 4.6) l += step
    return hsl(accentHue, accentSat, l)
  }
  const darkCard = hsl(hue, sat, 11)
  const onDark = accent(darkCard, 62, 2)
  return {
    id,
    name,
    light: t(hsl(hue, sat, 94), '#ffffff', hsl(hue, 30, 11), hsl(hue, 18, 32), hsl(hue, sat * 0.6, 85), hsl(hue, sat * 0.6, 91), accent(hsl(hue, sat, 94), 42, -2), '#ffffff', hsl(accentHue, accentSat, 91)),
    dark: t(hsl(hue, sat, 7), darkCard, hsl(hue, 30, 95), hsl(hue, 18, 72), hsl(hue, sat, 22), hsl(hue, sat, 16), onDark, '#0b0b0b', hsl(accentHue, accentSat * 0.7, 17)),
  }
}

// Themes modelled on the subjects and moods of popular browser themes. The colours and drawings are our own.
export const PALETTES: Palette[] = [
  // Dark
  make('charcoal', 'Charcoal Grey', 220, 4, 210, 15),
  make('blackhole', 'Black Hole', 260, 30, 265, 85),
  make('smooth', 'Smooth Elegance', 230, 10, 45, 60),
  make('deepdark', 'Deep Carbon', 215, 12, 205, 90),
  { id: 'black', name: 'All Black', light: t('#ffffff', '#f6f6f7', '#0a0a0a', '#55555c', '#e2e2e6', '#ececef', '#1d5fbf', '#ffffff', '#dbe7f8'), dark: t('#000000', '#0c0c0e', '#f5f5f7', '#a1a1aa', '#26262b', '#18181c', '#4d9fff', '#04101f', '#0d2038') },
  make('mono', 'Black and White', 0, 0, 0, 0),
  make('carbon', 'Carbon Weave', 30, 5, 25, 80),
  make('bluegrey', 'Blue Grey', 205, 18, 195, 45),
  make('slate', 'Cool Slate', 215, 10, 170, 30),
  make('justblack', 'Midnight Mono', 0, 0, 220, 12),
  make('morpheon', 'Minimal Dusk', 255, 8, 280, 60),
  // Spring
  make('blooms', 'Spring Blooms', 340, 35, 335, 75),
  make('daisies', 'Daisy Field', 95, 30, 48, 90),
  make('cherry', 'Cherry Blossom', 345, 30, 345, 85),
  make('blossomtree', 'Blossom Tree', 320, 25, 325, 70),
  make('springwood', 'Spring Woods', 270, 25, 130, 55),
  make('sunnyday', 'Sunny Day', 100, 35, 75, 70),
  make('bluebonnet', 'Bluebonnet Hills', 222, 45, 228, 85),
  make('colourful', 'Colour Spring', 290, 30, 15, 90),
  // Calm
  make('fusion', 'Colour Fusion', 255, 45, 305, 85),
  make('violet', 'Shaded Violet', 272, 45, 272, 85),
  make('dusk', 'Forest Sunset', 15, 30, 18, 85),
  make('haze', 'Lavender Haze', 255, 25, 255, 70),
  { id: 'beach', name: 'Beach Blue', light: t('#f6f0e3', '#fffdf8', '#16303d', '#566a73', '#e6dcc4', '#efe6d2', '#1d6c99', '#ffffff', '#d6e9f3'), dark: t('#0a1822', '#10242f', '#f4ecda', '#a9bcc4', '#1f3a49', '#173040', '#8fd3f0', '#06202e', '#1a3a4d') },
  make('pines', 'Quiet Pines', 165, 28, 150, 45),
  { id: 'winter', name: 'Winter Snow', light: t('#b5e0ff', '#e6f5ff', '#052444', '#1f466d', '#7cc4f2', '#d0ecff', '#04558c', '#ffffff', '#a3d6fb'), dark: t('#02254a', '#053867', '#f2faff', '#bde3ff', '#1a72b5', '#08467c', '#7dd3fc', '#022036', '#0a5a96') },
  make('seaview', 'Sea View', 200, 50, 188, 80),
  make('night', 'Calm Night', 232, 40, 225, 80),
  make('meadow', 'Green Calm', 120, 22, 120, 50),
]

/** Two-colour themes: a black or white base with one strong colour. Each colour has a bright
    version that reads on black and a deep version that reads on white. */
export const PAIR_COLOURS: { name: string; onBlack: string; onWhite: string }[] = [
  { name: 'blue', onBlack: '#4d9fff', onWhite: '#1d5fbf' },
  { name: 'purple', onBlack: '#a78bfa', onWhite: '#5b3fd0' },
  { name: 'pink', onBlack: '#ff6bd0', onWhite: '#b0178f' },
  { name: 'red', onBlack: '#ff6b6b', onWhite: '#c02a2a' },
  { name: 'orange', onBlack: '#ff9a3d', onWhite: '#b8440c' },
  { name: 'gold', onBlack: '#f5c842', onWhite: '#8a6500' },
  { name: 'green', onBlack: '#4ade80', onWhite: '#1f7a3a' },
  { name: 'cyan', onBlack: '#22d3ee', onWhite: '#0b6f85' },
]

/** What a theme sets besides its colours. Light or dark stays your own choice. */
export interface Style {
  background: 'glow' | 'aurora' | 'plain' | 'gradient' | 'dots' | 'grid' | 'stars' | 'snow' | 'psp' | 'beach' | 'network' | 'live'
  cardStyle: 'solid' | 'glass' | 'outline'
  radius: 'sharp' | 'rounded' | 'soft'
  font: 'classic' | 'modern' | 'editorial' | 'rounded' | 'mono'
}

const style = (cardStyle: Style['cardStyle'], radius: Style['radius'], font: Style['font']): Style => ({ background: 'live', cardStyle, radius, font })

const STYLES: Record<string, Style> = {
  winter: style('glass', 'rounded', 'modern'),
  beach: style('glass', 'soft', 'rounded'),
}

export const styleFor = (paletteId: string): Style => STYLES[paletteId] ?? style('solid', 'rounded', 'modern')

/** The themes shown first in Settings; the rest sit under "More themes". */
export const FEATURED = ['winter', 'black', 'cherry', 'blackhole', 'pines', 'beach']

export const ACCENTS = ['#0f6b5c', '#1d5fbf', '#5540c4', '#a3158f', '#c02a4b', '#c2410c', '#a16207', '#2a6535']

export function paletteById(id: string): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0]
}

/** Relative luminance (WCAG) of a #rrggbb colour, used to pick readable text on a custom accent. */
export function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16)
  const channel = (v: number) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Tokens for a theme and mode, with an optional custom accent layered on top. */
export function resolveTokens(paletteId: string, mode: 'light' | 'dark', accent: string | null): Tokens {
  const tokens = { ...paletteById(paletteId)[mode] }
  if (accent && /^#[0-9a-f]{6}$/i.test(accent)) {
    tokens.accent = accent
    tokens.accentInk = contrast(accent, '#111111') >= contrast(accent, '#ffffff') ? '#111111' : '#ffffff'
    tokens.accentSoft = `color-mix(in srgb, ${accent} 18%, ${tokens.card})`
  }
  return tokens
}
