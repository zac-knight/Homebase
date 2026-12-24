import { useState } from 'react'
import { FEATURED, PALETTES, type Tokens, paletteById, styleFor } from '../lib/themes'
import type { Settings } from '../lib/types'

type Change = (patch: Partial<Settings>) => void

interface Item {
  id: string
  name: string
  tokens: Tokens
  patch: Partial<Settings>
}

const MODES: [Settings['theme'], string][] = [['system', 'Match system'], ['light', 'Light'], ['dark', 'Dark']]
const BACKDROPS: [Settings['background'], string][] = [['live', 'Theme animation'], ['snow', 'Snow'], ['stars', 'Stars'], ['aurora', 'Aurora'], ['gradient', 'Gradient'], ['glow', 'Glow'], ['beach', 'Beach'], ['psp', 'PSP waves'], ['network', 'Network'], ['grid', 'Grid'], ['dots', 'Dots'], ['plain', 'Plain']]
const STEPS = ['Colour', 'Light or dark', 'Backdrop'] as const
const ORDERED = [...FEATURED.map(paletteById), ...PALETTES.filter((p) => !FEATURED.includes(p.id))]

/** A miniature of the page wearing one look. */
function Preview({ c }: { c: Tokens }) {
  return (
    <span aria-hidden="true" className="flex h-full flex-col items-center justify-center gap-2.5 p-4" style={{ background: `linear-gradient(150deg, ${c.accentSoft}, ${c.bg} 65%)` }}>
      <span className="h-3 w-24 rounded-full" style={{ background: c.ink }} />
      <span className="h-5 w-40 max-w-full rounded-full" style={{ background: c.card, border: `1px solid ${c.accent}` }} />
      <span className="flex w-full gap-2">
        {[1, 2].map((i) => (
          <span key={i} className="flex-1 space-y-1.5 rounded-lg p-2" style={{ background: c.card, border: `1px solid ${c.line}` }}>
            <span className="block h-1.5 w-3/4 rounded-full" style={{ background: c.accent }} />
            <span className="block h-1.5 w-1/2 rounded-full" style={{ background: c.muted }} />
          </span>
        ))}
      </span>
    </span>
  )
}

/**
 * Choosing a look like choosing clothes: one step at a time, one choice on show at a time, tried
 * on across the whole page as you flip to it.
 */
export function Wardrobe({ settings, onChange }: { settings: Settings; onChange: Change }) {
  const [step, setStep] = useState(0)
  // What you were wearing when you opened the wardrobe.
  const [before] = useState(() => ({ palette: settings.palette, accent: settings.accent, theme: settings.theme, background: settings.background, cardStyle: settings.cardStyle, radius: settings.radius, font: settings.font }))
  const changed = Object.entries(before).some(([key, value]) => settings[key as keyof typeof before] !== value)

  const dark = document.documentElement.dataset.theme === 'dark'
  const wearing = paletteById(settings.palette)
  const tokens = wearing[dark ? 'dark' : 'light']

  const items: Item[] =
    step === 0
      ? ORDERED.map((p) => ({ id: p.id, name: p.name, tokens: p[dark ? 'dark' : 'light'], patch: { ...styleFor(p.id), ...(settings.background === 'image' ? { background: 'image' as const } : {}), palette: p.id, accent: null } }))
      : step === 1
        ? MODES.map(([id, name]) => ({ id, name, tokens: id === 'system' ? tokens : wearing[id], patch: { theme: id } }))
        : BACKDROPS.map(([id, name]) => ({ id, name, tokens, patch: { background: id } }))
  const chosen = step === 0 ? settings.palette : step === 1 ? settings.theme : settings.background
  const at = items.findIndex((i) => i.id === chosen)
  // A picture of your own is not on the rail; flipping starts from the first backdrop.
  const current = items[at] ?? { id: chosen, name: 'Your picture', tokens, patch: {} }
  const around = (by: number) => items[(at + by + items.length) % items.length]
  const flip = (by: number) => onChange(around(at < 0 && by > 0 ? by - 1 : by).patch)

  const what = STEPS[step].toLowerCase()
  const arrow = 'grid size-11 shrink-0 place-items-center rounded-full border border-line bg-card text-2xl leading-none hover:bg-hover'

  return (
    <section
      aria-label="Wardrobe"
      className="surface rounded-2xl border border-line bg-card p-5"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') flip(-1)
        else if (e.key === 'ArrowRight') flip(1)
      }}
    >
      <ol className="flex justify-center gap-1.5">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)} className={`h-9 rounded-full px-3.5 text-sm ${i === step ? 'bg-accent font-medium text-accent-ink' : 'text-muted hover:bg-hover hover:text-ink'}`}>
              {i + 1}. {label}
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-5 flex items-center justify-center gap-3">
        <button type="button" aria-label={`Previous ${what}`} onClick={() => flip(-1)} className={arrow}>
          ‹
        </button>
        <div aria-hidden="true" onClick={() => flip(-1)} className="cursor-pointer hidden h-32 w-28 overflow-hidden rounded-xl border border-line opacity-50 hover:opacity-100 sm:block">
          <Preview c={around(-1).tokens} />
        </div>
        <div key={`${step}-${current.id}`} className="pane-in h-36 w-60 overflow-hidden rounded-2xl border-2 border-accent shadow-soft">
          <Preview c={current.tokens} />
        </div>
        <div aria-hidden="true" onClick={() => flip(1)} className="cursor-pointer hidden h-32 w-28 overflow-hidden rounded-xl border border-line opacity-50 hover:opacity-100 sm:block">
          <Preview c={around(1).tokens} />
        </div>
        <button type="button" aria-label={`Next ${what}`} onClick={() => flip(1)} className={arrow}>
          ›
        </button>
      </div>

      <p aria-live="polite" className="mt-3 text-center">
        <span data-look className="block text-xl font-semibold">
          {current.name}
        </span>
        {at >= 0 && (
          <span className="text-xs text-muted tabular-nums">
            {at + 1} of {items.length}
          </span>
        )}
      </p>

      {/* Every colour at once, to jump straight to the one you want. */}
      {step === 0 && (
        <div role="group" aria-label="All colours" className="mx-auto mt-3 flex max-w-xl flex-wrap justify-center gap-2">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-label={item.name}
              title={item.name}
              aria-pressed={item.id === chosen}
              onClick={() => onChange(item.patch)}
              className={`size-7 rounded-full border border-muted transition-transform hover:scale-125 ${item.id === chosen ? 'ring-2 ring-ink ring-offset-2 ring-offset-card' : ''}`}
              style={{ background: `linear-gradient(135deg, ${item.tokens.bg} 50%, ${item.tokens.accent} 50%)` }}
            />
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {changed && (
          <button type="button" onClick={() => onChange(before)} className="h-9 rounded-lg px-3 text-sm text-muted hover:bg-hover hover:text-ink">
            Put back what I had
          </button>
        )}
        <button type="button" onClick={() => (step < STEPS.length - 1 ? setStep(step + 1) : (location.hash = 'home'))} className="h-9 rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink">
          {step < STEPS.length - 1 ? `Next: ${STEPS[step + 1].toLowerCase()}` : 'Done, show me'}
        </button>
      </div>
    </section>
  )
}
