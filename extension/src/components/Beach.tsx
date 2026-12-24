// One swell is 600 units. Each layer is twice the screen width, so sliding it half way loops without a seam.
const SWELL = 'M0 40 Q150 10 300 40 T600 40 T900 40 T1200 40 V200 H0 Z'

/** A moving beach, drawn here rather than played from a video, so it works offline. */
export function Beach() {
  return (
    <div aria-hidden="true" className="beach">
      <div className="beach-sun" />
      {[1, 2, 3].map((n) => (
        <div key={n} className={`beach-cloud beach-cloud-${n}`} />
      ))}
      {[1, 2, 3].map((n) => (
        <svg key={n} className={`beach-sea beach-sea-${n}`} viewBox="0 0 1200 200" preserveAspectRatio="none">
          <path d={SWELL} />
        </svg>
      ))}
      <div className="beach-shore">
        <svg viewBox="0 0 1200 200" preserveAspectRatio="none">
          <path d={SWELL} />
        </svg>
      </div>
    </div>
  )
}
