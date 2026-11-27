import { useId, useState } from 'react'

const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z'

/**
 * 1-5 star picker made of real radio buttons (keyboard: arrow keys), with a
 * hover preview, like the reference review form's rating rows.
 */
export default function RatingInput({
  name,
  label,
  value,
  onChange,
  invalid,
}: {
  name: string
  label: string
  value: number
  onChange: (v: number) => void
  invalid?: boolean
}) {
  const id = useId()
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <>
      <div className="rate-input__label" id={`${id}-label`}>
        {label}
      </div>
      <div
        className={`rate-input${invalid ? ' rate-input--invalid' : ''}`}
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        data-rating-value={value}
        onMouseLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="rate-input__star" onMouseEnter={() => setHover(n)}>
            <input
              type="radio"
              name={`${id}-${name}`}
              value={n}
              checked={value === n}
              required
              aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
              onChange={() => onChange(n)}
            />
            <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden>
              <path d={STAR} className={n <= shown ? 'rate-input__on' : 'rate-input__off'} />
            </svg>
          </label>
        ))}
      </div>
    </>
  )
}
