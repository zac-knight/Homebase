import { useEffect, useState } from 'react'
import { type Weather as WeatherData, loadWeather, weatherKind } from '../lib/weather'
import type { Settings } from '../lib/types'
import { Icon, type IconName } from './ui'

const ICONS: Record<string, IconName> = { clear: 'sun', partly: 'partly', cloud: 'cloud', fog: 'cloud', rain: 'rain', storm: 'bolt', snow: 'snow' }

/** The weather at one place, beside the date. Nothing is fetched when it is off. */
export function WeatherChip({ settings }: { settings: Pick<Settings, 'weather' | 'weatherPlace' | 'weatherLat' | 'weatherLon'> }) {
  const [data, setData] = useState<WeatherData | null>(null)
  const { weather, weatherLat, weatherLon, weatherPlace } = settings

  useEffect(() => {
    if (!weather) return
    const controller = new AbortController()
    void loadWeather(weatherLat, weatherLon, controller.signal).then(setData)
    return () => controller.abort()
  }, [weather, weatherLat, weatherLon])

  if (!weather || !data) return null
  const { kind, label } = weatherKind(data.code)
  const icon: IconName = kind === 'clear' && !data.isDay ? 'moon' : ICONS[kind]
  return (
    <p
      className="enter inline-flex items-center gap-1.5 text-sm text-muted"
      title={`Feels like ${Math.round(data.feelsLike)}°, high ${Math.round(data.high)}°, low ${Math.round(data.low)}°`}
      aria-label={`${weatherPlace}: ${Math.round(data.temp)} degrees, ${label}, high ${Math.round(data.high)}, low ${Math.round(data.low)}`}
    >
      <Icon name={icon} className="size-4 text-accent" />
      <span className="font-medium text-ink tabular-nums">{Math.round(data.temp)}°</span>
      <span>{weatherPlace}</span>
    </p>
  )
}
