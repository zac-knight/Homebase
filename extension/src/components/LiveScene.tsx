import { useEffect, useRef } from 'react'
import { SCENES } from '../lib/scenes'
import { Beach } from './Beach'

/** The moving backdrop that belongs to a theme. As the intro it is drawn brighter and faster. */
export function LiveScene({ palette, intro = false }: { palette: string; intro?: boolean }) {
  return palette === 'beach' ? <Beach /> : <SceneCanvas palette={palette} intro={intro} />
}

function SceneCanvas({ palette, intro }: { palette: string; intro: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const c = canvas?.getContext('2d')
    const scene = SCENES[palette] ?? SCENES.winter
    if (!canvas || !c) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let colours = { accent: '', ink: '' }
    let read = -Infinity
    let drawn = -Infinity
    let frame = 0

    function draw(now: number) {
      frame = requestAnimationFrame(draw)
      const still = reduced.matches || document.documentElement.dataset.motion === 'off'
      // Thirty frames a second is smooth enough for a backdrop; a still one only needs refreshing.
      if (now - drawn < (still ? 500 : 32)) return
      drawn = now
      // The theme's colours can change while this is running, so look again now and then.
      if (now - read > 250) {
        const style = getComputedStyle(document.documentElement)
        colours = { accent: style.getPropertyValue('--accent').trim(), ink: style.getPropertyValue('--ink').trim() }
        read = now
      }
      const scale = Math.min(window.devicePixelRatio, 1.5)
      const w = window.innerWidth
      const h = window.innerHeight
      if (canvas!.width !== Math.round(w * scale) || canvas!.height !== Math.round(h * scale)) {
        canvas!.width = Math.round(w * scale)
        canvas!.height = Math.round(h * scale)
      }
      c!.setTransform(scale, 0, 0, scale, 0, 0)
      c!.clearRect(0, 0, w, h)
      c!.save()
      c!.globalAlpha = intro ? 1 : 0.5
      scene({ c: c!, w, h, t: still ? 9 : (now / 1000) * (intro ? 2.5 : 1), ...colours })
      c!.restore()
    }

    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [palette, intro])

  return <canvas ref={ref} aria-hidden="true" data-scene={intro ? undefined : palette} className="pointer-events-none fixed inset-0 -z-10 size-full" />
}
