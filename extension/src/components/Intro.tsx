import { useState } from 'react'
import { LiveScene } from './LiveScene'

/** True when the opening sequence should play: not with motion off or reduced motion asked for. */
export const introWanted = () => document.documentElement.dataset.motion !== 'off' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The opening: the chosen theme's own animation fills a clear screen, then fades away into the page
 * behind it. It removes itself when finished.
 */
export function ThemeIntro() {
  const [done, setDone] = useState(false)
  if (done) return null
  // applyAppearance has already put the saved theme on <html>, before settings finish loading.
  const palette = document.documentElement.dataset.palette ?? 'winter'
  return (
    <div aria-hidden="true" className="intro" data-intro={palette} onAnimationEnd={(e) => e.target === e.currentTarget && setDone(true)}>
      <LiveScene palette={palette} intro />
    </div>
  )
}
