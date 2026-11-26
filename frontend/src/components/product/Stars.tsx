import { useId } from 'react'

const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z'

/** Five stars, filled to `value` (0–5, fractions allowed). */
export default function Stars({ value, size = 20, label }: { value: number; size?: number; label?: string }) {
  const clipId = `stars-${useId().replace(/:/g, '')}`
  const pct = Math.max(0, Math.min(5, value)) / 5
  const width = size * 5

  return (
    <svg
      className="pdp-stars"
      width={width}
      height={size}
      viewBox="0 0 120 24"
      role="img"
      aria-label={label ?? `${value.toFixed(1)} out of 5 stars`}
    >
      <defs>
        <clipPath id={clipId}>
          <rect width={120 * pct} height="24" />
        </clipPath>
      </defs>
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={`e${i}`} d={STAR} transform={`translate(${i * 24} 0)`} className="pdp-stars__empty" />
      ))}
      <g clipPath={`url(#${clipId})`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={`f${i}`} d={STAR} transform={`translate(${i * 24} 0)`} className="pdp-stars__full" />
        ))}
      </g>
    </svg>
  )
}
